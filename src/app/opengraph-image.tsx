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
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#111111", color: "#f5f5f5", padding: "54px 60px", fontFamily: "Arial, Helvetica, sans-serif", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 22, letterSpacing: 4, color: "#3ddc84" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <img src={markDataUri} width={68} height={68} alt="" />
            <span>FATBOY SSE — IRVINGTON, NJ</span>
          </div>
          <span style={{ color: "rgba(245,245,245,0.7)" }}>EST. 1993</span>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 190, lineHeight: 0.86, fontWeight: 900, letterSpacing: -4 }}>FATBOY</span>
            <span style={{ fontSize: 190, lineHeight: 0.86, fontWeight: 900, letterSpacing: -4, color: "#3ddc84" }}>SSE</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 10, paddingBottom: 8 }}>
            <span style={{ background: "#3ddc84", color: "#111111", fontSize: 22, fontWeight: 700, padding: "8px 16px", borderRadius: 999 }}>RAP</span>
            <span style={{ background: "#3ddc84", color: "#111111", fontSize: 22, fontWeight: 700, padding: "8px 16px", borderRadius: 999 }}>COMEDY</span>
            <span style={{ background: "transparent", border: "2px solid rgba(245,245,245,0.45)", color: "#f5f5f5", fontSize: 22, fontWeight: 700, padding: "6px 14px", borderRadius: 999 }}>EVERYTHING ELSE</span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid rgba(255,255,255,0.16)", paddingTop: 22, fontSize: 22, color: "rgba(245,245,245,0.7)" }}>
          <span style={{ color: "#f5f5f5" }}>Music · Videos · The Wire · Story · Press · Booking</span>
          <span style={{ color: "#3ddc84" }}>● STREAM IT.</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
