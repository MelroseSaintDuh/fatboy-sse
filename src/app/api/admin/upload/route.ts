import { NextResponse } from "next/server";
import { requireActionPermission, logActivity, AuthError } from "@/lib/auth";
import { MAX_UPLOAD_BYTES, UploadValidationError, saveUploadedImage } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  // Same-origin check in addition to the SameSite=Lax session cookie.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      const allowed = (process.env.SERVER_ACTION_ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
      if (originHost !== host && !allowed.includes(originHost)) {
        return NextResponse.json({ error: "Cross-origin uploads are not allowed." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
    }
  }

  try {
    const user = await requireActionPermission("media:write");
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image file to upload." }, { status: 400 });
    if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "Images must be 3 MB or smaller." }, { status: 413 });
    const alt = typeof form.get("alt") === "string" ? String(form.get("alt")).slice(0, 240) : null;
    const folder = typeof form.get("folder") === "string" ? String(form.get("folder")) : "uploads";
    const buffer = Buffer.from(await file.arrayBuffer());
    const asset = await saveUploadedImage({ buffer, filename: file.name || "upload.jpg", alt, folder, uploaderEmail: user.email });
    await logActivity({ actor: user, action: "media_upload", entityType: "media", entityId: asset.id, summary: `Uploaded ${file.name} (${asset.source})`, meta: { source: asset.source, bytes: asset.bytes } });
    return NextResponse.json({ ok: true, id: asset.id, url: asset.url, source: asset.source, width: asset.width, height: asset.height });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: 401 });
    if (err instanceof UploadValidationError) return NextResponse.json({ error: err.message }, { status: 400 });
    console.error("[upload] failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "The upload could not be saved. Try a smaller image or paste an image URL instead." }, { status: 500 });
  }
}
