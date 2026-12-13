"use client";
import { useState } from "react";
import type { Item } from "@/lib/practice";
import { seededOrder } from "@/lib/seeded-order";
import { usePxText } from "./px-text";

// Tạm ẩn AI chấm (chưa có kinh phí). Bật lại: true + đặt ANTHROPIC_API_KEY trên Vercel.
export const AI_GRADING = false;

export type Value = number[] | (boolean | null)[] | string[] | string | undefined;


const norm = (s: string) =>
  s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").replace(/\s*([=+\-×:/<>])\s*/g, "$1").replace(/−/g, "-").replace(/\.$/, "").trim();

/** Điểm từ 0 đến 1 cho câu chấm tự động; null nếu chưa làm / không chấm tự động. */
export function grade(it: Item, v: Value): number | null {
  if (v === undefined) return null;
  switch (it.kind) {
    case "tn": {
      const sel = v as number[];
      if (!sel.length) return null;
      return sel.length === it.correct.length && sel.every((x) => it.correct.includes(x)) ? 1 : 0;
    }
    case "ds": {
      const a = v as (boolean | null)[];
      return a.filter((x, i) => x === it.truth[i]).length / it.truth.length;
    }
    case "dien": {
      const a = v as string[];
      return it.blanks.filter((acc, i) => acc.some((x) => norm(x) === norm(a[i] ?? ""))).length / it.blanks.length;
    }
    case "noi": {
      const a = v as number[];
      return it.left.filter((_, i) => a[i] >= 0 && it.right[a[i]] === it.right[i]).length / it.left.length;
    }
    case "xep": {
      const a = v as number[];
      return a.every((x, i) => x === i) ? 1 : 0;
    }
    default:
      return null;
  }
}


const H = ({ html, as: Tag = "span", className }: { html: string; as?: "span" | "div"; className?: string }) => (
  <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />
);

export default function ItemView({
  item, index, value, onChange, revealed, grade: lop,
}: {
  item: Item; index: number; value: Value; onChange: (v: Value) => void; revealed: boolean; grade?: number;
}) {
  const tx = usePxText();
  const score = revealed ? grade(item, value) : null;
  const ok = (good: boolean) => (revealed ? (good ? " ok" : " bad") : "");

  return (
    <div className={`qz-item${score === null ? "" : score === 1 ? " is-ok" : score === 0 ? " is-bad" : " is-part"}`}>
      <div className="qz-head">
        <span className="qz-num">{tx.q(index + 1)}</span>
        <span className="qz-kind">{item.kind === "tl" && AI_GRADING ? tx.kinds.tlAi : tx.kinds[item.kind]}</span>
        {score !== null && <span className="qz-score">{score === 1 ? tx.right : score === 0 ? tx.wrong : tx.pct(Math.round(score * 100))}</span>}
      </div>

      {item.kind === "tn" && (
        <>
          <H as="div" className="qz-q" html={item.q + (item.correct.length > 1 ? ` <em>${tx.multi}</em>` : "")} />
          <div className="qz-opts">
            {item.options.map((o, i) => {
              const sel = ((value as number[]) ?? []).includes(i);
              const multi = item.correct.length > 1;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={revealed}
                  className={`qz-opt${sel ? " sel" : ""}${revealed && item.correct.includes(i) ? " ok" : revealed && sel ? " bad" : ""}`}
                  onClick={() => {
                    const cur = (value as number[]) ?? [];
                    onChange(multi ? (sel ? cur.filter((x) => x !== i) : [...cur, i]) : [i]);
                  }}
                >
                  <b>{String.fromCharCode(65 + i)}</b> <H html={o} />
                </button>
              );
            })}
          </div>
        </>
      )}

      {item.kind === "ds" && (
        <>
          <H as="div" className="qz-q" html={item.q} />
          <table className="qz-ds">
            <tbody>
              {item.statements.map((s, i) => {
                const a = (value as (boolean | null)[]) ?? [];
                return (
                  <tr key={i} className={ok(a[i] === item.truth[i])}>
                    <td><H html={s} /></td>
                    {[true, false].map((b) => (
                      <td key={String(b)} className="qz-ds-btn">
                        <button
                          type="button"
                          disabled={revealed}
                          className={`qz-pill${a[i] === b ? " sel" : ""}${revealed && item.truth[i] === b ? " ok" : ""}`}
                          onClick={() => {
                            const next = item.statements.map((_, k) => a[k] ?? null);
                            next[i] = b;
                            onChange(next);
                          }}
                        >
                          {b ? tx.t : tx.f}
                        </button>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}

      {item.kind === "dien" && (
        <div className="qz-q qz-fill">
          {item.parts.map((p, i) => (
            <span key={i}>
              <H html={p} />
              {i < item.blanks.length && (
                <>
                  <input
                    aria-label={tx.blank(i + 1)}
                    disabled={revealed}
                    className={`qz-blank${ok(item.blanks[i].some((x) => norm(x) === norm(((value as string[]) ?? [])[i] ?? "")))}`}
                    value={((value as string[]) ?? [])[i] ?? ""}
                    size={Math.max(4, item.blanks[i][0].length + 1)}
                    onChange={(e) => {
                      const next = item.blanks.map((_, k) => ((value as string[]) ?? [])[k] ?? "");
                      next[i] = e.target.value;
                      onChange(next);
                    }}
                  />
                  {revealed && !item.blanks[i].some((x) => norm(x) === norm(((value as string[]) ?? [])[i] ?? "")) && (
                    <span className="qz-fix">{item.blanks[i][0]}</span>
                  )}
                </>
              )}
            </span>
          ))}
        </div>
      )}

      {item.kind === "noi" && <Match item={item} value={value as number[] | undefined} onChange={onChange} revealed={revealed} />}
      {item.kind === "xep" && <Order item={item} value={value as number[] | undefined} onChange={onChange} revealed={revealed} />}
      {item.kind === "tl" && <Essay item={item} lop={lop} />}

      {revealed && item.explain && item.kind !== "tl" && <H as="div" className="qz-explain" html={"💡 " + item.explain} />}
    </div>
  );
}

function Match({ item, value, onChange, revealed }: { item: Extract<Item, { kind: "noi" }>; value?: number[]; onChange: (v: Value) => void; revealed: boolean }) {
  // Vế phải có thể trùng nhau (vd. hai ý cùng "Tỉ lệ thuận"): chỉ hiện mỗi giá trị một lần, chấm theo nội dung.
  const order = seededOrder(item.right.length, item.id).filter((r, k, arr) => arr.findIndex((x) => item.right[x] === item.right[r]) === k);
  const good = (i: number) => a[i] !== undefined && a[i] >= 0 && item.right[a[i]] === item.right[i];
  const a = value ?? [];
  const tx = usePxText();
  return (
    <>
      <div className="qz-q" dangerouslySetInnerHTML={{ __html: item.q }} />
      <div className="qz-match">
        {item.left.map((l, i) => (
          <div key={i} className={`qz-match-row${revealed ? (good(i) ? " ok" : " bad") : ""}`}>
            <span dangerouslySetInnerHTML={{ __html: l }} />
            <span className="qz-arrow">→</span>
            <select
              disabled={revealed}
              value={a[i] ?? -1}
              onChange={(e) => {
                const next = item.left.map((_, k) => a[k] ?? -1);
                next[i] = Number(e.target.value);
                onChange(next);
              }}
            >
              <option value={-1}>{tx.choose}</option>
              {order.map((r) => (
                <option key={r} value={r}>{item.right[r].replace(/<[^>]+>/g, "")}</option>
              ))}
            </select>
            {revealed && !good(i) && <span className="qz-fix" dangerouslySetInnerHTML={{ __html: item.right[i] }} />}
          </div>
        ))}
      </div>
    </>
  );
}

function Order({ item, value, onChange, revealed }: { item: Extract<Item, { kind: "xep" }>; value?: number[]; onChange: (v: Value) => void; revealed: boolean }) {
  const tx = usePxText();
  const cur = value ?? seededOrder(item.steps.length, item.id);
  const move = (i: number, d: number) => {
    const next = [...cur];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <>
      <div className="qz-q" dangerouslySetInnerHTML={{ __html: item.q + ` <em>${tx.sortHint}</em>` }} />
      <ol className="qz-order">
        {cur.map((s, i) => (
          <li key={s} className={revealed ? (s === i ? "ok" : "bad") : ""}>
            <span dangerouslySetInnerHTML={{ __html: item.steps[s] }} />
            {!revealed && (
              <span className="qz-move">
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={tx.up}>▲</button>
                <button type="button" disabled={i === cur.length - 1} onClick={() => move(i, 1)} aria-label={tx.down}>▼</button>
              </span>
            )}
          </li>
        ))}
      </ol>
      {revealed && cur.some((s, i) => s !== i) && (
        <div className="qz-explain">{tx.order} {item.steps.map((s, i) => <span key={i}>{i + 1}. <span dangerouslySetInnerHTML={{ __html: s }} /> </span>)}</div>
      )}
    </>
  );
}

type AiResult = { score: number; nhan_xet: string; dung: string[]; can_sua: string[] };

function Essay({ item, lop }: { item: Extract<Item, { kind: "tl" }>; lop?: number }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<AiResult | null>(null);
  const [err, setErr] = useState("");
  const [showKey, setShowKey] = useState(false);
  const tx = usePxText();

  async function submit() {
    setBusy(true); setErr(""); setRes(null);
    try {
      const r = await fetch("/api/cham", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: item.q.replace(/<[^>]+>/g, ""), key: item.key, answer: text, lop }),
      });
      const j = await r.json();
      if (!r.ok) { setErr(j.error ?? tx.errGrade); setShowKey(true); }
      else setRes(j);
    } catch {
      setErr(tx.errNet); setShowKey(true);
    } finally { setBusy(false); }
  }

  return (
    <>
      <div className="qz-q" dangerouslySetInnerHTML={{ __html: item.q }} />
      <textarea className="qz-essay" rows={5} maxLength={3000} placeholder={tx.essay} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row" style={{ gap: 8 }}>
        {AI_GRADING && (
          <button type="button" className="btn" disabled={busy || text.trim().length < 5} onClick={submit}>
            {busy ? tx.aiBusy : tx.aiAsk}
          </button>
        )}
        <button type="button" className={AI_GRADING ? "btn ghost" : "btn"} onClick={() => setShowKey((s) => !s)}>{showKey ? tx.hideKey : tx.showKey}</button>
      </div>
      {err && <p className="qz-err">{err}</p>}
      {res && (
        <div className="qz-ai">
          <div className="qz-ai-score">{res.score}<small>/10</small></div>
          <p>{res.nhan_xet}</p>
          {res.dung.length > 0 && <><b>{tx.good}</b><ul>{res.dung.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
          {res.can_sua.length > 0 && <><b>{tx.fix}</b><ul>{res.can_sua.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
          <p className="muted small">{tx.aiNote}</p>
        </div>
      )}
      {showKey && <div className="qz-explain"><b>{tx.key}</b>{!AI_GRADING && tx.selfCompare}:<br />{item.key.split("\n").map((l, i) => <span key={i}>{l}<br /></span>)}</div>}
    </>
  );
}
