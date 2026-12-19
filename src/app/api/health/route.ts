import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getIntegrationStatus } from "@/lib/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  let db = false;
  try {
    await query("select 1");
    db = true;
  } catch {
    db = false;
  }
  const status = getIntegrationStatus();
  return NextResponse.json(
    {
      ok: db,
      service: "fatboy-sse-hq",
      database: db ? "connected" : "unavailable",
      integrations: {
        database: status.database && db,
        resend: status.resend && status.resendFrom,
        cloudinary: status.cloudinary,
        youtubeDataApi: status.youtube,
        socialApis: status.socialApis,
        realtime: status.realtime,
        adminLiveStream: db,
      },
      time: new Date().toISOString(),
    },
    { status: db ? 200 : 503, headers: { "cache-control": "no-store" } }
  );
}
