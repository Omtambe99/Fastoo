import { Router } from "express";
import { z } from "zod";
import * as cartCtrl from "../controllers/cart.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

const router = Router();
router.use(authenticate);

const addItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(10).default(1)
});

const updateItemSchema = z.object({
  quantity: z.number().int().min(0).max(10)
});

const mergeSchema = z.object({
  items: z.array(addItemSchema)
});

const couponSchema = z.object({
  code: z.string().trim().min(2)
});

router.get("/", cartCtrl.get);
router.post("/items", validate(addItemSchema), cartCtrl.addItem);
router.patch("/items/:sku", validate(updateItemSchema), cartCtrl.updateItem);
router.delete("/items/:sku", cartCtrl.removeItem);
router.post("/merge", validate(mergeSchema), cartCtrl.merge);
router.post("/coupon", validate(couponSchema), cartCtrl.applyCoupon);

export default router;
