"use client";

import { useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { createImageUpload } from "@/app/admin/actions";

const MAX_MB = 5;

// Ô ảnh bìa: dán link hoặc chọn ảnh từ máy (tải thẳng lên Supabase Storage).
export default function ImageField({ name, defaultValue, label = "Ảnh bìa (không bắt buộc)", onChange }: { name: string; defaultValue: string; label?: string; onChange?: (url: string) => void }) {
  const [url, setUrlState] = useState(defaultValue);
  const setUrl = (u: string) => { setUrlState(u); onChange?.(u); };
  const [msg, setMsg] = useState<string | null>(null);

  async function upload(file: File) {
    if (file.size > MAX_MB * 1024 * 1024) return setMsg(`Ảnh lớn hơn ${MAX_MB}MB. Hãy nén hoặc thu nhỏ trước.`);
    setMsg("Đang tải ảnh…");
    try {
      const { path, token, publicUrl } = await createImageUpload(file.name || "anh.png", file.type);
      const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      const { error } = await sb.storage.from("lesson-images").uploadToSignedUrl(path, token, file, { contentType: file.type });
      if (error) throw error;
      setUrl(publicUrl);
      setMsg(null);
    } catch (e) {
      setMsg(`Tải ảnh thất bại: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  return (
    <div style={{ display: "grid", gap: 6 }}>
      <b style={{ fontSize: 14 }}>{label}</b>
      <div className="row" style={{ gap: 8 }}>
        <input name={name} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" style={{ flex: 1 }} />
        <label className="btn ghost small" style={{ cursor: "pointer" }}>
          Chọn ảnh…
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </label>
      </div>
      {msg && <small className="muted">{msg}</small>}
      {url && <img src={url} alt="" style={{ maxWidth: 240, borderRadius: 8 }} />}
    </div>
  );
}
