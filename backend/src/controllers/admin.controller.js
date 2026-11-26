import * as adminService from "../services/admin.service.js";
import * as paymentService from "../services/payment.service.js";
import { asyncHandler, sendSuccess } from "../utils/apiResponse.js";

export const dashboard = asyncHandler(async (req, res) => {
  const kpis = await adminService.getDashboardKPIs();
  return sendSuccess(res, { data: kpis });
});

export const listOrders = asyncHandler(async (req, res) => {
  const { items, meta } = await adminService.listAllOrders(req.query);
  return sendSuccess(res, { data: items, meta });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await adminService.updateOrderStatus(
    req.params.orderId,
    req.user._id,
    req.body
  );
  return sendSuccess(res, { message: "Order status updated", data: order });
});

export const refundOrder = asyncHandler(async (req, res) => {
  const result = await paymentService.issueAdminRefund(
    req.params.orderId,
    req.user._id,
    req.body
  );
  return sendSuccess(res, { message: "Refund processed", data: result });
});

export const lowStock = asyncHandler(async (req, res) => {
  const items = await adminService.getLowStockProducts();
  return sendSuccess(res, { data: items });
});

export const adjustInventory = asyncHandler(async (req, res) => {
  const product = await adminService.adjustInventory(req.params.productId, req.body);
  return sendSuccess(res, { message: "Inventory adjusted", data: product });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await adminService.createCoupon(req.body);
  return sendSuccess(res, { statusCode: 201, message: "Coupon created", data: coupon });
});

export const listCoupons = asyncHandler(async (req, res) => {
  const coupons = await adminService.listCoupons();
  return sendSuccess(res, { data: coupons });
});

export const listUsers = asyncHandler(async (req, res) => {
  const { items, meta } = await adminService.listCustomers(req.query);
  return sendSuccess(res, { data: items, meta });
});

export const blockUser = asyncHandler(async (req, res) => {
  const user = await adminService.toggleUserBlock(req.params.userId, req.body.isBlocked);
  return sendSuccess(res, { message: "User status updated", data: user });
});
