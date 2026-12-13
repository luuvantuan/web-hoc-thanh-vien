"use client";
import { useEffect, useState } from "react";

// Nút chuyển chế độ ngày / đêm. Lựa chọn được lưu trong localStorage.
const TITLES: Record<string, [string, string]> = {
  vi: ["Chế độ ban ngày", "Chế độ ban đêm"],
  en: ["Light mode", "Dark mode"],
  zh: ["日间模式", "夜间模式"],
  hant: ["日間模式", "夜間模式"],
  es: ["Modo claro", "Modo oscuro"],
};
export default function ThemeToggle() {
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => setDark(document.documentElement.dataset.theme === "dark"), []);
  const toggle = () => {
    const next = !dark;
    document.documentElement.dataset.theme = next ? "dark" : "light";
    localStorage.setItem("theme", next ? "dark" : "light");
    setDark(next);
  };
  // Đọc ngôn ngữ đang chọn (:root[data-ml]) lúc rê chuột/focus, để nhãn gợi ý đúng ngôn ngữ trang.
  const [lang, setLang] = useState("vi");
  const readLang = () => setLang(document.documentElement.dataset.ml || "vi");
  const [day, night] = TITLES[lang] ?? TITLES.vi;
  const label = dark ? day : night;
  return (
    <button type="button" className="theme-toggle" onClick={toggle} onMouseEnter={readLang} onFocus={readLang}
      aria-label={label} title={label}>
      {dark ? "☀" : "☾"}
    </button>
  );
}
