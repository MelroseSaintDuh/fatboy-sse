import { ImageResponse } from "next/og";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const alt = "Fatboy SSE — Official Digital Headquarters";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const markDataUri = `data:image/png;base64,${readFileSync(join(process.cwd(), "public/icon-512.png")).toString("base64")}`;

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0C1113", color: "#E3E7E8", padding: "54px 60px", fontFamily: "Arial, Helvetica, sans-serif", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 22, letterSpacing: 4, color: "#D8F25A" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <img src={markDataUri} width={68} height={68} alt="" />
            <span>CH. 24 — OFFICIAL DIGITAL HEADQUARTERS</span>
          </div>
          <span style={{ color: "#9BA7AC" }}>IRVINGTON, NJ</span>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 190, lineHeight: 0.86, fontWeight: 900, letterSpacing: -6 }}>FATBOY</span>
            <span style={{ fontSize: 190, lineHeight: 0.86, fontWeight: 900, letterSpacing: -6 }}>
              SSE<span style={{ color: "#2F4BFF" }}>.</span>
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 10, paddingBottom: 8 }}>
            <span style={{ background: "#D8F25A", color: "#0C1113", fontSize: 22, fontWeight: 700, padding: "8px 14px" }}>RAP</span>
            <span style={{ background: "#E3E7E8", color: "#0C1113", fontSize: 22, fontWeight: 700, padding: "8px 14px" }}>COMEDY</span>
            <span style={{ background: "#FF5A3C", color: "#0C1113", fontSize: 22, fontWeight: 700, padding: "8px 14px" }}>EVERYTHING ELSE</span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid rgba(227,231,232,0.25)", paddingTop: 22, fontSize: 22, color: "#9BA7AC" }}>
          <span style={{ color: "#E3E7E8" }}>Music · Videos · The Wire · Story · Press · Booking</span>
          <span style={{ color: "#D8F25A" }}>● ON AIR</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
