# AUREVA Architecture

## Request Flow
```text
Client (React + Vite)
  │
  ▼
CDN / Edge (Immutable WebP garment assets, Cache-Control: max-age=31536000)
  │
  ▼
Load Balancer (TLS termination, X-Request-Id)
  │
  ▼
Stateless Express API (backend/src/server.js)
  ├─ Helmet security headers & strict CORS_ORIGIN allowlist
  ├─ Global baseline rate limiter (/api)
  ├─ Local JWKS JWT verification (cached public keys, zero auth round-trip)
  ├─ Tiered rate limiters (authStrict, aiCompute, standardCrud)
  ├─ Zod payload validation
  │
  ├──▶ Redis (REDIS_URL) ── Distributed Rate Limiter + Cache-Aside Store
  │      (falls back to in-memory LRU/sliding-window in local dev)
  │
  └──▶ Supabase
         ├─ PostgreSQL (wardrobe_items, user_favorites + RLS + composite indexes)
         ├─ Private Storage (wardrobe-images bucket + signed URLs)
         └─ Auth (short-lived JWT + HttpOnly refresh cookie)
```

## Adding a New Future Service
Every new feature module (e.g. `outfits`, `recommendations`, `social`, `notifications`) should use `createProtectedRouter` (`backend/src/utils/createProtectedRouter.js`):

```js
import { z } from "zod";
import { createProtectedRouter } from "../utils/createProtectedRouter.js";

const createOutfitSchema = z.object({
  name: z.string().trim().min(1).max(120),
  itemIds: z.array(z.string().uuid()).min(1),
});

const router = createProtectedRouter({
  requireAuth: true,
  defaultTier: "standardCrud",
});

router.addRoute("get", "/", { handler: listOutfits });
router.addRoute("post", "/", {
  schema: createOutfitSchema,
  handler: createOutfit,
});

export default router;
```

This automatically enforces:
1. `authMiddleware` (JWKS + `req.user.id` scoping)
2. Tiered rate limiting (`RateLimit-*` headers + `429` JSON)
3. Zod schema validation (`400` JSON on invalid input)
4. Request correlation IDs (`X-Request-Id`) and centralized error handling
5. `cacheService` cache-aside reads & prefix invalidation on mutations

## Environment Variables: Local Dev vs. Production Scale

| Variable | Local Dev | Production Scale |
|---|---|---|
| `CORS_ORIGIN` | Optional (`localhost:5173,5174` allowed) | Required comma-separated allowlist (`https://aureva.app`) |
| `REDIS_URL` | Unset (uses in-memory LRU & sliding window) | Set `rediss://...` (Upstash / Redis) for shared cache & rate limits |
| `ENABLE_SELF_PING` | `false` / unset | `true` on single free-tier host; `false` on multi-instance load-balanced hosts |
| `SELF_PING_URL` | Unset | `https://<backend-domain>/health` |
| `GEMINI_API_KEY` | Set in root `.env` | Set in secret manager |
| `SUPABASE_URL` / `SUPABASE_ANON_KEY` | Set in root `.env` | Set in secret manager |
