import { Order, Product, Review } from "../models/index.js";
import { AppError } from "../utils/AppError.js";

const SORT_MAP = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { averageRating: -1, reviewCount: -1 }
};

export async function listProducts(query) {
  const { q, category, brand, minPrice, maxPrice, inStock, sort = "newest", page = 1, limit = 12 } = query;

  const filter = { isActive: true };
  if (q) filter.$text = { $search: q };
  if (category) filter.category = category;
  if (brand) filter.brand = brand;
  if (inStock === "true") filter.quantity = { $gt: 0 };
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = Number(minPrice);
    if (maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
  }

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort(SORT_MAP[sort] || SORT_MAP.newest)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter)
  ]);

  return {
    items,
    meta: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum)
    }
  };
}

export async function getProductBySlug(slug) {
  const product = await Product.findOne({ slug, isActive: true }).lean();
  if (!product) {
    throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  }

  const reviews = await Review.find({ productId: product._id, isHidden: false })
    .populate("userId", "name")
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  return { product, reviews };
}

export async function createProduct(payload) {
  return Product.create(payload);
}

export async function updateProduct(productId, payload) {
  const product = await Product.findByIdAndUpdate(productId, payload, {
    new: true,
    runValidators: true
  });
  if (!product) throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  return product;
}

export async function deactivateProduct(productId) {
  const product = await Product.findByIdAndUpdate(
    productId,
    { isActive: false },
    { new: true }
  );
  if (!product) throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  return product;
}

export async function addProductReview(userId, productId, { rating, title, comment }) {
  const deliveredOrder = await Order.findOne({
    userId,
    orderStatus: "DELIVERED",
    "items.productId": productId
  });
  if (!deliveredOrder) {
    throw new AppError(
      "Only customers with a delivered order can review this product",
      403,
      "VERIFIED_PURCHASE_REQUIRED"
    );
  }

  const review = await Review.create({
    productId,
    userId,
    orderId: deliveredOrder._id,
    rating,
    title,
    comment,
    isVerifiedPurchase: true
  });

  const stats = await Review.aggregate([
    { $match: { productId: review.productId, isHidden: false } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } }
  ]);

  if (stats.length > 0) {
    await Product.findByIdAndUpdate(productId, {
      averageRating: Math.round(stats[0].avg * 10) / 10,
      reviewCount: stats[0].count
    });
  }

  return review;
}
