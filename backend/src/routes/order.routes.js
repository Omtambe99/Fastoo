import { Router } from "express";
import { z } from "zod";
import * as orderCtrl from "../controllers/order.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { paymentLimiter } from "../middleware/rateLimiter.js";
import { validate } from "../middleware/validate.middleware.js";

const router = Router();
router.use(authenticate);

const checkoutSchema = z.object({
  addressId: z.string().min(1),
  paymentMethod: z.enum(["RAZORPAY", "COD"]).default("RAZORPAY"),
  couponCode: z.string().trim().optional()
});

const reasonSchema = z.object({
  reason: z.string().trim().min(3).max(300).optional()
});

router.post("/checkout", paymentLimiter, validate(checkoutSchema), orderCtrl.checkout);
router.get("/", orderCtrl.listMine);
router.get("/:orderId", orderCtrl.getOne);
router.post("/:orderId/cancel", validate(reasonSchema), orderCtrl.cancel);
router.post("/:orderId/return", validate(z.object({ reason: z.string().trim().min(5).max(300) })), orderCtrl.requestReturn);

export default router;
