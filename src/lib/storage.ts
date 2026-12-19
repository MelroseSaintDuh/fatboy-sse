import "server-only";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { one, query } from "./db";
import type { MediaAsset } from "./types";

export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

/** A rejected upload (size, type or empty file) — reported to the admin as a 400. */
export class UploadValidationError extends Error {}

/** Identify an image from its magic bytes. SVG is deliberately rejected. */
export function sniffImage(buffer: Buffer): { mime: string; ext: string } | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", ext: "png" };
  const head6 = buffer.subarray(0, 6).toString("ascii");
  if (head6 === "GIF87a" || head6 === "GIF89a") return { mime: "image/gif", ext: "gif" };
  if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

export function isCloudinaryConfigured(): boolean {
  return !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
}

function cleanName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 80) || "upload";
}

async function uploadToCloudinary(buffer: Buffer, folder: string, filename: string) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `fatboy-sse/${folder || "uploads"}`, resource_type: "image", use_filename: true, unique_filename: true, filename_override: cleanName(filename) },
      (error, result) => {
        if (error || !result) reject(error || new Error("Cloudinary did not return an asset."));
        else resolve(result);
      }
    );
    stream.end(buffer);
  });
}

/**
 * Saves an uploaded image. When Cloudinary server credentials are present the
 * file goes to Cloudinary and the CDN URL is stored. Otherwise the image is
 * stored in Postgres (media_blobs, max 3 MB) and served from /api/media/[id], so
 * uploads still work without an extra vendor credential.
 */
export async function saveUploadedImage(input: { buffer: Buffer; filename: string; alt?: string | null; folder?: string | null; uploaderEmail?: string | null }): Promise<MediaAsset> {
  const { buffer, filename } = input;
  if (buffer.length === 0) throw new UploadValidationError("The file is empty.");
  if (buffer.length > MAX_UPLOAD_BYTES) throw new UploadValidationError("Images must be 3 MB or smaller.");
  const kind = sniffImage(buffer);
  if (!kind) throw new UploadValidationError("Only JPG, PNG, WebP and GIF images are accepted.");

  const safeName = cleanName(filename);
  const alt = (input.alt || "").trim().slice(0, 240) || null;
  const folder = (input.folder || "uploads").replace(/[^a-z0-9/_-]/gi, "").slice(0, 60) || "uploads";

  if (isCloudinaryConfigured()) {
    const result = await uploadToCloudinary(buffer, folder, safeName);
    const row = await one<MediaAsset>(
      `insert into media_assets(public_id,url,resource_type,format,width,height,bytes,alt,folder,source,original_name)
       values ($1,$2,'image',$3,$4,$5,$6,$7,$8,'cloudinary',$9) returning *`,
      [result.public_id, result.secure_url, result.format || kind.ext, result.width || null, result.height || null, result.bytes || buffer.length, alt, folder, safeName]
    );
    if (!row) throw new Error("Could not record the uploaded asset.");
    return row;
  }

  const created = await one<MediaAsset>(
    `insert into media_assets(url,resource_type,format,bytes,alt,folder,source,original_name)
     values ('pending','image',$1,$2,$3,$4,'database',$5) returning *`,
    [kind.ext, buffer.length, alt, folder, safeName]
  );
  if (!created) throw new Error("Could not record the uploaded asset.");
  const url = `/api/media/${created.id}`;
  await query("insert into media_blobs(id,data) values ($1,$2)", [created.id, buffer]);
  const updated = await one<MediaAsset>("update media_assets set url=$1 where id=$2 returning *", [url, created.id]);
  return updated || { ...created, url };
}
