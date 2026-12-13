"use client";
// 5 câu mỗi ngày, rút từ các bài bạn đã làm bài tập (ưu tiên bài còn yếu). Không bắt buộc, bỏ ngày nào cũng không mất gì.
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Item } from "@/lib/practice";
import ItemView, { grade, type Value } from "@/components/practice/ItemView";
import { addBonus, earn, today } from "@/lib/garden";
import { recordReview } from "@/lib/mastery";

type Q = Item & { from: string; slug: string };
type Log = { days: Record<string, { ok: number; n: number }>; streak: { n: number; last: string; best: number } };
const KEY = "thach-dau:v1";
const empty: Log = { days: {}, streak: { n: 0, last: "", best: 0 } };
const yesterday = () => new Date(Date.now() - 864e5).toLocaleDateString("sv");

function readLog(): Log { try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return empty; } }

export default function ThachDau() {
  const [state, setState] = useState<"load" | "none" | "play" | "done">("load");
  const [qs, setQs] = useState<Q[]>([]);
  const [vals, setVals] = useState<Record<string, Value>>({});
  const [log, setLog] = useState<Log>(empty);
  const [gain, setGain] = useState("");

  useEffect(() => {
    const l = readLog(); setLog(l);
    let scores: Record<string, { score: number }> = {};
    try { scores = JSON.parse(localStorage.getItem("ket-qua:v1") ?? "{}"); } catch {}
    const lessons = Object.entries(scores).filter(([k]) => !k.includes("#")).map(([slug, v]) => ({ slug, score: v?.score ?? 50 }));
    if (!lessons.length) { setState("none"); return; }
    fetch("/api/thach-dau", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ day: today(), lessons }) })
      .then((r) => r.json())
      .then((d) => { setQs(d.items ?? []); setState(!d.items?.length ? "none" : l.days[today()] ? "done" : "play"); })
      .catch(() => setState("none"));
  }, []);

  const done = qs.filter((q) => vals[q.id] !== undefined).length;
  const ok = qs.reduce((s, q) => s + ((grade(q, vals[q.id]) ?? 0) >= 0.5 ? 1 : 0), 0);
  const cur = log.streak.last === today() || log.streak.last === yesterday() ? log.streak.n : 0;

  function submit() {
    for (const q of qs) if (vals[q.id] !== undefined) {
      const g = grade(q, vals[q.id]) ?? 0;
      earn(1, g >= 0.5 ? 2 : 0, { id: q.id, kind: "item", ok: g >= 0.5 });
    }
    const l = readLog();
    if (!l.days[today()]) {
      for (const q of qs) if (vals[q.id] !== undefined) recordReview(q.slug, (grade(q, vals[q.id]) ?? 0) >= 0.5);
      const n = l.streak.last === yesterday() ? l.streak.n + 1 : 1;
      l.streak = { n, last: today(), best: Math.max(l.streak.best ?? 0, n) };
      l.days[today()] = { ok, n: qs.length };
      const keys = Object.keys(l.days).sort();
      for (const k of keys.slice(0, Math.max(0, keys.length - 60))) delete l.days[k];
      const gem = (ok >= qs.length - 1 ? 1 : 0) + (n % 7 === 0 ? 2 : 0);
      addBonus(1, gem);
      setGain(`+1 🍊${gem ? ` · +${gem} 💎` : ""}${n % 7 === 0 ? ` (tròn ${n} ngày liền!)` : ""}`);
      localStorage.setItem(KEY, JSON.stringify(l));
      setLog(l);
    }
    setState("done");
    window.scrollTo(0, 0);
  }

  if (state === "load") return <p className="muted">Đang chọn câu hỏi cho hôm nay…</p>;
  if (state === "none")
    return (
      <div className="card">
        <p style={{ marginTop: 0 }}>Thách đấu lấy câu hỏi từ <b>những bài bạn đã làm bài tập</b>, để ôn lại cho nhớ lâu. Bạn chưa làm bài tập nào trên máy này.</p>
        <p>Hãy vào một bài học, làm phần “✍️ Bài tập thực hành” rồi quay lại nhé.</p>
        <Link href="/bai-tap" className="btn">✍️ Tới trang bài tập</Link>
      </div>
    );

  const rec = log.days[today()];
  return (
    <>
      <p className="muted">5 câu mỗi ngày từ các bài bạn đã học, ưu tiên bài còn yếu. Làm xong: +1 🍊; đúng từ 4/5 câu: thêm 1 💎; mỗi 7 ngày liền: thêm 2 💎. Bỏ ngày nào cũng không mất gì cả.</p>
      <div className="ex-bar done">
        <b>🔥 {cur} ngày liền</b>
        <span>Kỉ lục: {log.streak.best ?? 0} ngày</span>
        {state === "play" && <span>Đã làm {done}/{qs.length}</span>}
      </div>
      {state === "done" && (
        <div className="card ex-result">
          <div className="ex-mark">{rec?.ok ?? ok}<small>/{rec?.n ?? qs.length}</small></div>
          <p>{gain ? `Xong thách đấu hôm nay! ${gain}` : "Bạn đã xong thách đấu hôm nay."} Hẹn bạn ngày mai với 5 câu mới.</p>
          <p className="small muted">Câu sai thì bấm tên bài bên dưới để ôn lại.</p>
        </div>
      )}
      {qs.map((q, i) => (
        <div key={q.id}>
          <ItemView item={q} index={i} value={vals[q.id]} onChange={(v) => setVals({ ...vals, [q.id]: v })} revealed={state === "done"} />
          <div className="muted small ex-from"><Link href={`/posts/${q.slug}`}>{q.from}</Link></div>
        </div>
      ))}
      {state === "play" && (
        <button type="button" className="btn" onClick={() => { if (done === qs.length || confirm(`Còn ${qs.length - done} câu chưa làm. Nộp luôn?`)) submit(); }}>Nộp bài</button>
      )}
    </>
  );
}
