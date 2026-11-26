import { Router } from "express";
import { z } from "zod";
import * as authCtrl from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

const router = Router();
router.use(authenticate);

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().regex(/^[6-9]\d{9}$/).optional()
});

const addressSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().regex(/^[6-9]\d{9}$/),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2),
  state: z.string().trim().min(2),
  postalCode: z.string().regex(/^\d{6}$/, "Invalid 6-digit PIN code"),
  isDefault: z.boolean().optional()
});

router.get("/me", authCtrl.getMe);
router.patch("/me", validate(updateProfileSchema), authCtrl.updateMe);
router.post("/me/addresses", validate(addressSchema), authCtrl.addAddress);
router.delete("/me/addresses/:addressId", authCtrl.deleteAddress);

export default router;
