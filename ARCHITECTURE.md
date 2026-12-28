# AUREVA Architecture

## Request Flow
```text
Client (React + Vite)
  ├─ Client Resource Cache (frontend/src/lib/clientCache.ts)
  │    ├─ In-memory cache (staleTime: 3-5 min, gcTime: 20 min)
  │    ├─ In-flight request deduplication
  │    ├─ localStorage persistence (keyed by userId/city, cleared on logout)
  │    └─ Lightweight /meta (updated_at + count) check before full refetch
  │
  ▼
CDN / Edge (Immutable WebP garment assets, Cache-Control: max-age=31536000;
            Public city weather, Cache-Control: public, max-age=300)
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
  ├──▶ Redis (REDIS_URL, TLS auto-enabled for rediss:// & *.upstash.io)
  │      ├─ Shared singleton ioredis client (enableOfflineQueue: false, 5s connect / 3s cmd timeout)
  │      ├─ Distributed Rate Limiter + Cache-Aside Store (SCAN prefix invalidation, no KEYS *)
  │      ├─ User wardrobe lists, favorites & /meta (120s TTL, invalidated on mutations)
  │      ├─ City weather (900s TTL) & city geocoding (86400s TTL)
  │      ├─ Graceful SIGINT/SIGTERM disconnect + GET /health cacheBackend status
  │      └─ (falls back to in-memory LRU/sliding-window in local dev or on Redis error)
  │
  └──▶ Supabase
         ├─ PostgreSQL (wardrobe_items, user_favorites + RLS + composite indexes)
         ├─ Private Storage (wardrobe-images bucket + signed URLs)
         └─ Auth (short-lived JWT + HttpOnly refresh cookie + queued 401 refresh)
```

---

## Standardizing Frontend Data Modules (`clientCache.ts`)
Every frontend data module (Wardrobe, Weather, Looks, Outfits, Profile) must use `createClientResourceCache` (`frontend/src/lib/clientCache.ts`) instead of raw `fetch` inside components:

```ts
import { createClientResourceCache } from "@/lib/clientCache";

const outfitsCache = createClientResourceCache<Outfit[]>({
  namespace: "outfits",
  staleTimeMs: 3 * 60 * 1000, // 3 minutes (no refetch across tab switches)
  gcTimeMs: 20 * 60 * 1000,   // 20 minutes in-memory retention
  persist: true,              // localStorage snapshot for 0 ms cold load
});
```

This automatically enforces across the app:
1. **0 ms hydration** from `localStorage` on page load (`getSync(scope)`).
2. **Zero duplicate network calls** when switching tabs within `staleTimeMs`, plus in-flight request deduplication.
3. **Zero wasted Supabase egress** on stale reloads when paired with a lightweight `checkVersion` (`/meta` `updated_at` + count check).
4. **Automatic logout cleanup** via `clearAllRegisteredClientCaches()` in `AuthContext.tsx`.

---

## Client-Side Image Standardization & Direct-to-Storage Uploads
To protect low-memory hosts (e.g. 512 MB RAM containers) from Sharp OOM crashes under concurrent uploads:
1. **Browser Canvas Standardization (`frontend/src/lib/imageProcessor.ts`):** `standardizeGarmentInBrowser` strips EXIF metadata (`createImageBitmap(..., { imageOrientation: "from-image" })`), resizes to the category canvas (`512×512`, `512×640`, or `512×320`), and encodes both `original.webp` and `thumbnail.webp` (`320×320`) in the browser.
2. **Presigned Direct Upload (`POST /api/wardrobe/items/upload-urls` → `PUT` → `POST /api/wardrobe/items/commit`):** The browser uploads both WebP files directly to Supabase Storage using short-lived signed upload URLs so **zero image bytes touch the Node.js server**, then commits the DB record.
3. **Zero-Sharp Fallback (`POST /api/wardrobe/items`):** If direct upload is unavailable and the client sends both pre-standardized `image` and `thumbnail` files, the backend validates magic bytes/size (`validateImageSignature`) and streams them directly to Supabase Storage without invoking `sharp`.

---

## Adding a New Future Backend Service (`createProtectedRouter.js`)
Every new feature module (e.g. `outfits`, `recommendations`, `social`, `notifications`) must use `createProtectedRouter` (`backend/src/utils/createProtectedRouter.js`):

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
router.addRoute("get", "/meta", { handler: getOutfitsMeta });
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
6. Shared external API caching (like `GET /api/weather` caching Open-Meteo per city for 15 minutes)

---

## Environment Variables: Local Dev vs. Production Scale

| Variable | Local Dev | Production Scale |
|---|---|---|
| `CORS_ORIGIN` | Optional (`localhost:5173,5174` allowed) | Required comma-separated allowlist (`https://aureva.app`) |
| `REDIS_URL` | Unset (uses in-memory LRU & sliding window) | Set `rediss://...` (Upstash / Redis) for shared cache & rate limits |
| `ENABLE_SELF_PING` | `false` / unset | `true` on single free-tier host; `false` on multi-instance load-balanced hosts |
| `SELF_PING_URL` | Unset | `https://<backend-domain>/health` |
| `GEMINI_API_KEY` | Set in root `.env` | Set in secret manager |
| `SUPABASE_URL` / `SUPABASE_ANON_KEY` | Set in root `.env` | Set in secret manager |
