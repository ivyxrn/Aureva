import crypto from "crypto";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/authRoutes.js";
import wardrobeRoutes from "./routes/wardrobeRoutes.js";
import weatherRoutes from "./routes/weatherRoutes.js";
import { RATE_LIMIT_TIERS } from "./middleware/rateLimitMiddleware.js";
import { cacheService, closeRedisClient } from "./services/cacheService.js";
import { startKeepAliveService } from "./services/keepAliveService.js";

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Security headers & trust proxy for accurate IP rate-limiting behind load balancers
app.set("trust proxy", 1);
app.use(helmet());
app.use(compression());

const configuredOrigins = (
  process.env.CORS_ORIGIN ||
  process.env.FRONTEND_URL ||
  "http://localhost:5173,http://localhost:5174"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const localhostOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

app.use(
  cors({
    origin(origin, callback) {
      if (
        !origin ||
        configuredOrigins.includes(origin) ||
        (process.env.NODE_ENV !== "production" &&
          localhostOriginPattern.test(origin))
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  }),
);

app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));

// Request correlation ID for distributed tracing
app.use((req, res, next) => {
  const requestId =
    (typeof req.headers["x-request-id"] === "string" &&
      req.headers["x-request-id"].trim()) ||
    crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);
  return next();
});

// Lightweight health endpoints (exempt from auth & strict rate limits)
const healthHandler = (_req, res) => {
  const cacheBackend = cacheService.isRedisActive() ? "redis" : "memory";
  res.status(200).json({
    status: "ok",
    service: "aureva-backend",
    uptime: Math.round(process.uptime()),
    cache: cacheBackend,
    cacheBackend,
    timestamp: new Date().toISOString(),
  });
};
app.get("/health", healthHandler);
app.get("/api/health", healthHandler);

// Global baseline rate limiter across all /api routes
app.use("/api", RATE_LIMIT_TIERS.globalBaseline());

app.use("/api/auth", authRoutes);
app.use("/api/wardrobe", wardrobeRoutes);
app.use("/api/weather", weatherRoutes);

app.use((err, req, res, _next) => {
  const status = err?.statusCode || err?.status || 400;
  console.error(`[${req.requestId || "no-id"}] Request error:`, err?.message || err);
  return res.status(status).json({
    error: err?.message || "Request error",
    requestId: req.requestId,
  });
});

if (process.env.NODE_ENV !== "test") {
  const server = app.listen(PORT, () => {
    console.log(`Aureva backend listening on http://localhost:${PORT}`);
    startKeepAliveService();
  });

  const gracefulShutdown = async (signal) => {
    console.log(`[server] ${signal} received, shutting down gracefully...`);
    server.close(async () => {
      await closeRedisClient();
      process.exit(0);
    });
    setTimeout(async () => {
      await closeRedisClient();
      process.exit(0);
    }, 5000).unref();
  };

  process.on("SIGINT", () => void gracefulShutdown("SIGINT"));
  process.on("SIGTERM", () => void gracefulShutdown("SIGTERM"));
}

export { app };
export default app;
