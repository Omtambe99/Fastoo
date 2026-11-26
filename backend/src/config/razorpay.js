import Razorpay from "razorpay";
import { env } from "./env.js";
import { AppError } from "../utils/AppError.js";

let razorpayInstance = null;

export function getRazorpayClient() {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new AppError(
      "Razorpay credentials are not configured in .env",
      503,
      "RAZORPAY_NOT_CONFIGURED"
    );
  }
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET
    });
  }
  return razorpayInstance;
}
