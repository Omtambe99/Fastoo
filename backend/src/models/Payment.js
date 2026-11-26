import mongoose from "mongoose";

const refundSchema = new mongoose.Schema(
  {
    razorpayRefundId: { type: String, required: true },
    amount: { type: Number, required: true, min: 1 },
    reason: String,
    status: { type: String, enum: ["PENDING", "PROCESSED", "FAILED"], default: "PENDING" },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const paymentSchema = new mongoose.Schema(
  {
    paymentId: { type: String, required: true, uppercase: true, trim: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    razorpayOrderId: { type: String, required: true },
    razorpayPaymentId: { type: String, default: null },
    razorpaySignature: { type: String, default: null },
    amount: { type: Number, required: true, min: 100 },
    currency: { type: String, default: "INR", immutable: true },
    method: { type: String, default: null },
    status: {
      type: String,
      enum: [
        "CREATED",
        "ATTEMPTED",
        "CAPTURED",
        "FAILED",
        "REFUND_PENDING",
        "PARTIALLY_REFUNDED",
        "REFUNDED"
      ],
      default: "CREATED"
    },
    refunds: [refundSchema],
    failureReason: { type: String, default: null }
  },
  { timestamps: true }
);

paymentSchema.index({ paymentId: 1 }, { unique: true });
paymentSchema.index({ razorpayOrderId: 1 }, { unique: true });
paymentSchema.index({ razorpayPaymentId: 1 }, { unique: true, sparse: true });
paymentSchema.index({ orderId: 1, status: 1 });

export const Payment = mongoose.model("Payment", paymentSchema);
