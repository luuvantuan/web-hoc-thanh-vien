import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { aiErrorMessage } from "@/lib/ai-error";
import { suggestSeo } from "@/lib/seo-suggest";

// Nút "AI gợi ý SEO" trong trang soạn bài blog: chỉ admin dùng được. Trả gợi ý để admin xem lại rồi mới bấm Lưu.
export const maxDuration = 120;

export async function POST(req: Request) {
  const { user, profile } = await getSession();
  if (!user || !profile?.is_admin) return NextResponse.json({ error: "Chỉ admin mới dùng được." }, { status: 403 });
  if (!process.env.ANTHROPIC_API_KEY)
    return NextResponse.json({ error: "Chưa bật AI: cần thêm ANTHROPIC_API_KEY trên Vercel rồi Redeploy." }, { status: 503 });

  const b = await req.json().catch(() => null);
  const src = {
    title: String(b?.title ?? "").slice(0, 500),
    excerpt: String(b?.excerpt ?? "").slice(0, 2000),
    content: String(b?.content ?? "").slice(0, 60_000),
  };
  if (!src.title.trim() && !src.content.trim()) return NextResponse.json({ error: "Viết tiêu đề hoặc nội dung trước rồi bấm gợi ý." }, { status: 400 });

  try {
    return NextResponse.json(await suggestSeo(new Anthropic(), src));
  } catch (e) {
    console.error("seo", e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
    const msg = aiErrorMessage(e, "Chưa gợi ý được, thử lại sau.");
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
