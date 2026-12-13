"use client";

import { useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { createImageUpload } from "@/app/admin/actions";
import { lessonHtml, youtubeId } from "@/lib/video";

const MAX_MB = 5;
const BUCKET = "lesson-images";

// Ô soạn nội dung bài học: Markdown + nút chèn ảnh (tải lên), video YouTube, xem trước.
export default function LessonEditor({ name, defaultValue }: { name: string; defaultValue: string }) {
  const [value, setValue] = useState(defaultValue);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ta = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Chèn đoạn chữ tại con trỏ (hoặc bọc quanh phần đang bôi đen).
  function insert(before: string, after = "", placeholder = "") {
    const el = ta.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const picked = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + picked + after + value.slice(e);
    setValue(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + picked.length);
    });
  }

  // Chèn một khối riêng dòng (ảnh, video) — tự thêm dòng trống trước/sau.
  function insertBlock(block: string) {
    const el = ta.current;
    const pos = el ? el.selectionStart : value.length;
    const pre = value.slice(0, pos);
    const lead = pre === "" || pre.endsWith("\n\n") ? "" : pre.endsWith("\n") ? "\n" : "\n\n";
    const next = pre + lead + block + "\n\n" + value.slice(pos);
    setValue(next);
    requestAnimationFrame(() => {
      if (!el) return;
      const at = pre.length + lead.length + block.length + 2;
      el.focus();
      el.setSelectionRange(at, at);
    });
  }

  async function uploadFiles(files: FileList | File[]) {
    setError(null);
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) continue;
      if (file.size > MAX_MB * 1024 * 1024) {
        setError(`Ảnh "${file.name}" lớn hơn ${MAX_MB}MB. Hãy nén hoặc thu nhỏ ảnh trước.`);
        continue;
      }
      setBusy(`Đang tải ảnh ${file.name}…`);
      try {
        const { path, token, publicUrl } = await createImageUpload(file.name || "anh.png", file.type);
        const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
        const { error: upErr } = await sb.storage.from(BUCKET).uploadToSignedUrl(path, token, file, { contentType: file.type });
        if (upErr) throw upErr;
        const alt = (file.name || "Ảnh").replace(/\.[^.]+$/, "").replace(/[[\]]/g, "");
        insertBlock(`![${alt}](${publicUrl})`);
      } catch (e) {
        setError(`Tải ảnh thất bại: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    setBusy(null);
  }

  function addYoutube() {
    const url = window.prompt("Dán link video YouTube (watch, youtu.be hoặc shorts):");
    if (!url) return;
    if (!youtubeId(url)) {
      setError("Link này không phải video YouTube hợp lệ.");
      return;
    }
    setError(null);
    insertBlock(url.trim());
  }

  function addLink() {
    const url = window.prompt("Dán đường link:");
    if (url) insert("[", `](${url.trim()})`, "chữ hiển thị");
  }

  const tools: [string, string, () => void][] = [
    ["Tiêu đề", "Tiêu đề mục (##)", () => insert("\n## ", "", "Tiêu đề mục")],
    ["Đậm", "Chữ đậm", () => insert("**", "**", "chữ đậm")],
    ["• Danh sách", "Gạch đầu dòng", () => insert("\n- ", "", "ý")],
    ["Trích", "Khung ghi chú (>)", () => insert("\n> ", "", "ghi chú")],
    ["Link", "Chèn link", addLink],
  ];

  return (
    <div className="editor">
      <div className="editor-bar">
        {tools.map(([label, title, fn]) => (
          <button key={label} type="button" className="btn ghost small" title={title} onClick={fn} disabled={preview}>
            {label}
          </button>
        ))}
        <button type="button" className="btn ghost small" onClick={() => fileInput.current?.click()} disabled={preview || !!busy}>
          🖼 Ảnh
        </button>
        <button type="button" className="btn ghost small" onClick={addYoutube} disabled={preview}>
          ▶ YouTube
        </button>
        <span style={{ flex: 1 }} />
        <button type="button" className={`btn small ${preview ? "" : "ghost"}`} onClick={() => setPreview(!preview)}>
          {preview ? "✎ Soạn tiếp" : "👁 Xem trước"}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) uploadFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {busy && <div className="alert">{busy}</div>}
      {error && <div className="alert">{error}</div>}

      <textarea
        ref={ta}
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        hidden={preview}
        onPaste={(e) => {
          const imgs = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith("image/"));
          if (imgs.length) {
            e.preventDefault();
            uploadFiles(imgs);
          }
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          const imgs = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"));
          if (imgs.length) {
            e.preventDefault();
            uploadFiles(imgs);
          }
        }}
      />
      {preview && (
        <div className="card prose editor-preview" dangerouslySetInnerHTML={{ __html: lessonHtml(value) || "<p class='muted'>Chưa có nội dung.</p>" }} />
      )}
      <small className="muted">
        Mẹo: kéo-thả hoặc dán (Ctrl+V) ảnh thẳng vào ô soạn để tải lên. Một dòng chỉ chứa link YouTube sẽ hiện thành video ngay tại chỗ đó.
      </small>
    </div>
  );
}
