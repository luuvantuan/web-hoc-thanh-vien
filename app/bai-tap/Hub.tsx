"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export type HubGroup = { tab: string; name: string; courseNo: number; lessons: { slug: string; title: string; n: number }[] };

const TAB_NAME = (t: string) => (t.startsWith("lop-") ? `Lớp ${t.slice(4)}` : t === "luyen-thi" ? "Luyện thi" : t === "ngoai-ngu" ? "Ngoại ngữ" : "Khác");
const TAB_ORDER = (t: string) => (t.startsWith("lop-") ? Number(t.slice(4)) : t === "luyen-thi" ? 20 : t === "ngoai-ngu" ? 21 : 22);

export default function Hub({ groups }: { groups: HubGroup[] }) {
  const tabs = useMemo(() => [...new Set(groups.map((g) => g.tab))].sort((a, b) => TAB_ORDER(a) - TAB_ORDER(b)), [groups]);
  const [tab, setTab] = useState(tabs.includes("lop-8") ? "lop-8" : tabs[0]);
  const [scores, setScores] = useState<Record<string, { score: number }>>({});
  useEffect(() => {
    try { setScores(JSON.parse(localStorage.getItem("ket-qua:v1") ?? "{}")); } catch {}
    const saved = localStorage.getItem("bai-tap:tab");
    if (saved && tabs.includes(saved)) setTab(saved);
  }, [tabs]);
  const pick = (t: string) => { setTab(t); try { localStorage.setItem("bai-tap:tab", t); } catch {} };
  const shown = groups.filter((g) => g.tab === tab);
  const total = shown.reduce((s, g) => s + g.lessons.reduce((x, l) => x + l.n, 0), 0);
  const done = shown.reduce((s, g) => s + g.lessons.filter((l) => scores[l.slug]).length, 0);
  const lessons = shown.reduce((s, g) => s + g.lessons.length, 0);

  return (
    <>
      <nav className="bt-tabs" aria-label="Chọn lớp / mảng">
        {tabs.map((t) => (
          <button key={t} type="button" className={`bt-tab${t === tab ? " on" : ""}`} onClick={() => pick(t)}>{TAB_NAME(t)}</button>
        ))}
      </nav>
      <p className="small muted">{total} câu trong {lessons} bài · bạn đã làm {done} bài</p>
      {shown.map((g) => {
        const sum = g.lessons.reduce((x, l) => x + l.n, 0);
        return (
          <section key={g.name} className="card bt-course">
            <h2>{g.name} <span className="small muted">· {sum} câu</span></h2>
            <ul className="bt-list">
              {g.lessons.map((l) => {
                const s = scores[l.slug]?.score;
                return (
                  <li key={l.slug}>
                    <Link href={`/posts/${l.slug}#bai-tap`}>{l.title}</Link>
                    <span className="bt-meta">
                      <span className="muted">{l.n} câu</span>
                      {s !== undefined && <span className={`bt-score${s >= 80 ? " ok" : s >= 50 ? " mid" : " low"}`}>{s}%</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
