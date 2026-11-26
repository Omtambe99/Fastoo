import { Router } from "express";
import { z } from "zod";
import * as productCtrl from "../controllers/product.controller.js";
import { authenticate, authorize } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

const router = Router();

const productSchema = z.object({
  productId: z.string().trim().min(2),
  sku: z.string().trim().min(2),
  name: z.string().trim().min(3).max(180),
  slug: z.string().trim().min(3),
  brand: z.string().trim().min(1),
  category: z.string().trim().min(1),
  description: z.string().min(10).max(5000),
  attributes: z
    .object({
      color: z.string().optional(),
      storage: z.string().optional(),
      ram: z.string().optional()
    })
    .optional(),
  specs: z
    .array(z.object({ group: z.string(), key: z.string(), value: z.string() }))
    .optional(),
  price: z.number().min(1),
  mrp: z.number().min(1),
  gstRatePercent: z.number().min(0).max(28).optional(),
  quantity: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(0).optional(),
  images: z.array(z.object({ url: z.string().url(), publicId: z.string().optional() })).min(1),
  warrantyMonths: z.number().int().min(0).optional(),
  returnWindowDays: z.number().int().min(0).optional()
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  comment: z.string().trim().min(3).max(2000)
});

router.get("/", productCtrl.list);
router.get("/:slug", productCtrl.getBySlug);

router.post("/", authenticate, authorize("admin"), validate(productSchema), productCtrl.create);
router.patch("/:productId", authenticate, authorize("admin"), productCtrl.update);
router.delete("/:productId", authenticate, authorize("admin"), productCtrl.remove);
router.post("/:productId/reviews", authenticate, validate(reviewSchema), productCtrl.addReview);

export default router;
