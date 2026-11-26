import { env } from "../config/env.js";
import * as authService from "../services/auth.service.js";
import { asyncHandler, sendSuccess } from "../utils/apiResponse.js";

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: 7 * 24 * 60 * 60 * 1000
};

export const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.registerUser(req.body);
  res.cookie("refreshToken", refreshToken, REFRESH_COOKIE_OPTIONS);
  return sendSuccess(res, {
    statusCode: 201,
    message: "Account registered successfully",
    data: { user, accessToken }
  });
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.loginUser(req.body);
  res.cookie("refreshToken", refreshToken, REFRESH_COOKIE_OPTIONS);
  return sendSuccess(res, {
    message: "Logged in successfully",
    data: { user, accessToken }
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.refreshSession(
    req.cookies?.refreshToken
  );
  res.cookie("refreshToken", refreshToken, REFRESH_COOKIE_OPTIONS);
  return sendSuccess(res, { message: "Token refreshed", data: { user, accessToken } });
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logoutUser(req.user?._id, req.cookies?.refreshToken);
  res.clearCookie("refreshToken", REFRESH_COOKIE_OPTIONS);
  return sendSuccess(res, { message: "Logged out successfully" });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getProfile(req.user._id);
  return sendSuccess(res, { data: user });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user._id, req.body);
  return sendSuccess(res, { message: "Profile updated", data: user });
});

export const addAddress = asyncHandler(async (req, res) => {
  const addresses = await authService.addAddress(req.user._id, req.body);
  return sendSuccess(res, { statusCode: 201, message: "Address added", data: addresses });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const addresses = await authService.removeAddress(req.user._id, req.params.addressId);
  return sendSuccess(res, { message: "Address removed", data: addresses });
});
