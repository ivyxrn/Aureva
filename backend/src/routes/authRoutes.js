import { Router } from "express";
import {
  getMe,
  login,
  logout,
  refreshSession,
  signup,
} from "../controllers/authController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { createRateLimiter } from "../middleware/rateLimitMiddleware.js";

const authRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 20,
  message: "Too many authentication attempts. Please wait a minute and try again.",
});

const router = Router();

router.post("/signup", authRateLimiter, signup);
router.post("/login", authRateLimiter, login);
router.post("/logout", logout);
router.post("/refresh", authRateLimiter, refreshSession);
router.get("/me", authMiddleware, getMe);

export default router;

