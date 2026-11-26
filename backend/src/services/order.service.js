import crypto from "crypto";
import { Cart, Coupon, Order, Payment, User } from "../models/index.js";
import { getRazorpayClient } from "../config/razorpay.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { runInTransaction } from "../utils/transaction.js";
import { calculateCartSummary } from "./cart.service.js";
import { releaseReservedStock, reserveStock, restockInventory } from "./inventory.service.js";

const sessionOpt = (session) => (session ? { session } : {});
const generateId = (prefix) =>
  `FST-${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

export async function initiateCheckout(userId, { addressId, paymentMethod, couponCode }) {
  const [user, cart] = await Promise.all([
    User.findById(userId).lean(),
    Cart.findOne({ userId })
  ]);

  if (!user) throw new AppError("User not found", 404, "USER_NOT_FOUND");
  if (!cart || cart.items.length === 0) {
    throw new AppError("Your cart is empty", 400, "EMPTY_CART");
  }

  const address = user.addresses.find((a) => a._id.toString() === addressId);
  if (!address) {
    throw new AppError("Selected shipping address not found", 400, "INVALID_ADDRESS");
  }

  const activeCoupon = couponCode || cart.couponCode;
  const { enrichedItems, pricing, couponCode: validCoupon } = await calculateCartSummary(
    cart.items,
    activeCoupon
  );

  const orderId = generateId("ORD");
  const isCOD = paymentMethod === "COD";

  const result = await runInTransaction(async (session) => {
    await reserveStock(enrichedItems, session);

    const [order] = await Order.create(
      [
        {
          orderId,
          userId,
          items: enrichedItems.map((i) => ({
            productId: i.productId,
            sku: i.sku,
            name: i.name,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
            gstRatePercent: i.gstRatePercent,
            taxAmount: i.taxAmount,
            lineTotal: i.lineTotal
          })),
          shippingAddress: {
            fullName: address.fullName,
            phone: address.phone,
            line1: address.line1,
            line2: address.line2,
            city: address.city,
            state: address.state,
            postalCode: address.postalCode
          },
          pricing,
          couponCode: validCoupon,
          paymentMethod,
          paymentStatus: isCOD ? "PENDING" : "PENDING",
          orderStatus: isCOD ? "CONFIRMED" : "PENDING_PAYMENT",
          statusHistory: [
            {
              status: isCOD ? "CONFIRMED" : "PENDING_PAYMENT",
              changedBy: userId,
              role: "customer",
              note: isCOD ? "COD order placed" : "Checkout initiated, stock reserved for 15m"
            }
          ],
          expiresAt: isCOD ? null : new Date(Date.now() + 15 * 60 * 1000)
        }
      ],
      sessionOpt(session)
    );

    if (validCoupon) {
      await Coupon.updateOne(
        { code: validCoupon },
        { $inc: { usedCount: 1 } },
        sessionOpt(session)
      );
    }

    if (isCOD) {
      await Cart.updateOne(
        { userId },
        { $set: { items: [], couponCode: null } },
        sessionOpt(session)
      );
      return { order, razorpay: null };
    }

    const amountPaise = Math.round(pricing.grandTotal * 100);
    const razorpay = getRazorpayClient();
    const rzpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: orderId
    });

    await Payment.create(
      [
        {
          paymentId: generateId("PAY"),
          orderId: order._id,
          userId,
          razorpayOrderId: rzpOrder.id,
          amount: amountPaise,
          currency: "INR",
          status: "CREATED"
        }
      ],
      sessionOpt(session)
    );

    return {
      order,
      razorpay: {
        keyId: env.RAZORPAY_KEY_ID,
        razorpayOrderId: rzpOrder.id,
        amount: amountPaise,
        currency: "INR"
      }
    };
  });

  return {
    orderId: result.order.orderId,
    orderStatus: result.order.orderStatus,
    pricing: result.order.pricing,
    expiresAt: result.order.expiresAt,
    razorpay: result.razorpay
  };
}

export async function getMyOrders(userId, { page = 1, limit = 10 } = {}) {
  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));
  const [items, total] = await Promise.all([
    Order.find({ userId })
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Order.countDocuments({ userId })
  ]);

  return {
    items,
    meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) }
  };
}

export async function getOrderById(orderId, user) {
  const order = await Order.findOne({ orderId: orderId.toUpperCase() }).lean();
  if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");

  if (user.role !== "admin" && order.userId.toString() !== user._id.toString()) {
    throw new AppError("Forbidden", 403, "FORBIDDEN");
  }
  return order;
}

export async function cancelOrder(orderId, user, reason = "Cancelled by user") {
  const order = await Order.findOne({ orderId: orderId.toUpperCase() });
  if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");

  if (user.role !== "admin" && order.userId.toString() !== user._id.toString()) {
    throw new AppError("Forbidden", 403, "FORBIDDEN");
  }

  const cancellable = ["PENDING_PAYMENT", "PAYMENT_FAILED", "CONFIRMED", "PACKED"];
  if (!cancellable.includes(order.orderStatus)) {
    throw new AppError(
      `Cannot cancel order in ${order.orderStatus} status`,
      400,
      "CANCELLATION_NOT_ALLOWED"
    );
  }

  await runInTransaction(async (session) => {
    if (["PENDING_PAYMENT", "PAYMENT_FAILED"].includes(order.orderStatus)) {
      await releaseReservedStock(order.items, session);
    } else {
      await restockInventory(order.items, session);
    }

    order.orderStatus = "CANCELLED";
    order.expiresAt = null;
    order.statusHistory.push({
      status: "CANCELLED",
      changedBy: user._id,
      role: user.role,
      note: reason
    });

    if (order.paymentMethod === "RAZORPAY" && order.paymentStatus === "CAPTURED") {
      const payment = await Payment.findOne({ orderId: order._id, status: "CAPTURED" });
      if (payment?.razorpayPaymentId) {
        const rzp = getRazorpayClient();
        const refund = await rzp.payments.refund(payment.razorpayPaymentId, {
          amount: payment.amount,
          notes: { orderId: order.orderId, reason }
        });
        payment.refunds.push({
          razorpayRefundId: refund.id,
          amount: payment.amount,
          reason,
          status: "PROCESSED"
        });
        payment.status = "REFUNDED";
        order.paymentStatus = "REFUNDED";
        await payment.save(sessionOpt(session));
      }
    }

    await order.save(sessionOpt(session));
  });

  return order;
}

export async function requestReturn(orderId, userId, reason) {
  const order = await Order.findOne({ orderId: orderId.toUpperCase(), userId });
  if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");

  if (order.orderStatus !== "DELIVERED") {
    throw new AppError("Returns can only be requested for delivered orders", 400, "INVALID_STATE");
  }

  const deliveredAt = order.tracking?.deliveredAt || order.updatedAt;
  const daysSinceDelivery = (Date.now() - new Date(deliveredAt).getTime()) / (1000 * 60 * 60 * 24);
  if (daysSinceDelivery > 7) {
    throw new AppError("7-day return window has expired", 400, "RETURN_WINDOW_EXPIRED");
  }

  order.orderStatus = "RETURN_REQUESTED";
  order.statusHistory.push({
    status: "RETURN_REQUESTED",
    changedBy: userId,
    role: "customer",
    note: reason
  });
  await order.save();
  return order;
}
