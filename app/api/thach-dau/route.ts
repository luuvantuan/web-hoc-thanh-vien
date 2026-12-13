// Thách đấu mỗi ngày: từ các bài người học đã làm bài tập, rút 5 câu (cố định theo ngày + người học).
// Ưu tiên bài làm còn yếu để ôn đúng chỗ.
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { extractPractice, autoGradable } from "@/lib/practice";
import { parseTitle } from "@/lib/course";

const N = 5;

function rng(seed: string) {
  let h = 1779033703;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 3432918353), (h = (h << 13) | (h >>> 19));
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Cần đăng nhập" }, { status: 401 });

  let body: { day?: string; lessons?: { slug: string; score: number }[] };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 }); }
  const day = /^\d{4}-\d{2}-\d{2}$/.test(body.day ?? "") ? body.day! : new Date().toISOString().slice(0, 10);
  const lessons = (Array.isArray(body.lessons) ? body.lessons : [])
    .filter((l) => typeof l?.slug === "string" && /^[a-z0-9-]{1,120}$/.test(l.slug))
    .slice(0, 300)
    .map((l) => ({ slug: l.slug, score: Number.isFinite(l.score) ? Math.max(0, Math.min(100, l.score)) : 50 }));
  if (!lessons.length) return NextResponse.json({ items: [] });

  const { data: posts } = await supabase.from("posts").select("slug, title, content").in("slug", lessons.map((l) => l.slug));
  const rand = rng(`${day}:${user.id}`);
  // Điểm thấp được ưu tiên, cộng chút ngẫu nhiên để mỗi ngày một khác.
  const pool = (posts ?? [])
    .map((p) => ({ p, items: extractPractice(p.content ?? "", p.slug).items.filter(autoGradable), w: (lessons.find((l) => l.slug === p.slug)?.score ?? 50) + rand() * 60 }))
    .filter((x) => x.items.length)
    .sort((a, b) => a.w - b.w);
  const out: (ReturnType<typeof extractPractice>["items"][number] & { from: string; slug: string })[] = [];
  for (let round = 0; out.length < N && round < N; round++)
    for (const x of pool) {
      if (out.length >= N) break;
      const left = x.items.filter((it) => !out.some((o) => o.id === it.id));
      if (!left.length) continue;
      const it = left[Math.floor(rand() * left.length)];
      const t = parseTitle(x.p.title);
      out.push({ ...it, from: t.courseName ? `${t.courseName} · ${t.shortTitle}` : t.shortTitle, slug: x.p.slug });
    }
  return NextResponse.json({ items: out }, { headers: { "cache-control": "no-store" } });
}
