"use client";
// Nút "📖 apple" dưới thẻ nhớ có từ tiếng Anh → mở khung tra từ điển Anh – Anh.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { englishWords } from "@/lib/en-dict";
import EnEntry from "./EnEntry";

export function EnModal({ word, onClose }: { word: string; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return createPortal(
    <div className="hz-modal" role="dialog" aria-modal="true" aria-label={`Tra từ ${word}`} onClick={onClose}>
      <div className="hz-sheet card" onClick={(e) => e.stopPropagation()}>
        <div className="hz-head">
          <b>📖 Từ điển Anh – Anh</b>
          <button type="button" className="btn ghost small" onClick={onClose} aria-label="Đóng">✕</button>
        </div>
        <EnEntry word={word} />
        <p className="small muted"><a href={`/tu-dien-anh?tu=${encodeURIComponent(word)}`}>Mở trang từ điển đầy đủ</a></p>
      </div>
    </div>,
    document.body,
  );
}

export default function EnChips({ html }: { html: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const words = englishWords(html);
  if (!words.length) return null;
  return (
    <div className="hz-chips">
      <span className="muted small">📖 Tra từ:</span>
      {words.map((w) => (
        <button key={w} type="button" className="hz-chip en-chip" lang="en" onClick={(e) => { e.stopPropagation(); setOpen(w); }}>{w}</button>
      ))}
      {open && <EnModal word={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
