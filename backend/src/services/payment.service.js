import crypto from "crypto";
import { env } from "../config/env.js";
import { getRazorpayClient } from "../config/razorpay.js";
import { Cart, Order, Payment } from "../models/index.js";
import { AppError } from "../utils/AppError.js";
import { runInTransaction } from "../utils/transaction.js";
import { commitReservedStock } from "./inventory.service.js";

const sessionOpt = (session) => (session ? { session } : {});

function verifyRazorpaySignature(razorpayOrderId, razorpayPaymentId, signature) {
  const expected = crypto
    .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signature || "", "utf8");
  return expectedBuf.length === actualBuf.length && crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export async function verifyAndCapturePayment(
  userId,
  { razorpay_order_id, razorpay_payment_id, razorpay_signature }
) {
  if (!verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
    await Payment.updateOne(
      { razorpayOrderId: razorpay_order_id },
      { $set: { status: "FAILED", failureReason: "Invalid HMAC signature" } }
    );
    throw new AppError("Payment signature verification failed", 400, "INVALID_SIGNATURE");
  }

  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id, userId });
  if (!payment) throw new AppError("Payment record not found", 404, "PAYMENT_NOT_FOUND");

  if (payment.status === "CAPTURED") {
    const existingOrder = await Order.findById(payment.orderId).lean();
    return { orderId: existingOrder.orderId, orderStatus: existingOrder.orderStatus, paymentStatus: "CAPTURED" };
  }

  const updatedOrder = await runInTransaction(async (session) => {
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    payment.status = "CAPTURED";
    await payment.save(sessionOpt(session));

    const order = await Order.findById(payment.orderId);
    if (!order) throw new AppError("Associated order not found", 404, "ORDER_NOT_FOUND");

    order.paymentStatus = "CAPTURED";
    order.orderStatus = "CONFIRMED";
    order.expiresAt = null;
    order.statusHistory.push({
      status: "CONFIRMED",
      changedBy: userId,
      role: "system",
      note: `Razorpay payment captured (${razorpay_payment_id})`
    });
    await order.save(sessionOpt(session));

    await commitReservedStock(order.items, session);
    await Cart.updateOne(
      { userId },
      { $set: { items: [], couponCode: null } },
      sessionOpt(session)
    );

    return order;
  });

  return {
    orderId: updatedOrder.orderId,
    orderStatus: updatedOrder.orderStatus,
    paymentStatus: updatedOrder.paymentStatus
  };
}

export async function retryPayment(orderId, userId) {
  const order = await Order.findOne({ orderId: orderId.toUpperCase(), userId });
  if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");

  if (!["PENDING_PAYMENT", "PAYMENT_FAILED"].includes(order.orderStatus)) {
    throw new AppError("Order is not eligible for payment retry", 400, "INVALID_ORDER_STATE");
  }
  if (order.expiresAt && order.expiresAt < new Date()) {
    throw new AppError("Payment reservation window expired", 400, "RESERVATION_EXPIRED");
  }

  const amountPaise = Math.round(order.pricing.grandTotal * 100);
  const razorpay = getRazorpayClient();
  const rzpOrder = await razorpay.orders.create({
    amount: amountPaise,
    currency: "INR",
    receipt: order.orderId
  });

  await Payment.create({
    paymentId: `FST-PAY-${Date.now().toString(36).toUpperCase()}`,
    orderId: order._id,
    userId,
    razorpayOrderId: rzpOrder.id,
    amount: amountPaise,
    currency: "INR",
    status: "CREATED"
  });

  return {
    keyId: env.RAZORPAY_KEY_ID,
    razorpayOrderId: rzpOrder.id,
    amount: amountPaise,
    currency: "INR"
  };
}

export async function issueAdminRefund(orderId, adminId, { amountInr, reason = "Admin refund" }) {
  const order = await Order.findOne({ orderId: orderId.toUpperCase() });
  if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");

  const payment = await Payment.findOne({
    orderId: order._id,
    status: { $in: ["CAPTURED", "PARTIALLY_REFUNDED"] }
  });
  if (!payment || !payment.razorpayPaymentId) {
    throw new AppError("No captured Razorpay payment found for this order", 400, "REFUND_NOT_ELIGIBLE");
  }

  const refundPaise = amountInr ? Math.round(amountInr * 100) : payment.amount;
  const alreadyRefunded = payment.refunds.reduce((sum, r) => sum + r.amount, 0);
  if (alreadyRefunded + refundPaise > payment.amount) {
    throw new AppError("Refund amount exceeds captured payment", 400, "INVALID_REFUND_AMOUNT");
  }

  const razorpay = getRazorpayClient();
  const rzpRefund = await razorpay.payments.refund(payment.razorpayPaymentId, {
    amount: refundPaise,
    notes: { orderId: order.orderId, reason }
  });

  const totalRefunded = alreadyRefunded + refundPaise;
  const isFullRefund = totalRefunded >= payment.amount;

  payment.refunds.push({
    razorpayRefundId: rzpRefund.id,
    amount: refundPaise,
    reason,
    status: "PROCESSED"
  });
  payment.status = isFullRefund ? "REFUNDED" : "PARTIALLY_REFUNDED";
  await payment.save();

  order.paymentStatus = payment.status;
  order.statusHistory.push({
    status: order.orderStatus,
    changedBy: adminId,
    role: "admin",
    note: `Refund of ₹${refundPaise / 100} processed (${rzpRefund.id})`
  });
  await order.save();

  return { paymentStatus: payment.status, razorpayRefundId: rzpRefund.id };
}
