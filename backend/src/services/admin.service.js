import { Coupon, Order, Product, User } from "../models/index.js";
import { AppError } from "../utils/AppError.js";
import { restockInventory } from "./inventory.service.js";

const VALID_ADMIN_TRANSITIONS = {
  CONFIRMED: ["PACKED", "CANCELLED"],
  PACKED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["OUT_FOR_DELIVERY"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
  RETURN_REQUESTED: ["RETURN_APPROVED", "DELIVERED"],
  RETURN_APPROVED: ["RETURNED"]
};

export async function getDashboardKPIs() {
  const [revenueAgg, statusCounts, lowStockCount, totalUsers] = await Promise.all([
    Order.aggregate([
      { $match: { orderStatus: { $nin: ["CANCELLED", "PAYMENT_FAILED", "PENDING_PAYMENT"] } } },
      { $group: { _id: null, totalRevenue: { $sum: "$pricing.grandTotal" }, orderCount: { $sum: 1 } } }
    ]),
    Order.aggregate([{ $group: { _id: "$orderStatus", count: { $sum: 1 } } }]),
    Product.countDocuments({
      isActive: true,
      $expr: { $lte: ["$quantity", "$lowStockThreshold"] }
    }),
    User.countDocuments({ role: "customer" })
  ]);

  const totalRevenue = revenueAgg[0]?.totalRevenue || 0;
  const orderCount = revenueAgg[0]?.orderCount || 0;

  return {
    totalRevenue,
    totalOrders: orderCount,
    averageOrderValue: orderCount > 0 ? Math.round(totalRevenue / orderCount) : 0,
    lowStockCount,
    totalCustomers: totalUsers,
    ordersByStatus: Object.fromEntries(statusCounts.map((s) => [s._id, s.count]))
  };
}

export async function listAllOrders({ status, q, page = 1, limit = 20 }) {
  const filter = {};
  if (status) filter.orderStatus = status;
  if (q) filter.orderId = { $regex: q, $options: "i" };

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));

  const [items, total] = await Promise.all([
    Order.find(filter)
      .populate("userId", "name email phone")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Order.countDocuments(filter)
  ]);

  return {
    items,
    meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) }
  };
}

export async function updateOrderStatus(orderId, adminId, { status, courier, trackingNumber, note }) {
  const order = await Order.findOne({ orderId: orderId.toUpperCase() });
  if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");

  const allowed = VALID_ADMIN_TRANSITIONS[order.orderStatus] || [];
  if (!allowed.includes(status)) {
    throw new AppError(
      `Invalid transition from ${order.orderStatus} to ${status}`,
      400,
      "INVALID_STATUS_TRANSITION"
    );
  }

  if (status === "SHIPPED") {
    if (!courier || !trackingNumber) {
      throw new AppError("Courier and trackingNumber are required to ship", 400, "TRACKING_REQUIRED");
    }
    order.tracking = { ...order.tracking, courier, trackingNumber, shippedAt: new Date() };
  }

  if (status === "DELIVERED") {
    order.tracking = { ...order.tracking, deliveredAt: new Date() };
  }

  if (status === "RETURNED") {
    await restockInventory(order.items, null);
  }

  order.orderStatus = status;
  order.statusHistory.push({
    status,
    changedBy: adminId,
    role: "admin",
    note: note || `Status updated to ${status}`
  });
  await order.save();
  return order;
}

export async function getLowStockProducts() {
  return Product.find({
    isActive: true,
    $expr: { $lte: ["$quantity", "$lowStockThreshold"] }
  })
    .select("productId sku name brand category quantity reservedQuantity lowStockThreshold price")
    .sort({ quantity: 1 })
    .lean();
}

export async function adjustInventory(productId, { quantity }) {
  const product = await Product.findByIdAndUpdate(
    productId,
    { $set: { quantity } },
    { new: true, runValidators: true }
  );
  if (!product) throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
  return product;
}

export async function createCoupon(payload) {
  return Coupon.create(payload);
}

export async function listCoupons() {
  return Coupon.find().sort({ createdAt: -1 }).lean();
}

export async function listCustomers({ page = 1, limit = 20 }) {
  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));
  const [items, total] = await Promise.all([
    User.find({ role: "customer" })
      .select("name email phone isBlocked isEmailVerified createdAt")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    User.countDocuments({ role: "customer" })
  ]);
  return { items, meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) } };
}

export async function toggleUserBlock(userId, isBlocked) {
  const user = await User.findByIdAndUpdate(userId, { isBlocked }, { new: true }).select(
    "name email role isBlocked"
  );
  if (!user) throw new AppError("User not found", 404, "USER_NOT_FOUND");
  return user;
}
