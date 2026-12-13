"use client";

import { useRef, useState } from "react";

type Lang = "en" | "zh" | "es";
const LANGS: Lang[] = ["en", "zh", "es"];
const NAME: Record<Lang, string> = { en: "tiếng Anh", zh: "tiếng Trung", es: "tiếng Tây Ban Nha" };
const ML_SPLIT = /\n*<!-- ml:(en|zh|es) -->\n*/;

// Đặt giá trị cho ô do React quản lý (LessonEditor) để React nhận thay đổi.
function setReactValue(el: HTMLTextAreaElement, v: string) {
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(el, v);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * Nút "Dịch tự động" một lần bấm. Không tự lưu: điền bản dịch vào form để admin xem lại rồi bấm Lưu.
 * - blog: điền các ô title_en, excerpt_en, content_en… trong phần "Bản dịch".
 * - lesson: bài thuộc mảng đa ngôn ngữ, ghép bản dịch vào nội dung sau dấu <!-- ml:en|zh|es -->.
 */
export default function AutoTranslate({ mode }: { mode: "blog" | "lesson" }) {
  const box = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function run() {
    const form = box.current?.closest("form");
    if (!form) return;
    const field = (n: string) => form.elements.namedItem(n) as HTMLInputElement | HTMLTextAreaElement | null;
    const contentEl = field("content") as HTMLTextAreaElement | null;
    const raw = contentEl?.value ?? "";
    const parts = raw.split(ML_SPLIT);
    const vi = mode === "lesson" ? (parts[0] ?? "").trim() : raw.trim();
    const title = mode === "blog" ? (field("title")?.value ?? "").trim() : "";
    const excerpt = mode === "blog" ? (field("excerpt")?.value ?? "").trim() : "";
    if (!vi && !title) return setMsg({ ok: false, text: "Viết bản tiếng Việt trước rồi hãy dịch." });

    const has = mode === "blog"
      ? LANGS.some((l) => ["title", "excerpt", "content"].some((k) => (field(`${k}_${l}`)?.value ?? "").trim()))
      : parts.length > 1;
    if (has && !confirm("Bài đã có bản dịch. Dịch lại sẽ thay bản dịch cũ (chưa lưu cho tới khi anh bấm Lưu). Tiếp tục?")) return;

    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/dich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, excerpt, content: vi, langs: LANGS }),
      });
      const data = await res.json().catch(() => ({ error: "Máy chủ trả lời lạ, thử lại sau." }));
      if (!res.ok || data.error) return setMsg({ ok: false, text: data.error ?? "Chưa dịch được, thử lại sau." });

      const got = LANGS.filter((l) => data[l]);
      if (mode === "blog") {
        for (const l of got) for (const k of ["title", "excerpt", "content"] as const) {
          const el = field(`${k}_${l}`);
          if (el) el.value = data[l][k] ?? "";
        }
        form.querySelector<HTMLDetailsElement>("details[data-ban-dich]")?.setAttribute("open", "");
      } else if (contentEl) {
        // Giữ bản dịch cũ của ngôn ngữ nào dịch lỗi lần này.
        const old: Partial<Record<Lang, string>> = {};
        for (let k = 1; k + 1 < parts.length; k += 2) old[parts[k] as Lang] = parts[k + 1].trim();
        const next = [vi, ...LANGS.flatMap((l) => {
          const body = data[l]?.content?.trim() || old[l];
          return body ? [`<!-- ml:${l} -->\n\n${body}`] : [];
        })].join("\n\n");
        setReactValue(contentEl, next);
      }
      const failed: Lang[] = (data.failed ?? []).filter((l: string) => LANGS.includes(l as Lang));
      setMsg({
        ok: true,
        text: `Đã điền bản dịch ${got.map((l) => NAME[l]).join(", ")}${failed.length ? `; chưa dịch được ${failed.map((l) => NAME[l]).join(", ")}, bấm lại để thử` : ""}. Xem lại rồi bấm Lưu bài. Phồn thể tự sinh từ giản thể.`,
      });
    } catch {
      setMsg({ ok: false, text: "Mất kết nối khi đang dịch, thử lại sau." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={box} className="auto-dich">
      <button type="button" className="btn small" onClick={run} disabled={busy}>
        {busy ? "Đang dịch… (có thể mất 1–2 phút)" : "🌐 Dịch tự động sang Anh, Trung, Tây Ban Nha"}
      </button>
      {msg && <span className={msg.ok ? "muted" : "alert"} style={{ fontSize: 14 }}>{msg.text}</span>}
    </div>
  );
}
