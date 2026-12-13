"use client";
// Danh sách kéo thả dùng chung (bố cục khoá học, hàng icon "Theo dõi").
import { useState, type ReactNode } from "react";

/** Danh sách kéo thả được. Chuột: giữ ⋮⋮ rồi kéo. Điện thoại: bấm ↑ ↓. */
export default function DragList<T>({ items, keyOf, onMove, children }: { items: T[]; keyOf: (t: T) => string; onMove: (from: number, to: number) => void; children: (t: T, i: number) => ReactNode }) {
  const [armed, setArmed] = useState<number | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const end = () => { setArmed(null); setDrag(null); setOver(null); };
  return (
    <ol className="dnd-list">
      {items.map((t, i) => (
        <li
          key={keyOf(t)}
          className={`dnd-row${drag === i ? " dnd-drag" : ""}${over === i && drag !== null && drag !== i ? " dnd-over" : ""}`}
          draggable={armed === i}
          onDragStart={(e) => { e.stopPropagation(); setDrag(i); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i)); }}
          onDragOver={(e) => { if (drag === null) return; e.preventDefault(); e.stopPropagation(); setOver(i); }}
          onDrop={(e) => { if (drag === null) return; e.preventDefault(); e.stopPropagation(); if (drag !== i) onMove(drag, i); end(); }}
          onDragEnd={(e) => { e.stopPropagation(); end(); }}
        >
          <span className="dnd-handle" title="Giữ và kéo để đổi chỗ" onMouseDown={() => setArmed(i)} onMouseUp={() => setArmed(null)}>⋮⋮</span>
          <span className="dnd-arrows">
            <button type="button" disabled={i === 0} onClick={() => onMove(i, i - 1)} aria-label="Lên">↑</button>
            <button type="button" disabled={i === items.length - 1} onClick={() => onMove(i, i + 1)} aria-label="Xuống">↓</button>
          </span>
          <div className="dnd-body">{children(t, i)}</div>
        </li>
      ))}
    </ol>
  );
}
