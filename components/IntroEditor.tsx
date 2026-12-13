"use client";
// Admin viết / sửa phần giới thiệu khoá (chữ, ảnh, video) ngay tại chỗ nó hiện.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Editor } from "@/components/BlockEditor";
import { quickIntro } from "@/app/admin/nhanh-actions";

export default function IntroEditor({ slug, intro }: { slug: string; intro: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function save(text: string) {
    setBusy(true);
    setMsg("");
    try {
      await quickIntro(slug, text);
      setOpen(false);
      router.refresh();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-site-editor="" style={{ marginTop: 12 }}>
      {open ? <Editor initial={intro} busy={busy} onSave={save} onCancel={() => setOpen(false)} />
        : <button type="button" className="btn ghost small" onClick={() => setOpen(true)}>{intro ? "✎ Sửa giới thiệu" : "＋ Thêm giới thiệu (chữ, ảnh, video)"}</button>}
      {msg && <div className="small">{msg}</div>}
    </div>
  );
}
