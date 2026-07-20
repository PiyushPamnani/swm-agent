import { randomUUID } from "node:crypto";
import { Router } from "express";
import multer from "multer";

import { uploadBufferToCloudinary } from "../lib/cloudinary";
import { orderDb } from "../lib/orderDb";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(
        new Error(
          `Unsupported file type '${file.mimetype}'. Allowed: JPEG, PNG, WEBP, JPG.`,
        ),
      );
      return;
    }
    cb(null, true);
  },
});

export const router = Router();

router.post("/", (req, res) => {
  upload.single("file")(req, res, async (err) => {
    if (err) {
      const status =
        err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE"
          ? 400
          : 400;
      res.status(status).json({ error: err.message || "Upload failed." });
      return;
    }

    if (!req.file) {
      res
        .status(400)
        .json({ error: "No file provided under the 'file' field" });
      return;
    }

    const threadId =
      typeof req.body?.threadId === "string" && req.body.threadId.trim()
        ? req.body.threadId
        : null;

    let uploadResult: { url: string; thumbnailUrl: string; publicId: string };
    try {
      uploadResult = await uploadBufferToCloudinary(req.file.buffer, {
        publicId: randomUUID(),
      });
    } catch (error) {
      console.error("❌ Failed to upload image to Cloudinary:", error);
      res.status(500).json({ error: "Upload failed. Please try again." });
      return;
    }

    const imageId = randomUUID();
    try {
      await orderDb.query(
        `INSERT INTO uploaded_images (id, thread_id, cloudinary_public_id, url, thumbnail_url, created_at)
         VALUES ($1, $2, $3, $4, $5, NOW())`,
        [
          imageId,
          threadId,
          uploadResult.publicId,
          uploadResult.url,
          uploadResult.thumbnailUrl,
        ],
      );
    } catch (error) {
      console.error(
        "⚠️ Image uploaded to Cloudinary but failed to record in Postgres:",
        error,
      );
    }

    res.json({
      url: uploadResult.url,
      id: imageId,
      thumbnailUrl: uploadResult.thumbnailUrl,
    });
  });
});

export default router;
