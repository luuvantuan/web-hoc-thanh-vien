"use client";
// Khung giải thích thuật ngữ: rê chuột (máy tính) hoặc chạm (điện thoại) vào chữ có gạch chấm (.tn) trong bài.
// Nội dung thuật ngữ do trang bài học gửi xuống (chỉ các thuật ngữ có trong bài) — xem lib/thuat-ngu.ts.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { TermOut } from "@/lib/thuat-ngu";

type Pos = { left: number; top?: number; bottom?: number };

export default function ThuatNgu({ terms }: { terms: TermOut[] }) {
  const [open, setOpen] = useState<{ t: TermOut; pos: Pos } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pop = useRef<HTMLDivElement | null>(null);
  const anchor = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const byId = new Map(terms.map((t) => [String(t.id), t]));
    const clear = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };
    const show = (el: HTMLElement) => {
      const t = byId.get(el.dataset.tn ?? "");
      if (!t) return;
      const r = el.getBoundingClientRect();
      const w = Math.min(340, window.innerWidth - 16);
      const left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
      const below = r.bottom < window.innerHeight * 0.55;
      anchor.current = el;
      setOpen({ t, pos: below ? { left, top: r.bottom + 6 } : { left, bottom: window.innerHeight - r.top + 6 } });
    };
    const close = () => { clear(); anchor.current = null; setOpen(null); };
    const tnOf = (e: Event) => (e.target as HTMLElement | null)?.closest?.(".tn") as HTMLElement | null;
    const inPop = (e: Event) => !!pop.current && pop.current.contains(e.target as Node);

    const over = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = tnOf(e);
      if (el) { clear(); if (anchor.current !== el) timer.current = setTimeout(() => show(el), 120); }
      else if (!inPop(e) && anchor.current) { clear(); timer.current = setTimeout(close, 250); }
      else if (inPop(e)) clear();
    };
    const click = (e: MouseEvent) => {
      const el = tnOf(e);
      if (el) { e.preventDefault(); clear(); if (anchor.current === el) close(); else show(el); return; }
      if (!inPop(e) && anchor.current) close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if ((e.key === "Enter" || e.key === " ") && tnOf(e)) { e.preventDefault(); show(tnOf(e)!); }
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("click", click);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", close, { passive: true });
    window.addEventListener("resize", close);
    return () => {
      clear();
      document.removeEventListener("pointerover", over);
      document.removeEventListener("click", click);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
    };
  }, [terms]);

  if (!open) return null;
  const { t, pos } = open;
  return createPortal(
    <div ref={pop} className="card tn-pop" role="dialog" aria-label={`Thuật ngữ: ${t.t}`} style={pos}>
      <div className="tn-head">📘 {t.t.charAt(0).toUpperCase() + t.t.slice(1)}</div>
      <p className="tn-d">{t.d}</p>
      {t.y && <p className="tn-y"><b>Hiểu nôm na:</b> {t.y}</p>}
      {t.n && t.n.length > 0 && (
        <div className="tn-n">
          <b>Cần nhớ:</b>
          <ul>{t.n.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </div>
      )}
    </div>,
    document.body,
  );
}
