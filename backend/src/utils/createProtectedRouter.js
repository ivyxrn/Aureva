import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { RATE_LIMIT_TIERS } from "../middleware/rateLimitMiddleware.js";
import { validateBody } from "../middleware/validateMiddleware.js";

/**
 * Standard router factory for all current and future AUREVA services
 * (wardrobe, outfits, recommendations, social feed, notifications, etc.).
 *
 * Automatically enforces:
 * 1. Authentication (unless requireAuth: false)
 * 2. Tiered rate limiting (default: standardCrud)
 * 3. Optional Zod body validation
 * 4. Safe async error forwarding to the global error handler
 */
export function createProtectedRouter({
  requireAuth = true,
  defaultTier = "standardCrud",
} = {}) {
  const router = Router();

  if (requireAuth) {
    router.use(authMiddleware);
  }

  const defaultLimiter = RATE_LIMIT_TIERS[defaultTier]
    ? RATE_LIMIT_TIERS[defaultTier]()
    : RATE_LIMIT_TIERS.standardCrud();

  router.addRoute = function addRoute(
    method,
    path,
    { schema = null, tier = null, middlewares = [], handler },
  ) {
    const chain = [];
    chain.push(
      tier && RATE_LIMIT_TIERS[tier] ? RATE_LIMIT_TIERS[tier]() : defaultLimiter,
    );
    if (schema) {
      chain.push(validateBody(schema));
    }
    if (Array.isArray(middlewares) && middlewares.length > 0) {
      chain.push(...middlewares);
    }
    chain.push((req, res, next) =>
      Promise.resolve(handler(req, res, next)).catch(next),
    );

    router[method.toLowerCase()](path, ...chain);
    return router;
  };

  return router;
}
