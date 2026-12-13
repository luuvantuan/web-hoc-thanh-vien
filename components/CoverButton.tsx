"use client";
// Admin đổi ảnh bìa ngay trên đầu trang khoá: chọn ảnh → tự thu nhỏ → tải lên → lưu, không cần bấm thêm.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { createImageUpload } from "@/app/admin/actions";
import { quickCover } from "@/app/admin/nhanh-actions";

/** Thu về cạnh dài tối đa 1600px, lưu JPEG: ảnh điện thoại nhiều MB vẫn tải được. */
async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => { throw new Error("Trình duyệt không đọc được ảnh này. Hãy chọn ảnh JPG hoặc PNG."); });
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("Không nén được ảnh"))), "image/jpeg", 0.85));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function CoverButton({ slug, hasCover, onCard = false }: { slug: string; hasCover: boolean; onCard?: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(job: () => Promise<void>) {
    setBusy(true);
    try {
      await job();
      setMsg("Đã lưu ảnh bìa ✓");
      router.refresh();
    } catch (e) {
      setMsg(`Chưa đổi được: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }

  const pick = (file: File) => run(async () => {
    setMsg("Đang tải ảnh…");
    const blob = await shrink(file);
    const { path, token, publicUrl } = await createImageUpload("bia.jpg", "image/jpeg");
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const { error } = await sb.storage.from("lesson-images").uploadToSignedUrl(path, token, blob, { contentType: "image/jpeg" });
    if (error) throw error;
    await quickCover(slug, publicUrl);
  });

  return (
    <div className={onCard ? "cover-btn on-card" : "wrap cover-btn"} data-site-editor="">
      <label className="btn small" aria-disabled={busy}>
        {onCard ? "🖼 Đổi ảnh" : "🖼 Đổi ảnh bìa"}
        <input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) pick(f); }} />
      </label>
      {hasCover && <button type="button" className="btn small" disabled={busy} onClick={() => run(() => quickCover(slug, ""))}>{onCard ? "Bỏ ảnh" : "Bỏ ảnh riêng"}</button>}
      {msg && <span className="small">{msg}</span>}
    </div>
  );
}
