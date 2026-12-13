"use client";
// Trong bài có chữ Hán: mỗi chữ thành chữ bấm được → mở khung xem thứ tự nét / tập viết.
// Khối ```viet-chu trong bài (đã đổi thành <div class="hz-block" data-chars>) được gắn ô viết chữ ngay tại chỗ.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import StrokeBox, { HAN, hanChars } from "./StrokeBox";

const HAN_RUN = /\p{Script=Han}+/gu;

/** Khung nổi hiển thị cách viết một chữ hoặc một từ. */
export function HanziModal({ text, onClose }: { text: string; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return createPortal(
    <div className="hz-modal" role="dialog" aria-modal="true" aria-label={`Cách viết ${text}`} onClick={onClose}>
      <div className="hz-sheet card" onClick={(e) => e.stopPropagation()}>
        <div className="hz-head">
          <b>✍ Cách viết: {text}</b>
          <button type="button" className="btn ghost small" onClick={onClose} aria-label="Đóng">✕</button>
        </div>
        <StrokeBox text={text} size={hanChars(text).length > 2 ? 120 : 170} />
        <p className="muted small">Nét màu cam là bộ thủ. Viết theo quy tắc: ngang trước sổ sau, trên trước dưới, trái trước phải, ngoài trước trong, giữa trước hai bên.</p>
      </div>
    </div>,
    document.body,
  );
}

/** Nút nhỏ "✍ 你 好" để mở khung viết chữ, dùng cho thẻ nhớ. */
export function HanziChips({ html }: { html: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const text = html.replace(/<[^>]*>/g, "");
  const words = [...new Set(text.match(HAN_RUN) ?? [])].slice(0, 6);
  if (!words.length) return null;
  return (
    <div className="hz-chips">
      <span className="muted small">✍ Cách viết:</span>
      {words.map((w) => (
        <button key={w} type="button" className="hz-chip" onClick={(e) => { e.stopPropagation(); setOpen(w); }}>{w}</button>
      ))}
      {open && <HanziModal text={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** Gắn vào trang bài học có chữ Hán. */
export default function HanziTap({ root = ".prose" }: { root?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const [blocks, setBlocks] = useState<{ el: Element; chars: string }[]>([]);

  useEffect(() => {
    const roots = [...document.querySelectorAll(root)];
    setBlocks(roots.flatMap((r) => [...r.querySelectorAll(".hz-block")].map((el) => ({ el, chars: el.getAttribute("data-chars") ?? "" }))));
    for (const r of roots) {
      const walker = document.createTreeWalker(r, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => {
          const p = n.parentElement;
          if (!p || p.closest(".hz-block, .hz-tap, a, button, code, pre, input, textarea")) return NodeFilter.FILTER_REJECT;
          return HAN.test(n.nodeValue ?? "") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        },
      });
      const nodes: Text[] = [];
      while (walker.nextNode()) nodes.push(walker.currentNode as Text);
      for (const t of nodes) {
        const s = t.nodeValue ?? "";
        const frag = document.createDocumentFragment();
        let last = 0;
        for (const m of s.matchAll(HAN_RUN)) {
          if (m.index! > last) frag.append(s.slice(last, m.index));
          const span = document.createElement("span");
          span.className = "hz-tap";
          span.textContent = m[0];
          span.tabIndex = 0;
          span.title = "Bấm để xem cách viết";
          frag.append(span);
          last = m.index! + m[0].length;
        }
        if (last < s.length) frag.append(s.slice(last));
        t.replaceWith(frag);
      }
    }
    const onClick = (e: Event) => {
      const t = (e.target as HTMLElement).closest?.(".hz-tap");
      if (!t) return;
      if (e instanceof KeyboardEvent && e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      setOpen(t.textContent ?? "");
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onClick);
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onClick); };
  }, [root]);

  return (
    <>
      {blocks.map((b, i) => createPortal(<StrokeBox text={b.chars} />, b.el, `hz${i}`))}
      {open && <HanziModal text={open} onClose={() => setOpen(null)} />}
    </>
  );
}
