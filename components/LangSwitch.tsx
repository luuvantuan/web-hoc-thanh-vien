"use client";
// Nút chuyển ngôn ngữ trong bài học của khoá học bằng ngoại ngữ (Marketing bằng tiếng Anh, Đông y bằng tiếng Trung…).
// - "main": bản ngoại ngữ (mặc định). "vi": bản tiếng Việt (nối sau <!-- vi --> trong nội dung bài).
// - "hant": tiếng Trung phồn thể — đổi chữ ngay trên trang từ bản giản thể, bộ chuyển (opencc-js) chỉ tải khi bấm.
// Lựa chọn được nhớ theo từng ngôn ngữ (localStorage) nên mở bài khác vẫn giữ.
import { useEffect, useState } from "react";
import { useOptionalCourseLanguage, type CourseView } from "@/components/CourseLanguage";

type View = "main" | "hant" | "en" | "vi";
type Medium = "en" | "zh" | "es" | "vi";

const LABEL: Record<Medium, string> = { en: "English", zh: "简体", es: "Español", vi: "Tiếng Việt" };
const originals = new Map<Text, string>();
let observer: MutationObserver | null = null;
let convert: ((s: string) => string) | null = null;

const root = () => document.querySelector<HTMLElement>(".lesson-body");
// Cả trang bài (tiêu đề, đường dẫn, mục lục, nút) đổi theo, không chỉ nội dung bài.
const pageRoot = () => document.querySelector<HTMLElement>(".lesson-page");

/** Lựa chọn của nút trong bài → chế độ hiển thị của các nhãn course-i18n trên trang. */
function pageView(medium: Medium, v: View): CourseView {
  if (v === "main") return medium === "en" ? "en" : medium === "vi" ? "vi" : "main";
  return v;
}

function convertNode(n: Text) {
  if (!convert || !/[㐀-鿿]/.test(n.data) || n.parentElement?.closest(".lang-switch")) return;
  const t = convert(n.data);
  if (t === n.data) return;
  if (!originals.has(n)) originals.set(n, n.data);
  n.data = t;
}

function convertTree(el: Node) {
  if (el.nodeType === Node.TEXT_NODE) return convertNode(el as Text);
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) convertNode(n);
}

function toSimplified() {
  observer?.disconnect();
  observer = null;
  for (const [n, s] of originals) if (n.isConnected) n.data = s;
  originals.clear();
}

// Mỗi lần bấm tăng số lượt; lượt chuyển phồn thể nào xong muộn (người học đã bấm nút khác) thì bỏ.
let turn = 0;

async function toTraditional(main: HTMLElement, my: number) {
  if (!convert) {
    const OpenCC = await import("opencc-js/cn2t");
    convert = OpenCC.Converter({ from: "cn", to: "tw" });
  }
  if (my !== turn) return false;
  convertTree(main);
  observer?.disconnect();
  observer = new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === "characterData") convertNode(m.target as Text);
      else m.addedNodes.forEach((x) => convertTree(x));
    }
  });
  observer.observe(main, { subtree: true, childList: true, characterData: true });
  return true;
}

export default function LangSwitch({ medium, hasVi, hasEn = false }: { medium: Medium; hasVi: boolean; hasEn?: boolean }) {
  const key = `lesson-view:${medium}`;
  const [view, setView] = useState<View>("main");
  const [busy, setBusy] = useState(false);
  const page = useOptionalCourseLanguage();

  async function apply(v: View, save = true) {
    const r = root();
    if (!r) return;
    const my = ++turn;
    const main = r.querySelector<HTMLElement>(".lesson-main");
    r.dataset.view = v === "vi" ? "vi" : v === "en" ? "en" : "main";
    setView(v);
    page?.setView(pageView(medium, v));
    if (main) {
      if (v === "hant") {
        setBusy(true);
        try { await toTraditional(pageRoot() ?? main, my); } finally { if (my === turn) setBusy(false); }
      } else {
        setBusy(false);
        if (v === "main") toSimplified();
      }
    }
    if (save) localStorage.setItem(key, v);
  }

  useEffect(() => {
    const s = localStorage.getItem(key) as View | null;
    if (
      (s === "vi" && hasVi) ||
      (s === "en" && hasEn) ||
      (s === "hant" && medium === "zh")
    ) apply(s, false);
    return () => { observer?.disconnect(); observer = null; originals.clear(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const opts: [View, string][] = [["main", LABEL[medium]]];
  if ((medium === "es" || medium === "vi") && hasEn) opts.push(["en", "English"]);
  if (medium === "zh") opts.push(["hant", "繁體"]);
  if (hasVi) opts.push(["vi", "Tiếng Việt"]);
  if (opts.length < 2) return null;

  return (
    <div className="lang-switch" role="group" aria-label="Chọn ngôn ngữ bài học" data-no-wordtap>
      <span className="small muted">🌐 {view === "vi" ? "Ngôn ngữ:" : view === "hant" ? "語言：" : view === "en" ? "Language:"
        : { en: "Language:", es: "Idioma:", zh: "语言：", vi: "Ngôn ngữ:" }[medium]}</span>
      {opts.map(([v, label]) => (
        <button
          key={v}
          type="button"
          className={`btn small ${view === v ? "" : "ghost"}`}
          aria-pressed={view === v}
          disabled={busy && v === "hant"}
          onClick={() => apply(v)}
        >
          {busy && v === "hant" ? "…" : label}
        </button>
      ))}
    </div>
  );
}
