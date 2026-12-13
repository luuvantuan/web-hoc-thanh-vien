"use client";
import { useState } from "react";
import type { Item } from "@/lib/practice";
import ItemView, { grade, type Value } from "./ItemView";
import { earn } from "@/lib/garden";
import { recordPractice } from "@/lib/mastery";
import { usePxText } from "./px-text";

// Bài tập thực hành cuối bài: làm từng câu, bấm "Kiểm tra" để xem đúng/sai và giải thích.
export default function Practice({ items, slug, lop, part = 0, parts = 1, start = 0 }: { items: Item[]; slug: string; lop?: number; part?: number; parts?: number; start?: number }) {
  const tx = usePxText();
  const [vals, setVals] = useState<Record<string, Value>>({});
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const auto = items.filter((i) => i.kind !== "tl");
  const done = auto.filter((i) => shown[i.id]);
  const total = done.reduce((s, i) => s + (grade(i, vals[i.id]) ?? 0), 0);

  // Vườn học tập: làm 1 câu = 1 💧, đúng thêm 2 🌾 (mỗi câu thưởng 1 lần/ngày).
  function reward(list: Item[]) {
    for (const i of list) {
      if (vals[i.id] === undefined) continue;
      const g = grade(i, vals[i.id]) ?? 0;
      earn(1, g >= 0.5 ? 2 : 0, { id: i.id, kind: "item", ok: g >= 0.5 });
    }
  }

  function checkAll() {
    reward(auto.filter((i) => !shown[i.id]));
    const next = { ...shown };
    for (const i of auto) next[i.id] = true;
    setShown(next);
    const score = auto.reduce((s, i) => s + (grade(i, vals[i.id]) ?? 0), 0);
    try {
      const k = "ket-qua:v1";
      const all = JSON.parse(localStorage.getItem(k) ?? "{}");
      const now = Date.now();
      if (parts > 1) {
        // Bài có nhiều cụm bài tập: lưu điểm từng cụm, điểm cả bài = trung bình các cụm đã làm.
        all[`${slug}#${part}`] = { score: Math.round((score / auto.length) * 100), at: now };
        const got = Array.from({ length: parts }, (_, k) => all[`${slug}#${k}`]?.score).filter((x) => typeof x === "number");
        all[slug] = { score: Math.round(got.reduce((a, b) => a + b, 0) / got.length), at: now };
      } else all[slug] = { score: Math.round((score / auto.length) * 100), at: now };
      localStorage.setItem(k, JSON.stringify(all));
      recordPractice(slug, all[slug].score);
    } catch {}
  }

  return (
    <section className="qz" id={part === 0 ? "bai-tap" : `bai-tap-${part + 1}`}>
      <h2>{parts === 1 ? tx.title1 : part === 0 ? tx.titleNow : tx.titleMore}</h2>
      {items.map((it, i) => (
        <div key={it.id}>
          <ItemView item={it} index={start + i} value={vals[it.id]} onChange={(v) => setVals({ ...vals, [it.id]: v })} revealed={!!shown[it.id]} grade={lop} />
          {it.kind !== "tl" && (
            <div className="qz-actions">
              {!shown[it.id] ? (
                <button type="button" className="btn small" disabled={vals[it.id] === undefined} onClick={() => { setShown({ ...shown, [it.id]: true }); reward([it]); }}>{tx.check}</button>
              ) : (
                <button type="button" className="btn ghost small" onClick={() => { setShown({ ...shown, [it.id]: false }); setVals({ ...vals, [it.id]: undefined }); }}>{tx.redo}</button>
              )}
            </div>
          )}
        </div>
      ))}
      {auto.length > 0 && (
        <div className="qz-total card">
          {done.length === auto.length ? (
            <>
              <b>{tx.result(Math.round(total * 10) / 10, auto.length, Math.round((total / auto.length) * 100) / 10)}</b>
              <button type="button" className="btn ghost small" onClick={() => { setShown({}); setVals({}); }}>{tx.redoAll}</button>
            </>
          ) : (
            <>
              <span>{tx.checked(done.length, auto.length)}</span>
              <button type="button" className="btn small" onClick={checkAll}>{tx.submitAll}</button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
