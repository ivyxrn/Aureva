import { Router } from "express";
import multer from "multer";
import {
  addFavorite,
  createWardrobeItem,
  deleteWardrobeItem,
  listFavorites,
  listWardrobeItems,
  removeFavorite,
} from "../controllers/wardrobeController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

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

const router = Router();

router.use(authMiddleware);

router.get("/items", listWardrobeItems);
router.post(
  "/items",
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "thumbnail", maxCount: 1 },
  ]),
  createWardrobeItem,
);
router.delete("/items/:id", deleteWardrobeItem);

router.get("/favorites", listFavorites);
router.post("/favorites", addFavorite);
router.delete("/favorites/:itemId", removeFavorite);

export default router;
