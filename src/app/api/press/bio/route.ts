import { NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getSiteSettings();
  const approved = settings.pressBioStatus === "approved";
  const header = approved ? "APPROVED BIOGRAPHY" : "WORKING BIOGRAPHY — OWNER APPROVAL PENDING";
  const body = [
    "FATBOY SSE — PRESS BIOGRAPHY",
    header,
    "",
    settings.pressBio,
    "",
    "—",
    approved
      ? "Approved by the Fatboy SSE team for press use."
      : "Built only from cited public sources. Final wording has not been approved by the owner; confirm before publication.",
    "",
    "Official channels:",
    ...settings.socialLinks.map((s) => `${s.platform}: ${s.handle} — ${s.url}`),
    "",
    "Press and booking requests: use the booking desk at /booking (choose Media or Interviews).",
    "Private management contacts are not published.",
  ].join("\n");
  return new NextResponse(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "content-disposition": `attachment; filename="fatboy-sse-${approved ? "approved" : "working"}-bio.txt"`,
      "cache-control": "no-store",
    },
  });
}
