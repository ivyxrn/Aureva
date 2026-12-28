import { Router } from "express";
import multer from "multer";
import {
  addFavorite,
  analyzeWardrobeGarment,
  analyzeWardrobeGarmentBatch,
  createWardrobeItem,
  deleteWardrobeItem,
  listFavorites,
  listWardrobeItems,
  removeFavorite,
  validateWardrobeCutout,
} from "../controllers/wardrobeController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { createRateLimiter } from "../middleware/rateLimitMiddleware.js";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB per file
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Unsupported image format. Please use JPEG, PNG, or WebP."));
    }
  },
});

const aiRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 12,
  message: "Too many garment analysis requests. Please wait a moment and try again.",
});

const crudRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 60,
  message: "Too many wardrobe requests. Please slow down.",
});

const router = Router();

router.use(authMiddleware);

router.post("/analyze", aiRateLimiter, upload.single("image"), analyzeWardrobeGarment);
router.post(
  "/analyze-batch",
  aiRateLimiter,
  upload.array("images", 15),
  analyzeWardrobeGarmentBatch,
);
router.post("/validate-cutout", aiRateLimiter, upload.single("image"), validateWardrobeCutout);
router.get("/items", crudRateLimiter, listWardrobeItems);
router.post(
  "/items",
  crudRateLimiter,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "thumbnail", maxCount: 1 },
  ]),
  createWardrobeItem,
);
router.delete("/items/:id", crudRateLimiter, deleteWardrobeItem);

router.get("/favorites", crudRateLimiter, listFavorites);
router.post("/favorites", crudRateLimiter, addFavorite);
router.delete("/favorites/:itemId", crudRateLimiter, removeFavorite);

export default router;
