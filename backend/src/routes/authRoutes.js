import { Router } from "express";
import { z } from "zod";
import {
  getMe,
  login,
  logout,
  refreshSession,
  signup,
} from "../controllers/authController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { RATE_LIMIT_TIERS } from "../middleware/rateLimitMiddleware.js";
import { validateBody } from "../middleware/validateMiddleware.js";

const signupSchema = z.object({
  email: z.string().trim().email("Please provide a valid email address."),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters long.")
    .max(128, "Password is too long."),
  fullName: z.string().trim().max(120).optional(),
  full_name: z.string().trim().max(120).optional(),
  gender: z.string().trim().max(40).optional(),
  city: z.string().trim().max(120).optional(),
  location: z.record(z.unknown()).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().min(1, "Email and password are required."),
  password: z.string().min(1, "Email and password are required."),
});

const refreshSchema = z.object({
  refreshToken: z.string().trim().optional(),
});

const authStrictLimiter = RATE_LIMIT_TIERS.authStrict();

const router = Router();

router.post("/signup", authStrictLimiter, validateBody(signupSchema), signup);
router.post("/login", authStrictLimiter, validateBody(loginSchema), login);
router.post("/logout", logout);
router.post(
  "/refresh",
  authStrictLimiter,
  validateBody(refreshSchema),
  refreshSession,
);
router.get("/me", authMiddleware, getMe);

export default router;
