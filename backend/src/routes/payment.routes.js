import { Router } from "express";
import { z } from "zod";
import * as paymentCtrl from "../controllers/payment.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { paymentLimiter } from "../middleware/rateLimiter.js";
import { validate } from "../middleware/validate.middleware.js";

const router = Router();
router.use(authenticate, paymentLimiter);

const verifySchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1)
});

router.post("/verify", validate(verifySchema), paymentCtrl.verify);
router.post("/:orderId/retry", paymentCtrl.retry);

export default router;
