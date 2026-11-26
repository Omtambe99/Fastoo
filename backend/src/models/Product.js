import mongoose from "mongoose";

const specSchema = new mongoose.Schema(
  {
    group: { type: String, required: true, trim: true },
    key: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true }
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true, trim: true, uppercase: true },
    sku: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true, minlength: 3, maxlength: 180 },
    slug: { type: String, required: true, lowercase: true, trim: true },
    brand: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, required: true, maxlength: 5000 },
    attributes: {
      color: { type: String, trim: true },
      storage: { type: String, trim: true },
      ram: { type: String, trim: true }
    },
    specs: [specSchema],
    price: { type: Number, required: true, min: 1 },
    mrp: { type: Number, required: true, min: 1 },
    gstRatePercent: { type: Number, default: 18, min: 0, max: 28 },
    quantity: { type: Number, required: true, min: 0, default: 0 },
    reservedQuantity: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    images: {
      type: [{ url: String, publicId: String }],
      validate: [(arr) => arr.length >= 1 && arr.length <= 10, "1 to 10 images required"]
    },
    warrantyMonths: { type: Number, default: 12, min: 0 },
    returnWindowDays: { type: Number, default: 7, min: 0 },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

productSchema.pre("validate", function (next) {
  if (this.price > this.mrp) {
    return next(new Error("Selling price cannot exceed MRP"));
  }
  next();
});

productSchema.index({ productId: 1 }, { unique: true });
productSchema.index({ sku: 1 }, { unique: true });
productSchema.index({ slug: 1 }, { unique: true });
productSchema.index({ isActive: 1, category: 1, brand: 1, price: 1 });
productSchema.index({ name: "text", brand: "text", description: "text" });

export const Product = mongoose.model("Product", productSchema);
