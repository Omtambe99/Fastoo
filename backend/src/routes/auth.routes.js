import { Router } from "express";
import { z } from "zod";
import * as authCtrl from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authLimiter } from "../middleware/rateLimiter.js";
import { validate } from "../middleware/validate.middleware.js";

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Invalid 10-digit Indian phone number"),
  password: z.string().min(8).max(72)
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1)
});

router.post("/register", authLimiter, validate(registerSchema), authCtrl.register);
router.post("/login", authLimiter, validate(loginSchema), authCtrl.login);
router.post("/refresh", authLimiter, authCtrl.refresh);
router.post("/logout", authenticate, authCtrl.logout);

export default router;
