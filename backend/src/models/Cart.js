import mongoose from "mongoose";

const cartItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    sku: { type: String, required: true, trim: true, uppercase: true },
    quantity: { type: Number, required: true, min: 1, max: 10 }
  },
  { _id: false }
);

const cartSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: [cartItemSchema],
    couponCode: { type: String, trim: true, uppercase: true, default: null }
  },
  { timestamps: true }
);

cartSchema.index({ userId: 1 }, { unique: true });

export const Cart = mongoose.model("Cart", cartSchema);
