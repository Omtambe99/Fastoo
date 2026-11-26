import * as productService from "../services/product.service.js";
import { asyncHandler, sendSuccess } from "../utils/apiResponse.js";

export const list = asyncHandler(async (req, res) => {
  const { items, meta } = await productService.listProducts(req.query);
  return sendSuccess(res, { data: items, meta });
});

export const getBySlug = asyncHandler(async (req, res) => {
  const result = await productService.getProductBySlug(req.params.slug);
  return sendSuccess(res, { data: result });
});

export const create = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(req.body);
  return sendSuccess(res, { statusCode: 201, message: "Product created", data: product });
});

export const update = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(req.params.productId, req.body);
  return sendSuccess(res, { message: "Product updated", data: product });
});

export const remove = asyncHandler(async (req, res) => {
  const product = await productService.deactivateProduct(req.params.productId);
  return sendSuccess(res, { message: "Product deactivated", data: product });
});

export const addReview = asyncHandler(async (req, res) => {
  const review = await productService.addProductReview(
    req.user._id,
    req.params.productId,
    req.body
  );
  return sendSuccess(res, { statusCode: 201, message: "Review submitted", data: review });
});
