"use client";
// Cho admin, ngay trong danh sách: ô "＋" ở cuối để thêm mảng / khoá / bài, và mũi tên để đổi thứ tự.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { quickArea, quickCourse, quickLesson, quickMove, type SortKind } from "@/app/admin/nhanh-actions";

export type AddTarget = { kind: "area" } | { kind: "course"; area: string; lang?: string } | { kind: "lesson"; lesson: string };
const LABEL = { area: "Thêm mảng", course: "Thêm khoá", lesson: "Thêm bài" };

export function AddTile({ target }: { target: AddTarget }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    setMsg("");
    try {
      const to = target.kind === "area" ? await quickArea(name)
        : target.kind === "course" ? await quickCourse(name, target.area, target.lang)
        : await quickLesson({ lesson: target.lesson }, name);
      setOpen(false);
      setName("");
      router.push(to);
      router.refresh();
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`add-tile add-${target.kind}`} data-site-editor="">
      {open ? (
        <form onSubmit={add} onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={`Tên ${target.kind === "area" ? "mảng" : target.kind === "course" ? "khoá" : "bài"} mới`} maxLength={80} />
          <div className="row" style={{ gap: 8 }}>
            <button className="btn small" disabled={busy || !name.trim()}>{busy ? "Đang tạo…" : "Tạo"}</button>
            <button type="button" className="btn ghost small" onClick={() => setOpen(false)}>Huỷ</button>
          </div>
          {target.kind !== "area" && <small className="muted">Tạo ở dạng nháp, viết xong bấm Đăng.</small>}
          {msg && <small>{msg}</small>}
        </form>
      ) : (
        <button type="button" className="add-open" onClick={() => setOpen(true)} title={LABEL[target.kind]}>
          <span>＋</span> {LABEL[target.kind]}
        </button>
      )}
    </div>
  );
}

/**
 * Kiểu Elementor: nắm ⠿ để kéo thả, hoặc bấm mũi tên. Các mục cùng danh sách mang data-sort.
 * Dùng pointer events nên kéo được cả trên điện thoại.
 */
export function MoveButtons({ kind, upDown = false }: { kind: SortKind; upDown?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const itemOf = (el: Element) => el.closest<HTMLElement>("[data-sort]");

  async function move(item: HTMLElement, other: HTMLElement | null | undefined) {
    if (!other?.dataset.sort || other === item) return;
    setBusy(true);
    try {
      await quickMove(kind, item.dataset.sort!, other.dataset.sort);
      router.refresh();
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const step = (button: HTMLElement, dir: -1 | 1) => {
    const item = itemOf(button);
    if (!item) return;
    // Bỏ qua tiêu đề chương nằm xen giữa các bài.
    let other = (dir < 0 ? item.previousElementSibling : item.nextElementSibling) as HTMLElement | null;
    while (other && !other.dataset.sort) other = (dir < 0 ? other.previousElementSibling : other.nextElementSibling) as HTMLElement | null;
    move(item, other);
  };

  function drag(e: React.PointerEvent<HTMLButtonElement>) {
    const item = itemOf(e.currentTarget);
    if (!item || busy || e.button !== 0) return;
    e.preventDefault();
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    item.classList.add("dragging");
    let target: HTMLElement | null = null;
    const over = (ev: PointerEvent) => {
      // Gần mép màn hình thì cuộn để kéo được tới mục ở xa.
      if (ev.clientY < 90) window.scrollBy(0, -16);
      else if (ev.clientY > window.innerHeight - 60) window.scrollBy(0, 16);
      const hit = document.elementFromPoint(ev.clientX, ev.clientY);
      const next = hit && itemOf(hit);
      target?.classList.remove("drop-here");
      target = next && next !== item && next.parentElement === item.parentElement ? next : null;
      target?.classList.add("drop-here");
    };
    const end = (ev: PointerEvent) => {
      handle.removeEventListener("pointermove", over);
      handle.removeEventListener("pointerup", end);
      handle.removeEventListener("pointercancel", end);
      item.classList.remove("dragging");
      target?.classList.remove("drop-here");
      if (ev.type === "pointerup" && target) move(item, target);
    };
    handle.addEventListener("pointermove", over);
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  }

  return (
    <span className="move-btns" data-site-editor="">
      <button type="button" className="drag-handle" disabled={busy} title="Kéo để đổi thứ tự" aria-label="Kéo để đổi thứ tự" onPointerDown={drag}>⠿</button>
      <button type="button" disabled={busy} title="Đưa lên trước" onClick={(e) => step(e.currentTarget, -1)}>{upDown ? "↑" : "←"}</button>
      <button type="button" disabled={busy} title="Đưa ra sau" onClick={(e) => step(e.currentTarget, 1)}>{upDown ? "↓" : "→"}</button>
    </span>
  );
}
