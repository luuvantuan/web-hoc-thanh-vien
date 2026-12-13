"use client";
// Nút chuyển ngữ cho mọi mảng ngoài Phổ thông và Ngoại ngữ: Tiếng Việt (chính) · English · 简体 · 繁體 · Español.
// Đặt :root[data-ml]; mọi chữ <M>/.ml-* trên trang đổi theo (CSS trong globals.css). Lựa chọn nhớ trong localStorage.
// Rời trang (sang trang không có nút) thì bỏ data-ml để các trang khác hiện tiếng Việt.
import { useEffect, useState } from "react";
import type { MlLang } from "@/lib/ml";

// Không nhập ML_LANGS từ lib/ml (kéo theo opencc vào bundle trình duyệt).
const ML_LANGS: [MlLang, string][] = [
  ["vi", "Tiếng Việt"], ["en", "English"], ["zh", "简体中文"], ["hant", "繁體中文"], ["es", "Español"],
];

const KEY = "ml-lang";
const LABEL: Record<MlLang, string> = { vi: "Ngôn ngữ:", en: "Language:", zh: "语言：", hant: "語言：", es: "Idioma:" };
const SHORT: Record<MlLang, string> = { vi: "Tiếng Việt", en: "English", zh: "简体", hant: "繁體", es: "Español" };

function apply(l: MlLang) {
  if (l === "vi") delete document.documentElement.dataset.ml;
  else document.documentElement.dataset.ml = l;
}

export default function MlSwitch() {
  const [lang, setLang] = useState<MlLang>("vi");

  useEffect(() => {
    const s = localStorage.getItem(KEY) as MlLang | null;
    const l = s && ML_LANGS.some(([k]) => k === s) ? s : "vi";
    setLang(l);
    apply(l);
    return () => { delete document.documentElement.dataset.ml; };
  }, []);

  function choose(l: MlLang) {
    setLang(l);
    apply(l);
    try { localStorage.setItem(KEY, l); } catch {}
  }

  return (
    <div className="lang-switch ml-switch" role="group" aria-label="Chọn ngôn ngữ" data-no-wordtap>
      <span className="small muted">🌐 {LABEL[lang]}</span>
      {ML_LANGS.map(([l, full]) => (
        <button
          key={l}
          type="button"
          title={full}
          className={`btn small ${lang === l ? "" : "ghost"}`}
          aria-pressed={lang === l}
          onClick={() => choose(l)}
        >
          {SHORT[l]}
        </button>
      ))}
    </div>
  );
}
