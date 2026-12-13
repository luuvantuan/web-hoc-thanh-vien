"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { createImageUpload } from "@/app/admin/actions";
import { deleteImage } from "@/app/admin/media-actions";

export default function MediaLibrary({ files }: { files: { url: string; name: string }[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(list: File[]) {
    setBusy(true);
    const errors: string[] = [];
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    for (const [n, file] of list.entries()) {
      setMsg(`Đang tải ảnh ${n + 1}/${list.length}…`);
      try {
        if (file.size > 5 * 1024 * 1024) throw new Error("lớn hơn 5MB");
        const { path, token } = await createImageUpload(file.name || "anh.png", file.type);
        const { error } = await sb.storage.from("lesson-images").uploadToSignedUrl(path, token, file, { contentType: file.type });
        if (error) throw error;
      } catch (e) {
        errors.push(`${file.name}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    setMsg(errors.length ? `Chưa tải được ${errors.join("; ")}` : "Đã tải xong ✓");
    setBusy(false);
    router.refresh();
  }

  async function remove(url: string) {
    if (!confirm("Xoá hẳn ảnh này? Không khôi phục được.")) return;
    setBusy(true);
    setMsg("Đang xoá…");
    try {
      let r = await deleteImage(url, false);
      if (r.used.length) {
        if (!confirm(`Ảnh đang được dùng ở: ${r.used.join(", ")}.\nXoá thì những chỗ đó mất ảnh. Vẫn xoá?`)) return setMsg("Đã giữ lại ảnh.");
        r = await deleteImage(url, true);
      }
      setMsg("Đã xoá ảnh ✓");
      router.refresh();
    } catch (e) {
      setMsg(`Chưa xoá được: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }

  async function copy(url: string) {
    try { await navigator.clipboard.writeText(url); setMsg("Đã chép link ảnh ✓"); }
    catch { setMsg(url); }
  }

  return (
    <>
      <p className="row" style={{ gap: 12 }}>
        <label className="btn small" style={{ cursor: "pointer" }}>
          ＋ Tải ảnh lên
          <input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" hidden disabled={busy}
            onChange={(e) => { const list = [...(e.target.files ?? [])]; e.target.value = ""; if (list.length) upload(list); }} />
        </label>
        <span className="small muted">{msg || `${files.length} ảnh · bấm vào ảnh để chép link`}</span>
      </p>
      {!files.length && <p className="muted">Chưa có ảnh nào.</p>}
      <div className="media-grid">
        {files.map((f) => (
          <div key={f.url} className="media-item">
            <button type="button" className="media-pick" title={`Chép link ${f.name}`} onClick={() => copy(f.url)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt={f.name} loading="lazy" />
            </button>
            <button type="button" className="media-del" disabled={busy} title="Xoá ảnh" aria-label={`Xoá ${f.name}`} onClick={() => remove(f.url)}>🗑</button>
          </div>
        ))}
      </div>
    </>
  );
}
