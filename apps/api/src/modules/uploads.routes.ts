import { createHash } from "node:crypto";
import { Router } from "express";
import { env } from "../config/env.js";
import { AppError, asyncHandler } from "../lib/http.js";
import { authenticate } from "../middlewares/auth.js";

const router = Router();

router.post(
  "/signature",
  authenticate,
  asyncHandler(async (req, res) => {
    if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
      throw new AppError(503, "File upload is not ready yet. Please contact us for help.", "UPLOAD_NOT_CONFIGURED");
    }
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = `${env.CLOUDINARY_UPLOAD_FOLDER}/${req.user!.role === "CUSTOMER" ? "customer" : "operations"}`;
    const signature = createHash("sha1")
      .update(`folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`)
      .digest("hex");
    res.json({
      data: {
        cloudName: env.CLOUDINARY_CLOUD_NAME,
        apiKey: env.CLOUDINARY_API_KEY,
        timestamp,
        folder,
        signature,
        uploadUrl: `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/auto/upload`,
        allowedFormats: ["jpg", "jpeg", "png", "webp", "pdf"],
        maxBytes: 8 * 1024 * 1024,
      },
    });
  }),
);

export default router;
