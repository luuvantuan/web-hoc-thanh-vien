// Tra từ tiếng Trung: /api/tra-han?q=<chữ Hán | pinyin | Hán Việt | nghĩa tiếng Việt>
import { NextResponse } from "next/server";
import { searchHan, wordAt } from "@/lib/han-search";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  // ?seg=<chuỗi chữ Hán>&i=<vị trí>: từ dài nhất chứa chữ được chạm trong bài học
  const seg = sp.get("seg");
  if (seg) return NextResponse.json({ hit: wordAt(seg.slice(0, 40), Math.max(0, Number(sp.get("i")) || 0)) }, { headers: { "cache-control": "public, max-age=3600, s-maxage=86400" } });
  const q = sp.get("q") ?? "";
  const hits = searchHan(q);
  return NextResponse.json({ q, hits }, { headers: { "cache-control": "public, max-age=3600, s-maxage=86400" } });
}
