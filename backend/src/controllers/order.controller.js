import * as orderService from "../services/order.service.js";
import { asyncHandler, sendSuccess } from "../utils/apiResponse.js";

export const checkout = asyncHandler(async (req, res) => {
  const data = await orderService.initiateCheckout(req.user._id, req.body);
  return sendSuccess(res, { statusCode: 201, message: "Order initiated", data });
});

export const listMine = asyncHandler(async (req, res) => {
  const { items, meta } = await orderService.getMyOrders(req.user._id, req.query);
  return sendSuccess(res, { data: items, meta });
});

export const getOne = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderById(req.params.orderId, req.user);
  return sendSuccess(res, { data: order });
});

export const cancel = asyncHandler(async (req, res) => {
  const order = await orderService.cancelOrder(req.params.orderId, req.user, req.body?.reason);
  return sendSuccess(res, { message: "Order cancelled", data: order });
});

export const requestReturn = asyncHandler(async (req, res) => {
  const order = await orderService.requestReturn(
    req.params.orderId,
    req.user._id,
    req.body.reason
  );
  return sendSuccess(res, { message: "Return requested", data: order });
});
