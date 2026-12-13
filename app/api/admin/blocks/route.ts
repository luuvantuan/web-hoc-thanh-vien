import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { T_LANGS, translateDoc } from "@/lib/translate";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { aiErrorMessage } from "@/lib/ai-error";
import { applyBlockOp, mainLength, type BlockOp } from "@/lib/blocks";

export const maxDuration = 300;

// Sửa từng khối nội dung ngay trên trang học / trang blog (components/BlockEditor). Chỉ admin.
// Mỗi lần gửi kèm nội dung cũ của khối: nếu bài vừa bị sửa ở chỗ khác thì báo tải lại, không ghi đè.
export async function POST(req: Request) {
  const { supabase, user, profile } = await getSession();
  if (!user || !profile?.is_admin) return NextResponse.json({ error: "Chỉ admin mới sửa được." }, { status: 403 });
  const b = await req.json().catch(() => null);
  const kind = b?.kind === "blog" ? "blog" : b?.kind === "post" ? "post" : null;
  const slug = String(b?.slug ?? "");
  const op = String(b?.op ?? "");
  const index = Number(b?.index);
  if (!kind || !slug) return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
  if (op === "translate") return retranslate(supabase, kind, slug);
  if (!Number.isInteger(index) || !["edit", "insert", "delete", "move", "place"].includes(op))
    return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
  const text = String(b?.text ?? "").slice(0, 200_000);
  const old = String(b?.old ?? "");
  const o: BlockOp = op === "move" ? { op, index, old, dir: b?.dir === -1 ? -1 : 1 }
    : op === "place" ? { op, index, old, to: Number.isInteger(b?.to) ? b.to : -1 }
    : op === "delete" ? { op, index, old } : { op: op as "edit" | "insert", index, old, text };

  const table = kind === "blog" ? "blog_posts" : "posts";
  const { data: row, error } = await supabase.from(table).select("id, content").eq("slug", slug).maybeSingle();
  if (error || !row) return NextResponse.json({ error: "Không tìm thấy bài." }, { status: 404 });
  const next = applyBlockOp(String(row.content ?? ""), o);
  if (next === null) return NextResponse.json({ error: "Bài vừa thay đổi ở chỗ khác. Tải lại trang rồi sửa tiếp nhé." }, { status: 409 });
  const { error: e2 } = await supabase.from(table).update({ content: next, updated_at: new Date().toISOString() }).eq("id", row.id);
  if (e2) return NextResponse.json({ error: e2.message }, { status: 500 });

  revalidatePath(kind === "blog" ? `/blog/${slug}` : `/posts/${slug}`);
  return NextResponse.json({ ok: true });
}

type Sb = Awaited<ReturnType<typeof getSession>>["supabase"];

// Nút "Dịch lại" sau khi sửa: dịch phần tiếng Việt mới sang Anh, Trung, Tây Ban Nha (Claude Haiku, cùng key với dịch tự động).
async function retranslate(supabase: Sb, kind: "post" | "blog", slug: string) {
  if (!process.env.ANTHROPIC_API_KEY)
    return NextResponse.json({ error: "Chưa bật dịch tự động: cần thêm ANTHROPIC_API_KEY trên Vercel rồi Redeploy." }, { status: 503 });
  const table = kind === "blog" ? "blog_posts" : "posts";
  const { data: row } = await supabase.from(table).select("*").eq("slug", slug).maybeSingle();
  if (!row) return NextResponse.json({ error: "Không tìm thấy bài." }, { status: 404 });
  const content = String(row.content ?? "");
  // Bài học: chỉ dịch lại bài đã có bản dịch dạng <!-- ml:xx --> (mảng đa ngôn ngữ), để không chèn bản dịch vào khoá khác kiểu.
  if (kind === "post" && !content.includes("<!-- ml:"))
    return NextResponse.json({ error: "Bài này chưa có bản dịch để dịch lại." }, { status: 400 });
  const vi = content.slice(0, mainLength(content)).trim();
  const src = { title: String(row.title ?? ""), excerpt: String(row.excerpt ?? ""), content: vi };
  const client = new Anthropic();
  const res = await Promise.allSettled(T_LANGS.map((l) => translateDoc(client, src, l)));
  const got = T_LANGS.map((l, i) => [l, res[i]] as const).filter(([, r]) => r.status === "fulfilled") as [typeof T_LANGS[number], PromiseFulfilledResult<{ title: string; excerpt: string; content: string }>][];
  if (!got.length) {
    const e = (res[0] as PromiseRejectedResult).reason;
    console.error("dich-lai", e);
    return NextResponse.json({ error: aiErrorMessage(e, "Chưa dịch được, thử lại sau.") }, { status: 502 });
  }
  let update: Record<string, unknown>;
  if (kind === "blog") {
    const ml = { ...(row.ml ?? {}) } as Record<string, unknown>;
    for (const [l, r] of got) ml[l] = r.value;
    update = { ml };
  } else {
    // Bản dịch nằm sau <!-- ml:xx --> trong nội dung; ngôn ngữ nào dịch lỗi lần này thì giữ bản cũ.
    const parts = content.split(/\n*<!-- ml:(en|zh|es) -->\n*/);
    const old: Record<string, string> = {};
    for (let k = 1; k + 1 < parts.length; k += 2) old[parts[k]] = parts[k + 1].trim();
    for (const [l, r] of got) old[l] = r.value.content.trim();
    update = { content: [vi, ...T_LANGS.flatMap((l) => (old[l] ? [`<!-- ml:${l} -->\n\n${old[l]}`] : []))].join("\n\n") };
  }
  const { error } = await supabase.from(table).update({ ...update, updated_at: new Date().toISOString() }).eq("id", row.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  revalidatePath(kind === "blog" ? `/blog/${slug}` : `/posts/${slug}`);
  return NextResponse.json({ ok: true, langs: got.map(([l]) => l) });
}
