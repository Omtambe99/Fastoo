import { Router } from "express";
import { z } from "zod";
import * as adminCtrl from "../controllers/admin.controller.js";
import { authenticate, authorize } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

const router = Router();
router.use(authenticate, authorize("admin"));

const statusSchema = z.object({
  status: z.enum(["PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "RETURN_APPROVED", "RETURNED", "CANCELLED"]),
  courier: z.string().trim().optional(),
  trackingNumber: z.string().trim().optional(),
  note: z.string().trim().max(300).optional()
});

const couponSchema = z.object({
  code: z.string().trim().min(2).toUpperCase(),
  discountType: z.enum(["PERCENT", "FLAT"]),
  value: z.number().min(1),
  maxDiscount: z.number().min(0).optional(),
  minOrderAmount: z.number().min(0).optional(),
  validUntil: z.coerce.date(),
  usageLimit: z.number().int().min(1).optional()
});

router.get("/dashboard", adminCtrl.dashboard);
router.get("/orders", adminCtrl.listOrders);
router.patch("/orders/:orderId/status", validate(statusSchema), adminCtrl.updateOrderStatus);
router.post("/orders/:orderId/refund", adminCtrl.refundOrder);

router.get("/inventory/low-stock", adminCtrl.lowStock);
router.patch(
  "/inventory/:productId",
  validate(z.object({ quantity: z.number().int().min(0) })),
  adminCtrl.adjustInventory
);

router.get("/coupons", adminCtrl.listCoupons);
router.post("/coupons", validate(couponSchema), adminCtrl.createCoupon);

router.get("/users", adminCtrl.listUsers);
router.patch("/users/:userId/block", validate(z.object({ isBlocked: z.boolean() })), adminCtrl.blockUser);

export default router;
