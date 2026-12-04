import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";

const cloudConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (cloudConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
}

export async function saveUpload(file, folder) {
  if (cloudConfigured) {
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        { folder: `jobconnect/${folder}`, resource_type: "auto" },
        (error, uploaded) => error ? reject(error) : resolve(uploaded)
      ).end(file.buffer);
    });
    return { url: result.secure_url, storageKey: result.public_id };
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("Configure Cloudinary before accepting uploads in production.");
  }
  const directory = path.resolve("uploads", folder);
  await fs.mkdir(directory, { recursive: true });
  const extension = path.extname(file.originalname).toLowerCase();
  const filename = `${randomUUID()}${extension}`;
  await fs.writeFile(path.join(directory, filename), file.buffer);
  return { url: `/uploads/${folder}/${filename}`, storageKey: filename };
}
