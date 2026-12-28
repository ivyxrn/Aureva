import multer from "multer";
import { z } from "zod";
import {
  addFavorite,
  analyzeWardrobeGarment,
  analyzeWardrobeGarmentBatch,
  commitWardrobeItem,
  createWardrobeItem,
  createWardrobeUploadUrls,
  deleteWardrobeItem,
  getWardrobeMeta,
  listFavorites,
  listWardrobeItems,
  removeFavorite,
  validateWardrobeCutout,
} from "../controllers/wardrobeController.js";
import { createProtectedRouter } from "../utils/createProtectedRouter.js";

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

const favoriteSchema = z.object({
  itemId: z.string().trim().min(1, "itemId is required.").max(120),
});

const router = createProtectedRouter({
  requireAuth: true,
  defaultTier: "standardCrud",
});

router.addRoute("post", "/analyze", {
  tier: "aiCompute",
  middlewares: [upload.single("image")],
  handler: analyzeWardrobeGarment,
});

router.addRoute("post", "/analyze-batch", {
  tier: "aiCompute",
  middlewares: [upload.array("images", 15)],
  handler: analyzeWardrobeGarmentBatch,
});

router.addRoute("post", "/validate-cutout", {
  tier: "aiCompute",
  middlewares: [upload.single("image")],
  handler: validateWardrobeCutout,
});

router.addRoute("get", "/meta", {
  handler: getWardrobeMeta,
});

router.addRoute("get", "/items", {
  handler: listWardrobeItems,
});

router.addRoute("post", "/items/upload-urls", {
  handler: createWardrobeUploadUrls,
});

router.addRoute("post", "/items/commit", {
  handler: commitWardrobeItem,
});

router.addRoute("post", "/items", {
  middlewares: [
    upload.fields([
      { name: "image", maxCount: 1 },
      { name: "thumbnail", maxCount: 1 },
    ]),
  ],
  handler: createWardrobeItem,
});

router.addRoute("delete", "/items/:id", {
  handler: deleteWardrobeItem,
});

router.addRoute("get", "/favorites", {
  handler: listFavorites,
});

router.addRoute("post", "/favorites", {
  schema: favoriteSchema,
  handler: addFavorite,
});

router.addRoute("delete", "/favorites/:itemId", {
  handler: removeFavorite,
});

export default router;
