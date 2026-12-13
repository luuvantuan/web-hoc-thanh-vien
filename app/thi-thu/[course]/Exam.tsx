"use client";
import { useEffect, useMemo, useState } from "react";
import type { Item } from "@/lib/practice";
import ItemView, { grade, type Value } from "@/components/practice/ItemView";

type BankItem = Item & { from: string };

const LEVELS = [
  { key: "15p", name: "Kiểm tra 15 phút", n: 10, min: 15, note: "Nhanh, ôn một phần" },
  { key: "45p", name: "Kiểm tra 1 tiết", n: 20, min: 45, note: "Giữa kì" },
  { key: "90p", name: "Thi cuối kì", n: 40, min: 90, note: "Toàn bộ khoá" },
];
// Khoá nghề, ngoại ngữ, dưỡng sinh: ôn tập tổng hợp, không dùng từ ngữ thi cử, không bấm giờ gắt.
const LEVELS_ON = [
  { key: "15p", name: "Ôn nhanh", n: 10, min: 15, note: "Ôn lại một phần" },
  { key: "45p", name: "Ôn vừa", n: 20, min: 45, note: "Nhiều bài hơn" },
  { key: "90p", name: "Ôn tổng hợp", n: 40, min: 90, note: "Toàn bộ khoá" },
];

function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

type Level = { key: string; name: string; n: number; min: number; note: string };

export default function Exam({ bank, examKey, lop, preset, school = true }: { bank: BankItem[]; examKey: string; lop?: number; preset?: Level; school?: boolean }) {
  const levels: Level[] = preset ? [preset] : school ? LEVELS : LEVELS_ON;
  const [level, setLevel] = useState<Level | null>(null);
  const [items, setItems] = useState<BankItem[]>([]);
  const [vals, setVals] = useState<Record<string, Value>>({});
  const [end, setEnd] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [submitted, setSubmitted] = useState(false);
  const [best, setBest] = useState<Record<string, number>>({});

  useEffect(() => {
    try { setBest(JSON.parse(localStorage.getItem(`thi-thu:${examKey}`) ?? "{}")); } catch {}
  }, [examKey, submitted]);

  useEffect(() => {
    if (!level || submitted) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [level, submitted]);

  const left = Math.max(0, end - now);
  useEffect(() => { if (level && !submitted && left === 0) submit(); });

  const score = useMemo(() => items.reduce((s, it) => s + (grade(it, vals[it.id]) ?? 0), 0), [items, vals]);
  const answered = items.filter((it) => vals[it.id] !== undefined).length;

  function start(l: Level) {
    setItems(preset ? bank.slice(0, l.n) : shuffle(bank).slice(0, l.n));
    setVals({}); setSubmitted(false); setLevel(l);
    setEnd(Date.now() + Math.min(l.min, Math.ceil((Math.min(l.n, bank.length) / l.n) * l.min)) * 60_000);
    setNow(Date.now());
    window.scrollTo(0, 0);
  }

  function submit() {
    if (!level) return;
    setSubmitted(true);
    const mark = Math.round((score / items.length) * 100) / 10;
    const k = `thi-thu:${examKey}`;
    const b = { ...best, [level.key]: Math.max(best[level.key] ?? 0, mark) };
    localStorage.setItem(k, JSON.stringify(b));
    window.scrollTo(0, 0);
  }

  if (!level)
    return (
      <>
        <p className="muted">{preset ? <>Đề gồm <b>{bank.length}</b> câu, thời gian <b>{preset.min} phút</b>. Hết giờ, bài tự nộp; sau khi nộp sẽ hiện lời giải từng câu.</> : <>Ngân hàng có <b>{bank.length}</b> câu từ các bài trong khoá. {school ? "Mỗi lần thi, câu hỏi được rút ngẫu nhiên. Hết giờ, bài tự nộp." : "Mỗi lượt ôn, câu hỏi được rút ngẫu nhiên; làm xong sẽ thấy giải thích từng câu."}</>}</p>
        <div className="ex-levels">
          {levels.map((l) => (
            <button key={l.key} type="button" className="card ex-level" onClick={() => start(l)}>
              <b>{l.name}</b>
              <span>{Math.min(l.n, bank.length)} câu · {l.min} phút</span>
              <span className="muted small">{l.note}</span>
              {best[l.key] !== undefined && <span className="ex-best">{school ? `Cao nhất: ${best[l.key]}/10` : `Tốt nhất: đúng ${best[l.key] * 10}%`}</span>}
            </button>
          ))}
        </div>
      </>
    );

  const mark = Math.round((score / items.length) * 100) / 10;
  return (
    <>
      <div className={`ex-bar${submitted ? " done" : ""}`}>
        <b>{level.name}</b>
        {submitted ? (
          <span>{school ? <>Điểm: <b>{mark}/10</b> · </> : null}đúng {Math.round(score * 10) / 10}/{items.length} câu</span>
        ) : (
          <>
            <span>Đã làm {answered}/{items.length}</span>
            <span className={`ex-time${left < 60_000 ? " warn" : ""}`}>⏱ {Math.floor(left / 60000)}:{String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}</span>
            <button type="button" className="btn small" onClick={() => { if (answered === items.length || confirm(`Còn ${items.length - answered} câu chưa làm. ${school ? "Nộp bài" : "Xem kết quả luôn"}?`)) submit(); }}>{school ? "Nộp bài" : "Xem kết quả"}</button>
          </>
        )}
      </div>

      {submitted && (
        <div className="card ex-result">
          <div className="ex-mark">{school ? <>{mark}<small>/10</small></> : <>{Math.round(mark * 10)}<small>%</small></>}</div>
          <p>{mark >= 8 ? "Rất tốt! Bạn nắm chắc kiến thức." : mark >= 6.5 ? "Khá! Xem lại các câu sai bên dưới." : mark >= 5 ? "Đạt. Hãy ôn lại các bài có câu sai." : "Cần ôn thêm. Xem giải thích từng câu rồi làm lại nhé."}</p>
          {(() => {
            const wrong = [...new Set(items.filter((it) => (grade(it, vals[it.id]) ?? 0) < 1).map((it) => it.from))];
            return wrong.length ? <p className="small">Nên ôn lại: {wrong.join(" · ")}</p> : null;
          })()}
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="btn" onClick={() => start(level)}>{school ? "Thi lại đề mới" : "Làm lượt mới"}</button>
            <button type="button" className="btn ghost" onClick={() => setLevel(null)}>Chọn mức khác</button>
          </div>
        </div>
      )}

      {items.map((it, i) => (
        <div key={it.id}>
          <ItemView item={it} index={i} value={vals[it.id]} onChange={(v) => setVals({ ...vals, [it.id]: v })} revealed={submitted} grade={lop} />
          {submitted && <div className="muted small ex-from">Bài: {it.from}</div>}
        </div>
      ))}
      {!submitted && <button type="button" className="btn" onClick={submit}>{school ? "Nộp bài" : "Xem kết quả"}</button>}
    </>
  );
}
