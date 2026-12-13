"use client";
// Ô "Nhận bài mới qua email" ở trang blog. Chỉ hiện khi web đã cài SMTP (trang cha kiểm tra mailReady()).
import { useState } from "react";
import { M } from "@/components/Ml";
import { FOLLOW_UI } from "@/lib/blog-follow-ui";
import { pick } from "@/lib/ml";
import { useMlLang } from "@/lib/use-ml-lang";

type Res = "check" | "bad" | "fail" | "off";

export default function BlogFollow() {
  const lang = useMlLang() ?? "vi";
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Res | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setRes(null);
    try {
      const r = await fetch("/api/theo-doi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: f.get("email"), website: f.get("website"), lang }),
      });
      const j = (await r.json().catch(() => ({}))) as { result?: Res };
      setRes(j.result ?? "fail");
    } catch {
      setRes("fail");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card blog-follow">
      <b><M f={FOLLOW_UI.title} /></b>
      <p className="muted small"><M f={FOLLOW_UI.sub} /></p>
      {res === "check" ? (
        <p className="alert ok"><M f={FOLLOW_UI.check} /></p>
      ) : (
        <form onSubmit={submit} className="row blog-follow-form">
          <input type="email" name="email" required placeholder={pick(FOLLOW_UI.placeholder, lang)} autoComplete="email" />
          {/* bẫy máy spam: người thật không thấy ô này */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />
          <button className="btn" disabled={busy}><M f={busy ? FOLLOW_UI.sending : FOLLOW_UI.button} /></button>
        </form>
      )}
      {res === "bad" && <p className="alert"><M f={FOLLOW_UI.bad} /></p>}
      {(res === "fail" || res === "off") && <p className="alert"><M f={FOLLOW_UI.fail} /></p>}
    </div>
  );
}
