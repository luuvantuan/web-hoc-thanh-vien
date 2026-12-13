"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Review } from "@/components/practice/Flashcards";
import { SYNCED, loadCards, memoryLevel, saveCards, todayQueue, type SrsCard } from "@/lib/srs";

export default function DueReview() {
  const [all, setAll] = useState<SrsCard[] | null>(null);
  const [run, setRun] = useState<SrsCard[] | null>(null);

  useEffect(() => { setAll(Object.values(loadCards())); }, [run]);
  useEffect(() => {
    const f = () => { if (!run) setAll(Object.values(loadCards())); };
    window.addEventListener(SYNCED, f);
    return () => window.removeEventListener(SYNCED, f);
  }, [run]);
  if (!all) return null;

  const now = Date.now();
  const { reviews, news } = todayQueue(all, now);
  const due = [...reviews, ...news];
  const decks = Object.values(
    all.reduce<Record<string, { deck: string; href: string; total: number; due: number }>>((m, c) => {
      const d = (m[c.deck] ??= { deck: c.deck, href: c.href, total: 0, due: 0 });
      d.total++;
      if (c.due <= now) d.due++;
      return m;
    }, {}),
  );

  if (run) return <Review queue={run} onDone={() => setRun(null)} />;

  if (!all.length)
    return (
      <div className="card">
        Bạn chưa có thẻ nào. Vào một bài học, kéo xuống phần <b>Thẻ nhớ ôn tập</b> và bấm <b>Học bộ thẻ này</b>.
        <p><Link href="/mang/pho-thong" className="btn">Chọn bài học</Link></p>
      </div>
    );

  return (
    <>
      <div className="card fc-today">
        <div>
          <b style={{ fontSize: 32 }}>{due.length}</b> thẻ hôm nay
          <div className="small muted">
            {reviews.length} thẻ ôn lại · {news.length} thẻ mới
          </div>
        </div>
        <button type="button" className="btn" disabled={!due.length} onClick={() => setRun(due)}>
          {due.length ? "▶ Bắt đầu ôn" : "Hôm nay đã ôn xong 🎉"}
        </button>
      </div>
      <Levels all={all} />
      <h2>Bộ thẻ của bạn</h2>
      <table className="fc-decks">
        <thead><tr><th>Bài học</th><th>Cần ôn</th><th>Tổng</th><th /></tr></thead>
        <tbody>
          {decks.map((d) => (
            <tr key={d.deck}>
              <td><Link href={d.href}>{d.deck}</Link></td>
              <td>{d.due}</td>
              <td>{d.total}</td>
              <td>
                <button type="button" className="btn ghost small" onClick={() => {
                  if (!confirm(`Bỏ bộ thẻ "${d.deck}" khỏi ôn tập?`)) return;
                  const m = loadCards();
                  for (const k of Object.keys(m)) if (m[k].deck === d.deck) delete m[k];
                  saveCards(m); setAll(Object.values(m));
                }}>Bỏ</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

const LEVEL_NAMES = ["Chưa học", "Cấp 1", "Cấp 2", "Cấp 3", "Cấp 4", "Cấp 5"];
const LEVEL_HINT = ["", "ôn lại trong 1 ngày", "trong 3 ngày", "trong 10 ngày", "trong 1 tháng", "nhớ lâu"];

/** Biểu đồ cấp độ nhớ (giống Mochi): thẻ càng lên cấp cao càng lâu mới phải ôn lại. */
function Levels({ all }: { all: SrsCard[] }) {
  const n = [0, 0, 0, 0, 0, 0];
  for (const c of all) n[memoryLevel(c)]++;
  const max = Math.max(1, ...n);
  return (
    <div className="card fc-levels">
      <b>Mức độ ghi nhớ</b>
      <div className="fc-level-bars">
        {n.map((v, i) => (
          <div key={i} className={`fc-level l${i}`} title={`${LEVEL_NAMES[i]}${LEVEL_HINT[i] ? ` – ${LEVEL_HINT[i]}` : ""}: ${v} thẻ`}>
            <span className="fc-level-num">{v}</span>
            <span className="fc-level-bar" style={{ height: `${Math.round((v / max) * 100)}%` }} />
            <span className="fc-level-name">{LEVEL_NAMES[i]}</span>
          </div>
        ))}
      </div>
      <p className="small muted">Mỗi lần bấm <b>Nhớ</b> hoặc <b>Dễ</b>, thẻ lên một bậc và lâu hơn mới phải ôn lại; bấm <b>Quên</b> thì thẻ về cấp 1. Cấp 5 là đã nhớ lâu (trên 1 tháng).</p>
    </div>
  );
}
