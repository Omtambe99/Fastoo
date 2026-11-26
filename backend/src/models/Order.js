import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    sku: { type: String, required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 1 },
    gstRatePercent: { type: Number, required: true },
    taxAmount: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
    itemStatus: {
      type: String,
      enum: ["ACTIVE", "CANCELLED", "RETURN_REQUESTED", "RETURNED"],
      default: "ACTIVE"
    }
  },
  { _id: true }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    role: { type: String, enum: ["customer", "admin", "system"], required: true },
    note: { type: String, maxlength: 300 },
    timestamp: { type: Date, default: Date.now }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, uppercase: true, trim: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: {
      type: [orderItemSchema],
      validate: [(arr) => arr.length >= 1, "Order must have at least 1 item"]
    },
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      line1: { type: String, required: true },
      line2: String,
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true },
      country: { type: String, default: "IN" }
    },
    pricing: {
      subtotal: { type: Number, required: true, min: 0 },
      discount: { type: Number, default: 0, min: 0 },
      taxTotal: { type: Number, required: true, min: 0 },
      shippingFee: { type: Number, default: 0, min: 0 },
      grandTotal: { type: Number, required: true, min: 1 }
    },
    couponCode: { type: String, default: null },
    paymentMethod: { type: String, enum: ["RAZORPAY", "COD"], required: true },
    paymentStatus: {
      type: String,
      enum: ["PENDING", "CAPTURED", "FAILED", "REFUND_PENDING", "PARTIALLY_REFUNDED", "REFUNDED"],
      default: "PENDING"
    },
    orderStatus: {
      type: String,
      enum: [
        "PENDING_PAYMENT",
        "CONFIRMED",
        "PACKED",
        "SHIPPED",
        "OUT_FOR_DELIVERY",
        "DELIVERED",
        "PAYMENT_FAILED",
        "CANCELLED",
        "RETURN_REQUESTED",
        "RETURN_APPROVED",
        "RETURNED"
      ],
      default: "PENDING_PAYMENT"
    },
    statusHistory: [statusHistorySchema],
    tracking: {
      courier: String,
      trackingNumber: String,
      shippedAt: Date,
      deliveredAt: Date
    },
    expiresAt: { type: Date, default: null }
  },
  { timestamps: true }
);

orderSchema.index({ orderId: 1 }, { unique: true });
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1, expiresAt: 1 });

export const Order = mongoose.model("Order", orderSchema);
