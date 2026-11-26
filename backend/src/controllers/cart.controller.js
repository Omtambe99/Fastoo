import * as cartService from "../services/cart.service.js";
import { asyncHandler, sendSuccess } from "../utils/apiResponse.js";

export const get = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(req.user._id);
  return sendSuccess(res, { data: cart });
});

export const addItem = asyncHandler(async (req, res) => {
  const cart = await cartService.addOrUpdateCartItem(req.user._id, req.body);
  return sendSuccess(res, { message: "Cart updated", data: cart });
});

export const updateItem = asyncHandler(async (req, res) => {
  const cart = await cartService.setCartItemQuantity(
    req.user._id,
    req.params.sku,
    req.body.quantity
  );
  return sendSuccess(res, { message: "Cart item updated", data: cart });
});

export const removeItem = asyncHandler(async (req, res) => {
  const cart = await cartService.removeCartItem(req.user._id, req.params.sku);
  return sendSuccess(res, { message: "Item removed from cart", data: cart });
});

export const merge = asyncHandler(async (req, res) => {
  const cart = await cartService.mergeGuestCart(req.user._id, req.body.items);
  return sendSuccess(res, { message: "Guest cart merged", data: cart });
});

export const applyCoupon = asyncHandler(async (req, res) => {
  const cart = await cartService.applyCoupon(req.user._id, req.body.code);
  return sendSuccess(res, { message: "Coupon applied", data: cart });
});
