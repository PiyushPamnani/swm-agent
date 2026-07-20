import { v2 as cloudinary } from "cloudinary";

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

if (!cloudName || !apiKey || !apiSecret) {
  throw new Error(
    "Cloudinary is not configured — set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, " +
      "and CLOUDINARY_API_SECRET (see README for how to get these for free).",
  );
}

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
  secure: true,
});

export function uploadBufferToCloudinary(
  buffer: Buffer,
  options: { folder?: string; publicId?: string } = {},
): Promise<{ url: string; thumbnailUrl: string; publicId: string }> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder ?? "swm-cake-references",
        public_id: options.publicId,
        resource_type: "image",
        transformation: [
          { width: 1600, height: 1600, crop: "limit", quality: "auto:good" },
        ],
        eager: [
          {
            width: 300,
            height: 300,
            crop: "fill",
            gravity: "auto",
            quality: "auto:good",
          },
        ],
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Cloudinary upload failed with no result"));
          return;
        }
        const thumbnailUrl = result.eager?.[0]?.url ?? result.url;
        resolve({
          url: result.secure_url,
          thumbnailUrl,
          publicId: result.public_id,
        });
      },
    );
    uploadStream.end(buffer);
  });
}

export function isTrustedImageUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "res.cloudinary.com" &&
      parsed.pathname.startsWith(`/${cloudName}/`)
    );
  } catch {
    return false;
  }
}

export { cloudinary };
