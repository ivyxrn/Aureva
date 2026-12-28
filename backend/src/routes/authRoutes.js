import { z } from "zod";
import {
  getMe,
  login,
  logout,
  refreshSession,
  signup,
} from "../controllers/authController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { createProtectedRouter } from "../utils/createProtectedRouter.js";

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

const router = createProtectedRouter({
  requireAuth: false,
  defaultTier: "authStrict",
});

router.addRoute("post", "/signup", {
  schema: signupSchema,
  handler: signup,
});

router.addRoute("post", "/login", {
  schema: loginSchema,
  handler: login,
});

router.addRoute("post", "/logout", {
  tier: "standardCrud",
  handler: logout,
});

router.addRoute("post", "/refresh", {
  schema: refreshSchema,
  handler: refreshSession,
});

router.addRoute("get", "/me", {
  tier: "standardCrud",
  middlewares: [authMiddleware],
  handler: getMe,
});

export default router;
