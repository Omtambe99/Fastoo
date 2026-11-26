import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/index.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/apiResponse.js";

export const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError("Authentication required", 401, "UNAUTHORIZED");
  }

  const token = authHeader.split(" ")[1];
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);

  const user = await User.findById(decoded.sub).select("_id name email role isBlocked");
  if (!user) {
    throw new AppError("User account no longer exists", 401, "UNAUTHORIZED");
  }
  if (user.isBlocked) {
    throw new AppError("Account has been blocked. Contact support.", 403, "ACCOUNT_BLOCKED");
  }

  req.user = user;
  next();
});

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError("Forbidden: insufficient permissions", 403, "FORBIDDEN"));
    }
    next();
  };
}
