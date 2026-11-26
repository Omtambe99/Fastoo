import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/index.js";
import { AppError } from "../utils/AppError.js";

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

function issueTokens(user) {
  const accessToken = jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN }
  );
  const refreshToken = jwt.sign(
    { sub: user._id.toString(), type: "refresh" },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
  );
  return { accessToken, refreshToken };
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    addresses: user.addresses,
    isEmailVerified: user.isEmailVerified
  };
}

export async function registerUser({ name, email, phone, password }) {
  const existing = await User.findOne({ $or: [{ email }, { phone }] });
  if (existing) {
    throw new AppError("Email or phone already registered", 409, "USER_EXISTS");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, phone, passwordHash, role: "customer" });

  const { accessToken, refreshToken } = issueTokens(user);
  user.refreshTokens.push({
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  });
  await user.save();

  return { user: sanitizeUser(user), accessToken, refreshToken };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
  }
  if (user.isBlocked) {
    throw new AppError("Account has been blocked", 403, "ACCOUNT_BLOCKED");
  }

  const { accessToken, refreshToken } = issueTokens(user);
  // Keep latest 5 active refresh tokens per user
  user.refreshTokens = [
    ...user.refreshTokens.filter((t) => t.expiresAt > new Date()).slice(-4),
    { tokenHash: hashToken(refreshToken), expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
  ];
  await user.save();

  return { user: sanitizeUser(user), accessToken, refreshToken };
}

export async function refreshSession(refreshToken) {
  if (!refreshToken) {
    throw new AppError("Refresh token missing", 401, "UNAUTHORIZED");
  }

  const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
  const tokenHash = hashToken(refreshToken);

  const user = await User.findOne({
    _id: decoded.sub,
    "refreshTokens.tokenHash": tokenHash
  });
  if (!user || user.isBlocked) {
    throw new AppError("Invalid refresh session", 401, "UNAUTHORIZED");
  }

  // Rotate refresh token
  user.refreshTokens = user.refreshTokens.filter(
    (t) => t.tokenHash !== tokenHash && t.expiresAt > new Date()
  );
  const tokens = issueTokens(user);
  user.refreshTokens.push({
    tokenHash: hashToken(tokens.refreshToken),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  });
  await user.save();

  return { user: sanitizeUser(user), ...tokens };
}

export async function logoutUser(userId, refreshToken) {
  if (!userId || !refreshToken) return;
  await User.updateOne(
    { _id: userId },
    { $pull: { refreshTokens: { tokenHash: hashToken(refreshToken) } } }
  );
}

export async function getProfile(userId) {
  const user = await User.findById(userId);
  if (!user) throw new AppError("User not found", 404, "USER_NOT_FOUND");
  return sanitizeUser(user);
}

export async function updateProfile(userId, { name, phone }) {
  const user = await User.findByIdAndUpdate(
    userId,
    { ...(name ? { name } : {}), ...(phone ? { phone } : {}) },
    { new: true, runValidators: true }
  );
  if (!user) throw new AppError("User not found", 404, "USER_NOT_FOUND");
  return sanitizeUser(user);
}

export async function addAddress(userId, addressData) {
  const user = await User.findById(userId);
  if (!user) throw new AppError("User not found", 404, "USER_NOT_FOUND");
  if (user.addresses.length >= 10) {
    throw new AppError("Maximum 10 addresses allowed", 400, "ADDRESS_LIMIT_REACHED");
  }

  if (addressData.isDefault || user.addresses.length === 0) {
    user.addresses.forEach((a) => (a.isDefault = false));
    addressData.isDefault = true;
  }
  user.addresses.push(addressData);
  await user.save();
  return user.addresses;
}

export async function removeAddress(userId, addressId) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $pull: { addresses: { _id: addressId } } },
    { new: true }
  );
  if (!user) throw new AppError("User not found", 404, "USER_NOT_FOUND");
  return user.addresses;
}
