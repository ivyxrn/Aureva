import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import sharp from "sharp";
import app from "../src/server.js";
import { createRateLimiter } from "../src/middleware/rateLimitMiddleware.js";
import { cacheService } from "../src/services/cacheService.js";
import {
  computeSquareCropRegion,
  standardizeGarmentImage,
  validateImageSignature,
} from "../src/utils/imageStandardizer.js";

test("Wardrobe routes reject malformed Authorization headers with 401", async () => {
  const res = await request(app)
    .get("/api/wardrobe/items")
    .set("Authorization", "Token invalid-scheme");
  assert.equal(res.status, 401);
  assert.ok(typeof res.body.error === "string");
});

test("validateImageSignature rejects non-image buffers", async () => {
  const badBuffer = Buffer.from("not-an-image-at-all");
  await assert.rejects(() => validateImageSignature(badBuffer), {
    message: /Unsupported or corrupted/i,
  });
});

test("computeSquareCropRegion produces 1:1 square on portrait images", () => {
  const region = computeSquareCropRegion(576, 1024, [150, 120, 750, 880]);
  assert.equal(region.cropWidth, region.cropHeight);
  assert.equal(region.cropWidth, 576);
  assert.ok(region.top >= 0 && region.top + region.cropHeight <= 1024);
});

test("standardizeGarmentImage outputs 512x512 WebP and 320x320 thumbnail", async () => {
  const dummyPng = await sharp({
    create: {
      width: 240,
      height: 240,
      channels: 4,
      background: { r: 83, g: 91, b: 61, alpha: 1 },
    },
  })
    .png()
    .toBuffer();

  const out = await standardizeGarmentImage(dummyPng, "tops");
  const origMeta = await sharp(out.originalWebp).metadata();
  const thumbMeta = await sharp(out.thumbnailWebp).metadata();

  assert.equal(origMeta.format, "webp");
  assert.equal(origMeta.width, 512);
  assert.equal(origMeta.height, 512);
  assert.equal(thumbMeta.format, "webp");
  assert.equal(thumbMeta.width, 320);
  assert.equal(thumbMeta.height, 320);
});

test("createRateLimiter enforces maxRequests and sets Retry-After on 429", async () => {
  const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 2 });
  let nextCalled = 0;
  const mockReq = { ip: "127.0.0.1" };
  const headers = {};
  let statusCode = 200;
  let body = null;
  const mockRes = {
    setHeader(k, v) {
      headers[k] = v;
    },
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };

  await limiter(mockReq, mockRes, () => {
    nextCalled += 1;
  });
  await limiter(mockReq, mockRes, () => {
    nextCalled += 1;
  });
  await limiter(mockReq, mockRes, () => {
    nextCalled += 1;
  });

  assert.equal(nextCalled, 2);
  assert.equal(statusCode, 429);
  assert.equal(Number(headers["RateLimit-Limit"]), 2);
  assert.ok(Number(headers["Retry-After"]) >= 1);
  assert.ok(typeof body?.error === "string");
});

test("GET /health returns 200 with uptime, cache backend, and X-Request-Id", async () => {
  const res = await request(app).get("/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.status, "ok");
  assert.equal(typeof res.body.uptime, "number");
  assert.ok(["memory", "redis"].includes(res.body.cache));
  assert.ok(["memory", "redis"].includes(res.body.cacheBackend));
  assert.ok(typeof res.headers["x-request-id"] === "string");
});

test("cacheService supports set, get, and delByPrefix", async () => {
  const prefix = `test:wardrobe:${Date.now()}:`;
  await cacheService.set(`${prefix}a`, { items: [1, 2] }, 30_000);
  await cacheService.set(`${prefix}b`, { items: [3] }, 30_000);

  const cachedA = await cacheService.get(`${prefix}a`);
  assert.deepEqual(cachedA, { items: [1, 2] });

  await cacheService.delByPrefix(prefix);
  const afterPurgeA = await cacheService.get(`${prefix}a`);
  const afterPurgeB = await cacheService.get(`${prefix}b`);
  assert.equal(afterPurgeA, null);
  assert.equal(afterPurgeB, null);
});

test("GET /api/weather rejects missing city and coordinates with 400", async () => {
  const res = await request(app).get("/api/weather");
  assert.equal(res.status, 400);
  assert.ok(typeof res.body.error === "string");
});

test("GET /api/weather serves cached city weather with X-Cache HIT", async () => {
  const key = "weather:city:aureva-test-city";
  const mockWeather = {
    tempC: 28,
    feelsLikeC: 30,
    humidity: 60,
    condition: "Clear sky",
    icon: "clear",
    locationName: "Aureva Test City",
  };
  await cacheService.set(key, mockWeather, 60);

  const res = await request(app).get("/api/weather?city=Aureva-Test-City");
  assert.equal(res.status, 200);
  assert.equal(res.headers["x-cache"], "HIT");
  assert.deepEqual(res.body, mockWeather);

  await cacheService.del(key);
});
