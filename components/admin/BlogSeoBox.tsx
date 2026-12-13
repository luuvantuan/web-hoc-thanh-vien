"use client";

import { useEffect, useRef, useState } from "react";
import { seoChecks, toSlug } from "@/lib/seo";

type Init = { focus: string; title: string; desc: string };
type Idea = { focus_kw: string; seo_title: string; seo_desc: string; slug: string };

/** Bộ SEO của bài blog: từ khoá chính, tiêu đề và mô tả SEO riêng, AI gợi ý, xem trước trên Google và bảng chấm điểm.
 *  Đọc thẳng các ô trong form soạn bài nên tự cập nhật khi gõ; các ô SEO được lưu cùng bài khi bấm Lưu. */
export default function BlogSeoBox({ site, init }: { site: string; init?: Init }) {
  const box = useRef<HTMLDivElement>(null);
  const [focus, setFocus] = useState(init?.focus ?? "");
  const [seoTitle, setSeoTitle] = useState(init?.title ?? "");
  const [seoDesc, setSeoDesc] = useState(init?.desc ?? "");
  const [f, setF] = useState({ title: "", slug: "", excerpt: "", content: "", image: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [slugIdea, setSlugIdea] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const form = box.current?.closest("form");
    if (!form) return;
    const val = (n: string) => ((form.elements.namedItem(n) as HTMLInputElement | null)?.value ?? "").trim();
    const read = () =>
      setF((o) => {
        const n = { title: val("title"), slug: val("slug") || toSlug(val("title")).slice(0, 80), excerpt: val("excerpt"), content: val("content"), image: val("image") };
        return Object.keys(n).some((k) => n[k as keyof typeof n] !== o[k as keyof typeof o]) ? n : o;
      });
    read();
    form.addEventListener("input", read);
    form.addEventListener("change", read);
    // Trình soạn bài và ô ảnh có lúc đổi giá trị mà không phát sự kiện, nên đọc lại định kỳ.
    const t = setInterval(read, 1500);
    return () => {
      form.removeEventListener("input", read);
      form.removeEventListener("change", read);
      clearInterval(t);
    };
  }, []);

  const { score, checks } = seoChecks({ ...f, seoTitle, seoDesc, focus });
  const shownTitle = seoTitle || f.title;
  const shownDesc = seoDesc || f.excerpt;
  const words = f.content.replace(/```[\s\S]*?```/g, " ").replace(/!\[[^\]]*\]\([^)]*\)|<[^>]+>|[#*_>`\[\]()-]/g, " ").split(/\s+/).filter(Boolean).length;
  const tone = score >= 80 ? "good" : score >= 50 ? "mid" : "bad";

  async function suggest() {
    setBusy(true);
    setMsg("");
    try {
      const r = await fetch("/api/admin/seo", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: f.title, excerpt: f.excerpt, content: f.content }),
      });
      const j = (await r.json().catch(() => ({}))) as Partial<Idea> & { error?: string };
      if (!r.ok) throw new Error(j.error || "Chưa gợi ý được, thử lại sau.");
      if (j.focus_kw) setFocus(j.focus_kw);
      if (j.seo_title) setSeoTitle(j.seo_title);
      if (j.seo_desc) setSeoDesc(j.seo_desc);
      const s = toSlug(j.slug ?? "").slice(0, 80);
      setSlugIdea(s && s !== f.slug ? s : "");
      setMsg("Đã điền gợi ý. Xem lại, sửa nếu cần rồi bấm Lưu bài.");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function useSlug() {
    const el = box.current?.closest("form")?.elements.namedItem("slug") as HTMLInputElement | null;
    if (!el) return;
    el.value = slugIdea;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    setSlugIdea("");
  }

  return (
    <div ref={box} className="card stack blog-side-box">
      <div className="seo-head">
        <b>SEO lên Google</b>
        <span className={`seo-score seo-${tone}`} title="Điểm SEO của bài">{score}/100</span>
      </div>

      <label className="small">
        Từ khoá chính
        <input name="focus_kw" value={focus} onChange={(e) => setFocus(e.target.value)} maxLength={80} placeholder="vd: tập gym cho người gầy" />
      </label>
      <label className="small">
        Tiêu đề SEO <span className="muted">({shownTitle.length}/60, để trống thì dùng tiêu đề bài)</span>
        <input name="seo_title" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} maxLength={120} placeholder={f.title || "Tiêu đề hiện trên Google"} />
      </label>
      <label className="small">
        Mô tả SEO <span className="muted">({shownDesc.length}/160, để trống thì dùng mô tả ngắn)</span>
        <textarea name="seo_desc" rows={3} value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} maxLength={300} placeholder={f.excerpt || "Đoạn giới thiệu hiện dưới tiêu đề trên Google"} />
      </label>

      <button type="button" className="btn ghost" onClick={suggest} disabled={busy}>
        {busy ? "AI đang đọc bài…" : "✨ AI gợi ý SEO"}
      </button>
      {msg && <div className="small muted">{msg}</div>}
      {slugIdea && (
        <div className="small">
          Đường dẫn gợi ý: <code>{slugIdea}</code>{" "}
          <button type="button" className="btn ghost small" onClick={useSlug}>Dùng</button>
          <div className="muted">Chỉ nên đổi khi bài chưa đăng, vì đổi đường dẫn sẽ làm hỏng link đã chia sẻ.</div>
        </div>
      )}

      <div className="serp">
        <div className="serp-url">{site.replace(/^https?:\/\//, "")} › blog › {f.slug || "duong-dan"}</div>
        <div className="serp-title">{shownTitle || "Tiêu đề bài viết"}</div>
        <div className="serp-desc">{shownDesc || "Viết mô tả để Google và Facebook hiện đoạn giới thiệu này."}</div>
      </div>
      <div className="small muted">
        {words.toLocaleString("vi-VN")} chữ · khoảng {Math.max(1, Math.round(words / 220))} phút đọc
      </div>

      <button type="button" className="seo-toggle small" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? "▾" : "▸"} Bảng kiểm SEO ({checks.filter((c) => c.ok).length}/{checks.length} đạt)
      </button>
      {open && (
        <ul className="seo-checks small">
          {checks.map((c, i) => (
            <li key={i} className={c.ok ? "ok" : c.warn ? "warn" : "bad"}>
              <span aria-hidden>{c.ok ? "✓" : c.warn ? "!" : "✗"}</span> {c.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
