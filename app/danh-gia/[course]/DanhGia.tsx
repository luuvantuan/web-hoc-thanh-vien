"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Item } from "@/lib/practice";
import ItemView, { grade, type Value } from "@/components/practice/ItemView";
import { earn } from "@/lib/garden";
import { recordReview } from "@/lib/mastery";

export type BankLesson = { slug: string; no: number; title: string; items: Item[] };
type Q = Item & { lesson: string };
type Status = "vung" | "can-hoc" | "chua-hoc";
export type DanhGiaResult = { at: number; mark: number; plan: { slug: string; no: number; title: string; status: Status }[] };

const TARGET = 20;
export const resultKey = (course: string) => `danh-gia:v1:${course}`;

function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/** Rút đề: trải đều các bài; khoá ít bài thì mỗi bài 2 câu, nhiều bài thì chọn các bài cách đều nhau. */
function pick(bank: BankLesson[]): { qs: Q[]; tested: BankLesson[] } {
  const tested = bank.length <= TARGET ? bank : Array.from({ length: TARGET }, (_, i) => bank[Math.floor((i * bank.length) / TARGET)]);
  const per = Math.min(2, Math.max(1, Math.floor(TARGET / tested.length)));
  const qs = tested.flatMap((l) => {
    const pref = shuffle(l.items).sort((a, b) => Number(b.kind === "tn" || b.kind === "dien") - Number(a.kind === "tn" || a.kind === "dien"));
    return pref.slice(0, per).map((it) => ({ ...it, lesson: l.slug }));
  });
  return { qs, tested };
}

function count(bank: BankLesson[]) {
  const n = Math.min(bank.length, TARGET);
  const per = Math.min(2, Math.max(1, Math.floor(TARGET / n)));
  return bank.slice(0, n).reduce((s, l) => s + Math.min(per, l.items.length), 0);
}

const LABEL: Record<Status, string> = { "vung": "✅ Đã vững", "can-hoc": "📖 Nên học lại", "chua-hoc": "🌱 Chưa học" };

export default function DanhGia({ bank, course, lop }: { bank: BankLesson[]; course: string; lop?: number }) {
  const [round, setRound] = useState<{ qs: Q[]; tested: BankLesson[] } | null>(null);
  const [vals, setVals] = useState<Record<string, Value>>({});
  const [skip, setSkip] = useState<Record<string, boolean>>({});
  const [result, setResult] = useState<DanhGiaResult | null>(null);
  const [last, setLast] = useState<DanhGiaResult | null>(null);

  useEffect(() => { try { setLast(JSON.parse(localStorage.getItem(resultKey(course)) ?? "null")); } catch {} }, [course, result]);

  const done = round ? round.qs.filter((q) => skip[q.id] || vals[q.id] !== undefined).length : 0;

  function start() {
    setRound(pick(bank)); setVals({}); setSkip({}); setResult(null);
    window.scrollTo(0, 0);
  }

  function submit() {
    if (!round) return;
    let sum = 0;
    const plan = round.tested.map((l) => {
      const qs = round.qs.filter((q) => q.lesson === l.slug);
      const sk = qs.filter((q) => skip[q.id]).length;
      const got = qs.reduce((s, q) => s + (skip[q.id] ? 0 : grade(q, vals[q.id]) ?? 0), 0);
      sum += got;
      const status: Status = sk === qs.length ? "chua-hoc" : got / qs.length >= 0.75 ? "vung" : "can-hoc";
      return { slug: l.slug, no: l.no, title: l.title, status };
    });
    for (const q of round.qs) if (!skip[q.id] && vals[q.id] !== undefined) {
      const g = grade(q, vals[q.id]) ?? 0;
      earn(1, g >= 0.5 ? 2 : 0, { id: q.id, kind: "item", ok: g >= 0.5 });
    }
    for (const p of plan) if (p.status !== "chua-hoc") recordReview(p.slug, p.status === "vung");
    const r: DanhGiaResult = { at: Date.now(), mark: Math.round((sum / round.qs.length) * 100) / 10, plan };
    try { localStorage.setItem(resultKey(course), JSON.stringify(r)); } catch {}
    setResult(r);
    window.scrollTo(0, 0);
  }

  const todo = useMemo(() => result?.plan.filter((p) => p.status !== "vung") ?? [], [result]);

  if (!round)
    return (
      <>
        <div className="card">
          <p style={{ marginTop: 0 }}>Bài tự đánh giá giúp <b>bạn</b> biết mình đang ở đâu: phần nào đã vững, phần nào cần học — để học đúng chỗ, khỏi mất thời gian học lại cái đã biết.</p>
          <ul>
            <li>Khoảng <b>{count(bank)} câu</b> rải đều các bài trong khoá, <b>không bấm giờ</b>.</li>
            <li>Câu nào chưa học tới thì bấm <b>“Mình chưa học phần này”</b> — thật thà để lộ trình đúng với bạn.</li>
            <li>Kết quả chỉ lưu trên máy của bạn. Làm lại bao nhiêu lần cũng được, mỗi lần câu hỏi khác nhau.</li>
          </ul>
          <button type="button" className="btn" onClick={start}>Bắt đầu tự đánh giá</button>
        </div>
        {last && <Plan r={last} title={`Kết quả lần trước (${new Date(last.at).toLocaleDateString("vi-VN")})`} />}
      </>
    );

  if (result)
    return (
      <>
        <div className="card ex-result">
          <div className="ex-mark">{result.mark}<small>/10</small></div>
          <p>
            {todo.length === 0 ? "Bạn đã vững toàn bộ các phần được kiểm tra. Thử làm đề thi thử để thử sức nhé!"
              : `Bạn đã vững ${result.plan.length - todo.length}/${result.plan.length} phần. Dưới đây là lộ trình gợi ý — học theo thứ tự từ trên xuống.`}
          </p>
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="btn ghost" onClick={start}>Làm lại với câu hỏi khác</button>
            <Link href={`/thi-thu/${course}`} className="btn ghost">📝 Thi thử cả khoá</Link>
          </div>
        </div>
        <Plan r={result} title="🗺️ Lộ trình của bạn" />
        <details className="card">
          <summary><b>Xem lời giải từng câu</b></summary>
          {round.qs.map((q, i) => (
            <div key={q.id}>
              <ItemView item={q} index={i} value={vals[q.id]} onChange={() => {}} revealed grade={lop} />
              <div className="muted small ex-from">{skip[q.id] ? "Bạn đánh dấu chưa học · " : ""}Bài: {bank.find((l) => l.slug === q.lesson)?.title}</div>
            </div>
          ))}
        </details>
      </>
    );

  return (
    <>
      <div className="ex-bar">
        <b>Tự đánh giá</b>
        <span>Đã làm {done}/{round.qs.length}</span>
        <button type="button" className="btn small" onClick={() => { if (done === round.qs.length || confirm(`Còn ${round.qs.length - done} câu chưa làm. Xem kết quả luôn?`)) submit(); }}>Xem kết quả</button>
      </div>
      {round.qs.map((q, i) => (
        <div key={q.id} className={skip[q.id] ? "dg-skip" : undefined}>
          <ItemView item={q} index={i} value={vals[q.id]} onChange={(v) => { setVals({ ...vals, [q.id]: v }); setSkip({ ...skip, [q.id]: false }); }} revealed={false} grade={lop} />
          <div className="qz-actions">
            <button type="button" className={`btn small ${skip[q.id] ? "" : "ghost"}`} onClick={() => { setSkip({ ...skip, [q.id]: !skip[q.id] }); setVals({ ...vals, [q.id]: undefined }); }}>
              {skip[q.id] ? "✓ Đã đánh dấu chưa học" : "🌱 Mình chưa học phần này"}
            </button>
          </div>
        </div>
      ))}
      <button type="button" className="btn" onClick={submit}>Xem kết quả</button>
    </>
  );
}

function Plan({ r, title }: { r: DanhGiaResult; title: string }) {
  const todo = r.plan.filter((p) => p.status !== "vung");
  const ok = r.plan.filter((p) => p.status === "vung");
  return (
    <div className="card dg-plan">
      <h2 style={{ marginTop: 0 }}>{title}</h2>
      {todo.length > 0 && (
        <ol>
          {todo.map((p) => (
            <li key={p.slug}>
              <Link href={`/posts/${p.slug}`}>Bài {p.no}. {p.title}</Link> <span className={`dg-tag ${p.status}`}>{LABEL[p.status]}</span>
            </li>
          ))}
        </ol>
      )}
      {ok.length > 0 && (
        <p className="small muted">✅ Đã vững: {ok.map((p) => `Bài ${p.no}`).join(", ")}</p>
      )}
    </div>
  );
}
