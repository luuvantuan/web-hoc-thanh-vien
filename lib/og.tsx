// Ảnh xem trước khi chia sẻ link lên Facebook, Zalo… (Open Graph, 1200×630).
// Dùng phông Be Vietnam Pro (OFL, assets/fonts) để hiện đúng tiếng Việt có dấu.
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { SITE } from "@/lib/site";

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

const font = (w: string) => readFile(join(process.cwd(), "assets/fonts", `BeVietnamPro-${w}.ttf`));

export async function ogImage({ kicker, title, sub }: { kicker?: string; title: string; sub?: string }) {
  const [bold, regular] = await Promise.all([font("Bold"), font("Regular")]);
  const t = title.length > 90 ? title.slice(0, 88) + "…" : title;
  const s = sub && sub.length > 140 ? sub.slice(0, 138) + "…" : sub;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between",
          padding: "64px 72px", background: "linear-gradient(135deg, #fbfaf7 0%, #fff3ed 100%)", fontFamily: "BVP", color: "#1d1b16",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          {kicker && (
            <div style={{ display: "flex", fontSize: 30, color: "#b83f10", fontWeight: 700, marginBottom: 20 }}>{kicker}</div>
          )}
          <div style={{ display: "flex", fontSize: t.length > 50 ? 60 : 76, fontWeight: 700, lineHeight: 1.15 }}>{t}</div>
          {s && <div style={{ display: "flex", fontSize: 30, color: "#6b665c", marginTop: 24, lineHeight: 1.35 }}>{s}</div>}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 30 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", width: 18, height: 56, background: "#e2531b", borderRadius: 6, marginRight: 18 }} />
            <span style={{ fontWeight: 700 }}>{SITE.name}</span>
          </div>
          <span style={{ color: "#6b665c" }}>{SITE.url.replace("https://", "")}</span>
        </div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: "BVP", data: bold, weight: 700, style: "normal" },
        { name: "BVP", data: regular, weight: 400, style: "normal" },
      ],
    },
  );
}
