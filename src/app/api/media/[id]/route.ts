import { one } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIME: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  try {
    const row = await one<{ data: Buffer; format: string | null }>(
      "select b.data, a.format from media_blobs b join media_assets a on a.id = b.id where a.id = $1 limit 1",
      [id]
    );
    if (!row) return new Response("Not found", { status: 404 });
    const type = MIME[(row.format || "jpg").toLowerCase()] || "application/octet-stream";
    return new Response(new Uint8Array(row.data), {
      headers: {
        "content-type": type,
        "content-length": String(row.data.length),
        "cache-control": "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
