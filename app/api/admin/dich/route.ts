import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { aiErrorMessage } from "@/lib/ai-error";
import { T_LANGS, translateDoc, type TLang } from "@/lib/translate";

// Nút "Dịch tự động" trong trang quản trị: chỉ admin dùng được. Trả bản dịch để admin xem lại rồi mới bấm Lưu.
export const maxDuration = 300;

export async function POST(req: Request) {
  const { user, profile } = await getSession();
  if (!user || !profile?.is_admin) return NextResponse.json({ error: "Chỉ admin mới dùng được." }, { status: 403 });
  if (!process.env.ANTHROPIC_API_KEY)
    return NextResponse.json({ error: "Chưa bật dịch tự động: cần thêm ANTHROPIC_API_KEY trên Vercel rồi Redeploy." }, { status: 503 });

  const b = await req.json().catch(() => null);
  const src = {
    title: String(b?.title ?? "").slice(0, 500),
    excerpt: String(b?.excerpt ?? "").slice(0, 2000),
    content: String(b?.content ?? "").slice(0, 120_000),
  };
  if (!src.title.trim() && !src.content.trim()) return NextResponse.json({ error: "Chưa có tiêu đề hay nội dung tiếng Việt để dịch." }, { status: 400 });
  const langs = (Array.isArray(b?.langs) ? b.langs : T_LANGS).filter((l: string): l is TLang => (T_LANGS as string[]).includes(l));

  const client = new Anthropic();
  // Dịch song song từng ngôn ngữ; ngôn ngữ nào lỗi thì báo riêng, các ngôn ngữ khác vẫn trả về.
  const results = await Promise.allSettled(langs.map((l: TLang) => translateDoc(client, src, l)));
  const out: Partial<Record<TLang, { title: string; excerpt: string; content: string }>> = {};
  const failed: string[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") out[langs[i] as TLang] = r.value;
    else {
      failed.push(langs[i]);
      const e = r.reason;
      console.error("dich", langs[i], e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
    }
  });
  if (!Object.keys(out).length) {
    const e = (results[0] as PromiseRejectedResult | undefined)?.reason;
    const msg = e instanceof Error && e.message === "too_long" ? "Bài quá dài để dịch một lần. Chia bài nhỏ hơn rồi thử lại."
      : aiErrorMessage(e, "Chưa dịch được, thử lại sau.");
    return NextResponse.json({ error: msg }, { status: 502 });
  }
  return NextResponse.json({ ...out, failed });
}
