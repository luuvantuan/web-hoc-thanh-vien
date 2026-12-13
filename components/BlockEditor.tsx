"use client";

// Admin sửa bài ngay trên trang học / trang blog: mỗi khối (đoạn, tiêu đề, ảnh, video, bảng, bài tập) có nút ✎ ở góc phải trên,
// nút ＋ để chèn khối mới ngay dưới. Trang đánh dấu khối bằng <!--b:N--> (lib/blocks.ts); ở đây gói các phần tử sau mỗi dấu vào một khung.
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { createImageUpload } from "@/app/admin/actions";

type Kind = "post" | "blog";
type Editing = { mode: "edit"; index: number } | { mode: "insert"; after: number; text: string };

const MARK = /^b:(\d+)$/;
const TEMPLATES: { key: string; label: string; text: string }[] = [
  { key: "text", label: "¶ Đoạn chữ", text: "" },
  { key: "heading", label: "H Tiêu đề mục", text: "## " },
  { key: "image", label: "🖼 Ảnh", text: "" },
  { key: "video", label: "▶ Video", text: "" },
  { key: "quiz", label: "✍️ Bài tập", text: "```bai-tap\nTN: Câu hỏi?\n- Phương án sai\n* Phương án đúng\n- Phương án sai\n> Giải thích\n```" },
  { key: "cards", label: "🃏 Thẻ nhớ", text: "```the-nho\nMặt trước :: Mặt sau\n```" },
  { key: "cols", label: "▥ Hai cột", text: '<div class="cols">\n<div>\n\nNội dung cột trái\n\n</div>\n<div>\n\nNội dung cột phải\n\n</div>\n</div>' },
  { key: "button", label: "🔘 Nút bấm", text: '<p class="md-btn"><a href="https://">Chữ trên nút</a></p>' },
  { key: "note", label: "💡 Khung ghi chú", text: '<div class="note">\n\n**Ghi nhớ:** nội dung cần nhấn mạnh.\n\n</div>' },
  { key: "faq", label: "❓ Hỏi đáp", text: '<details class="faq">\n<summary>Câu hỏi?</summary>\n\nCâu trả lời.\n\n</details>' },
];

/** Gói phần tử sau mỗi <!--b:N--> vào div.lb và trả về khung theo số khối. */
function wrapAll(): Map<number, HTMLElement> {
  const found = new Map<number, HTMLElement>();
  const walker = document.createTreeWalker(document.querySelector("main") ?? document.body, NodeFilter.SHOW_COMMENT);
  const marks: Comment[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) if (MARK.test((n as Comment).data)) marks.push(n as Comment);
  for (const c of marks) {
    const i = Number(MARK.exec(c.data)![1]);
    let w = c.nextSibling as HTMLElement | null;
    if (!(w instanceof HTMLElement && w.classList.contains("lb"))) {
      w = document.createElement("div");
      w.className = "lb";
      c.after(w);
      for (let n = w.nextSibling; n && !(n.nodeType === 8 && MARK.test((n as Comment).data)); ) {
        const nx = n.nextSibling;
        w.append(n);
        n = nx;
      }
      const host = document.createElement("div");
      host.className = "lb-host";
      host.setAttribute("data-site-editor", "");
      w.prepend(host);
    }
    w.dataset.b = String(i);
    w.classList.toggle("lb-empty", ![...w.children].some((e) => !e.classList.contains("lb-host")));
    if (!found.has(i)) found.set(i, w);
  }
  return found;
}

export default function BlockEditor({ kind, slug, blocks, canTranslate = false }: { kind: Kind; slug: string; blocks: string[]; canTranslate?: boolean }) {
  const router = useRouter();
  const [boxes, setBoxes] = useState<Map<number, HTMLElement>>(new Map());
  const [editing, setEditing] = useState<Editing | null>(null);
  const [menu, setMenu] = useState<number | null>(null); // khối đang mở menu "＋" (-2 = cuối bài)
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [stale, setStale] = useState(false); // vừa sửa xong, bản dịch chưa theo kịp

  useEffect(() => {
    let frame = 0;
    const run = () => {
      frame = 0;
      const m = wrapAll();
      setBoxes((old) => (old.size === m.size && [...m].every(([k, v]) => old.get(k) === v) ? old : m));
    };
    run();
    const o = new MutationObserver(() => { frame ||= requestAnimationFrame(run); });
    o.observe(document.querySelector("main") ?? document.body, { childList: true, subtree: true });
    return () => { o.disconnect(); cancelAnimationFrame(frame); };
  }, [blocks]);

  useEffect(() => {
    boxes.forEach((w, i) => w.classList.toggle("lb-editing", editing?.mode === "edit" && editing.index === i));
  }, [boxes, editing]);

  async function call(body: Record<string, unknown>, done = "Đã lưu ✓") {
    setBusy(true);
    setMsg("");
    try {
      const r = await fetch("/api/admin/blocks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, slug, ...body }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Chưa lưu được, thử lại sau.");
      setEditing(null);
      setMenu(null);
      setMsg(done);
      if (body.op !== "translate") setStale(canTranslate);
      else setStale(false);
      router.refresh();
      return true;
    } catch (e) {
      setMsg((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  // Kéo thả khối bằng pointer events (dùng được cả trên điện thoại).
  function drag(e: React.PointerEvent<HTMLButtonElement>, i: number) {
    const item = boxes.get(i);
    if (!item || busy || e.button !== 0) return;
    e.preventDefault();
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    item.classList.add("dragging");
    let target: HTMLElement | null = null;
    const over = (ev: PointerEvent) => {
      if (ev.clientY < 90) window.scrollBy(0, -16);
      else if (ev.clientY > window.innerHeight - 60) window.scrollBy(0, 16);
      const next = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>(".lb") ?? null;
      target?.classList.remove("drop-here");
      target = next && next !== item ? next : null;
      target?.classList.add("drop-here");
    };
    const end = (ev: PointerEvent) => {
      handle.removeEventListener("pointermove", over);
      handle.removeEventListener("pointerup", end);
      handle.removeEventListener("pointercancel", end);
      item.classList.remove("dragging");
      target?.classList.remove("drop-here");
      if (ev.type === "pointerup" && target) call({ op: "place", index: i, old: blocks[i], to: Number(target.dataset.b) }, "Đã đổi chỗ ✓");
    };
    handle.addEventListener("pointermove", over);
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  }

  const tools = (i: number) => (
    <div className="lb-tools">
      <button type="button" className="drag-handle" title="Kéo để đổi chỗ khối" aria-label="Kéo để đổi chỗ khối" onPointerDown={(e) => drag(e, i)}>⠿</button>
      <button type="button" title="Sửa khối này" onClick={() => { setMenu(null); setEditing({ mode: "edit", index: i }); }}>✎</button>
      <button type="button" title="Thêm khối bên dưới" onClick={() => setMenu(menu === i ? null : i)}>＋</button>
      {menu === i && <AddMenu onPick={(t) => { setMenu(null); setEditing({ mode: "insert", after: i, text: t }); }} />}
    </div>
  );

  const last = blocks.length - 1;
  return (
    <>
      {[...boxes].map(([i, w]) => {
        const host = w.querySelector<HTMLElement>(":scope > .lb-host");
        if (!host || i > last) return null;
        return createPortal(
          <>
            {w.classList.contains("lb-empty") && <div className="lb-label">{/^```(the-nho)/.test(blocks[i]) ? "🃏 Khối thẻ nhớ" : /^```/.test(blocks[i]) ? "✍️ Khối bài tập (hiện ngay dưới)" : "Khối trống"}</div>}
            {editing?.mode === "edit" && editing.index === i ? (
              <Editor key={`e${i}-${blocks[i]}`} initial={blocks[i]} busy={busy}
                onSave={(text) => call({ op: "edit", index: i, old: blocks[i], text })}
                onCancel={() => setEditing(null)}
                onDelete={() => confirm("Xoá khối này?") && call({ op: "delete", index: i, old: blocks[i] }, "Đã xoá khối ✓")}
                onMove={(dir) => call({ op: "move", index: i, old: blocks[i], dir }, "Đã đổi chỗ ✓")}
                canUp={i > 0} canDown={i < last} />
            ) : tools(i)}
            {editing?.mode === "insert" && editing.after === i && (
              <div className="lb-new">
                <Editor key={`n${i}`} initial={editing.text} busy={busy} isNew
                  onSave={(text) => call({ op: "insert", index: i, old: blocks[i], text }, "Đã thêm khối ✓")}
                  onCancel={() => setEditing(null)} />
              </div>
            )}
          </>,
          host,
          `b${i}`,
        );
      })}

      <div className="lb-foot" data-site-editor="">
        {editing?.mode === "insert" && editing.after === (last >= 0 ? -2 : -1) ? (
          <Editor key="foot" initial={editing.text} busy={busy} isNew
            onSave={(text) => call(last >= 0 ? { op: "insert", index: last, old: blocks[last], text } : { op: "insert", index: -1, old: "", text }, "Đã thêm khối ✓")}
            onCancel={() => setEditing(null)} />
        ) : (
          <div className="lb-foot-add">
            <button type="button" className="btn ghost small" onClick={() => setMenu(menu === -2 ? null : -2)}>＋ {blocks.length ? "Thêm khối cuối bài" : "Viết nội dung đầu tiên"}</button>
            {menu === -2 && <AddMenu onPick={(t) => { setMenu(null); setEditing({ mode: "insert", after: last >= 0 ? -2 : -1, text: t }); }} />}
          </div>
        )}
        {(msg || stale) && (
          <div className="lb-msg small">
            {msg}
            {stale && (
              <> {" "}Bản dịch chưa theo bản sửa.{" "}
                <button type="button" className="btn ghost small" disabled={busy} onClick={() => call({ op: "translate", index: 0 }, "Đã dịch lại ✓")}>
                  {busy ? "Đang dịch…" : "🌐 Dịch lại"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function AddMenu({ onPick }: { onPick: (text: string) => void }) {
  return (
    <div className="lb-menu" role="menu">
      {TEMPLATES.map((t) => <button key={t.key} type="button" role="menuitem" onClick={() => onPick(t.text)}>{t.label}</button>)}
    </div>
  );
}

export function Editor({ initial, busy, isNew, onSave, onCancel, onDelete, onMove, canUp, canDown }: {
  initial: string; busy: boolean; isNew?: boolean;
  onSave: (text: string) => void; onCancel: () => void; onDelete?: () => void; onMove?: (dir: -1 | 1) => void; canUp?: boolean; canDown?: boolean;
}) {
  const [text, setText] = useState(initial);
  const [video, setVideo] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const ta = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const t = ta.current;
    if (!t) return;
    t.focus();
    t.setSelectionRange(t.value.length, t.value.length);
  }, []);
  useEffect(() => {
    const t = ta.current;
    if (t) { t.style.height = "auto"; t.style.height = `${Math.min(t.scrollHeight + 4, 600)}px`; }
  }, [text]);

  // Chèn đoạn mới vào chỗ con trỏ, cách dòng trống để thành khối riêng khi cần.
  function insert(snippet: string, block = true) {
    const t = ta.current;
    const a = t?.selectionStart ?? text.length, b = t?.selectionEnd ?? text.length;
    const before = text.slice(0, a), after = text.slice(b);
    const pre = block && before.trim() ? (before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n") : "";
    const post = block && after.trim() ? "\n\n" : "";
    const next = before + pre + snippet + post + after;
    setText(next);
    requestAnimationFrame(() => {
      const p = (before + pre + snippet).length;
      t?.focus();
      t?.setSelectionRange(p, p);
    });
  }
  function wrap(mark: string) {
    const t = ta.current;
    const a = t?.selectionStart ?? 0, b = t?.selectionEnd ?? 0;
    const sel = text.slice(a, b) || "chữ đậm";
    setText(text.slice(0, a) + mark + sel + mark + text.slice(b));
  }

  async function upload(file: File) {
    if (file.size > 5 * 1024 * 1024) return setNote("Ảnh lớn hơn 5MB, nén bớt rồi thử lại.");
    setNote("Đang tải ảnh…");
    try {
      const { path, token, publicUrl } = await createImageUpload(file.name || "anh.png", file.type);
      const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      const { error } = await sb.storage.from("lesson-images").uploadToSignedUrl(path, token, file, { contentType: file.type });
      if (error) throw error;
      const alt = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim() || "ảnh minh hoạ";
      insert(`![${alt}](${publicUrl})`);
      setNote("Đã chèn ảnh. Sửa chữ trong [ ] thành mô tả ảnh để Google hiểu ảnh.");
    } catch (e) {
      setNote(`Tải ảnh thất bại: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  return (
    <div className="lb-editor" onKeyDown={(e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); onSave(text); }
      if (e.key === "Escape") onCancel();
    }}>
      <div className="lb-bar">
        <label className="btn ghost small" title="Chọn ảnh từ máy">
          🖼 Ảnh
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) upload(f); }} />
        </label>
        <button type="button" className="btn ghost small" onClick={() => setVideo(video === null ? "" : null)}>▶ Video</button>
        <button type="button" className="btn ghost small" onClick={() => wrap("**")}><b>B</b></button>
        <button type="button" className="btn ghost small" onClick={() => insert("## ", true)}>H</button>
        <button type="button" className="btn ghost small" onClick={() => insert("- ", true)}>• Danh sách</button>
      </div>
      {video !== null && (
        <div className="lb-bar">
          <input value={video} onChange={(e) => setVideo(e.target.value)} placeholder="Dán link YouTube hoặc Vimeo" style={{ flex: 1 }} autoFocus
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (/^https?:\/\/\S+$/.test(video.trim())) { insert(video.trim()); setVideo(null); } } }} />
          <button type="button" className="btn small" disabled={!/^https?:\/\/\S+$/.test(video.trim())} onClick={() => { insert(video.trim()); setVideo(null); }}>Chèn</button>
        </div>
      )}
      <textarea ref={ta} value={text} onChange={(e) => setText(e.target.value)} rows={4} spellCheck={false}
        placeholder="Viết nội dung… (Markdown: **đậm**, ## tiêu đề, - danh sách; dán link YouTube trên một dòng riêng để hiện video)" />
      {note && <div className="small muted">{note}</div>}
      <div className="lb-bar">
        <button type="button" className="btn small" disabled={busy || (isNew && !text.trim())} onClick={() => onSave(text)}>{busy ? "Đang lưu…" : isNew ? "Thêm khối" : "Lưu"}</button>
        <button type="button" className="btn ghost small" disabled={busy} onClick={onCancel}>Huỷ</button>
        {onMove && <button type="button" className="btn ghost small" disabled={busy || !canUp} title="Đưa khối lên trên" onClick={() => onMove(-1)}>↑</button>}
        {onMove && <button type="button" className="btn ghost small" disabled={busy || !canDown} title="Đưa khối xuống dưới" onClick={() => onMove(1)}>↓</button>}
        {onDelete && <button type="button" className="btn ghost small danger-text" disabled={busy} onClick={onDelete}>🗑 Xoá khối</button>}
        <span className="small muted lb-hint">Ctrl+Enter để lưu, Esc để huỷ</span>
      </div>
    </div>
  );
}
