import * as paymentService from "../services/payment.service.js";
import { asyncHandler, sendSuccess } from "../utils/apiResponse.js";

export const verify = asyncHandler(async (req, res) => {
  const data = await paymentService.verifyAndCapturePayment(req.user._id, req.body);
  return sendSuccess(res, { message: "Payment verified and order confirmed", data });
});

export const retry = asyncHandler(async (req, res) => {
  const data = await paymentService.retryPayment(req.params.orderId, req.user._id);
  return sendSuccess(res, { message: "Retry Razorpay order created", data });
});
