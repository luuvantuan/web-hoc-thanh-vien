import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { extractPractice, type Item } from "@/lib/practice";
import { seededOrder } from "@/lib/seeded-order";
import { lessonHtml } from "@/lib/video";
import { parseTitle } from "@/lib/course";
import PrintButton from "./PrintButton";

export const metadata: Metadata = { title: "In đề" };

const L = "ABCDEFGH";
// Bản in phải trộn vế phải (NỐI) và các bước (XẾP), nếu không đáp án nằm sẵn trên đề.
// Vế phải trùng nhau (câu phân loại) chỉ in một lần.
const noiOrder = (it: Extract<Item, { kind: "noi" }>) =>
  seededOrder(it.right.length, it.id).filter((r, k, arr) => arr.findIndex((x) => it.right[x] === it.right[r]) === k);
const xepOrder = (it: Extract<Item, { kind: "xep" }>) => seededOrder(it.steps.length, it.id);
const dien = (it: Extract<Item, { kind: "dien" }>) => it.parts.map((p, i) => p + (i < it.blanks.length ? " <span class='pr-blank'></span> " : "")).join("");

function question(it: Item, n: number) {
  const head = `<b>Câu ${n}.</b> `;
  switch (it.kind) {
    case "tn":
      return `<div class="pr-q">${head}${it.q}<ol class="pr-opts">${it.options.map((o, i) => `<li><b>${L[i]}.</b> ${o}</li>`).join("")}</ol></div>`;
    case "ds":
      return `<div class="pr-q">${head}${it.q}<ol class="pr-ds">${it.statements.map((s, i) => `<li><b>${"abcd"[i] ?? i + 1})</b> ${s}<span class="pr-ds-box">Đ ☐ &nbsp; S ☐</span></li>`).join("")}</ol></div>`;
    case "dien":
      return `<div class="pr-q">${head}${dien(it)}</div>`;
    case "noi": {
      const r = noiOrder(it);
      const rows = Math.max(it.left.length, r.length);
      return `<div class="pr-q">${head}${it.q}<table class="pr-noi">${Array.from({ length: rows }, (_, i) => `<tr><td>${i < it.left.length ? `${i + 1}. ${it.left[i]}` : ""}</td><td>${i < r.length ? `${L[i]}. ${it.right[r[i]]}` : ""}</td></tr>`).join("")}</table></div>`;
    }
    case "xep":
      return `<div class="pr-q">${head}${it.q}<ul>${xepOrder(it).map((k, i) => `<li><b>${L[i]}.</b> ${it.steps[k]}</li>`).join("")}</ul></div>`;
    case "tl":
      return `<div class="pr-q">${head}${it.q}<div class="pr-lines"></div></div>`;
  }
}

function answer(it: Item) {
  switch (it.kind) {
    case "tn": return it.correct.map((i) => L[i]).join(", ");
    case "ds": return it.truth.map((t, i) => `${"abcd"[i] ?? i + 1}) ${t ? "Đ" : "S"}`).join(" · ");
    case "dien": return it.blanks.map((b) => b[0]).join("; ");
    case "noi": {
      const r = noiOrder(it);
      return it.left.map((_, i) => `${i + 1}–${L[r.findIndex((x) => it.right[x] === it.right[i])]}`).join(", ");
    }
    case "xep": {
      const o = xepOrder(it);
      return it.steps.map((_, k) => L[o.indexOf(k)]).join(" → ");
    }
    case "tl": return "xem gợi ý";
  }
}

// Bản in của một đề: câu hỏi trước, đáp án và lời giải ở trang sau (như đề thi trên giấy).
export default async function InDe({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { supabase } = await requireUser(`/in-de/${slug}`);
  const { data: post } = await supabase.from("posts").select("title, content").eq("slug", slug).maybeSingle();
  if (!post?.content) notFound();
  const px = extractPractice(post.content, slug);
  if (!px.items.length) notFound();
  const t = parseTitle(post.title);

  // Đề tự luận (Ngữ văn): câu hỏi đã nằm trong phần nội dung, các khối bài tập chỉ là đáp án.
  const paper = /Tự làm trên giấy/.test(post.content);
  const chunks = px.content.replace(/^.*Tự làm trên giấy.*$/m, "").split(/<!--px:(\d+)-->/);
  let n = 0;
  const qHtml = chunks
    .map((c, i) => (i % 2 === 0 ? lessonHtml(c) : paper ? "" : px.groups[Number(c)].map((it) => question(it, ++n)).join("")))
    .join("");
  const tnKeys = paper ? [] : px.items.map((it, i) => ({ n: i + 1, a: answer(it) }));

  return (
    <div className="wrap narrow pr-page">
      <div className="no-print pr-tools card">
        <p style={{ margin: 0 }}>Bản in đề: câu hỏi ở trước, <b>đáp án và lời giải ở trang mới phía sau</b>. Gợi ý: in xong, cất phần đáp án đi, làm bài đúng giờ rồi mới chấm.</p>
        <div className="row" style={{ gap: 8, marginTop: 10 }}>
          <PrintButton />
          <Link href={`/posts/${slug}`} className="btn ghost">← Về trang đề</Link>
        </div>
      </div>
      <header className="pr-head">
        <div>{t.courseName ?? ""}</div>
        <h1>{t.shortTitle}</h1>
        <div className="pr-name">Họ và tên: ………………………………………… &nbsp; Ngày làm: ……/……/………</div>
      </header>
      <article className="pr-body" dangerouslySetInnerHTML={{ __html: qHtml }} />
      <section className="pr-answers">
        <h2>Đáp án và lời giải — {t.shortTitle}</h2>
        {tnKeys.length > 0 && (
          <table className="pr-key">
            <tbody>
              {tnKeys.map((k) => (
                <tr key={k.n}><td>Câu {k.n}</td><td dangerouslySetInnerHTML={{ __html: k.a }} /></tr>
              ))}
            </tbody>
          </table>
        )}
        {px.items.map((it, i) => (
          <div key={it.id} className="pr-sol">
            <b>{paper ? (it.kind === "tl" ? it.q.replace(/:$/, "") : `Câu ${i + 1}`) : `Câu ${i + 1}`}.</b>{" "}
            {!paper && <span>Đáp án: <b dangerouslySetInnerHTML={{ __html: answer(it) }} />. </span>}
            {paper && it.kind === "tn" && <span>Đáp án: <b dangerouslySetInnerHTML={{ __html: answer(it) }} />. </span>}
            {it.explain && <span dangerouslySetInnerHTML={{ __html: it.explain }} />}
          </div>
        ))}
      </section>
    </div>
  );
}
