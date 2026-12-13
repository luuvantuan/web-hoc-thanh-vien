"use client";

import { useEffect, useState } from "react";

type View = "main" | "hant" | "en" | "vi";
type Medium = "en" | "zh" | "es";

export type AreaIntroCopy = {
  name: string;
  desc: string;
  who: string;
  points: readonly string[];
  mainName: string;
  mainDesc: string;
  mainWho: string;
  mainPoints: readonly string[];
  englishName?: string;
  englishDesc?: string;
  englishWho?: string;
  englishPoints?: readonly string[];
};

export default function AreaIntroSwitch({
  medium,
  copy,
  courseCount,
  lessonCount,
  viFirst = false,
}: {
  medium: Medium;
  copy: AreaIntroCopy;
  courseCount: number;
  lessonCount: number;
  /** Mảng viết bằng tiếng Việt, có bản tiếng Anh (Gym & Yoga): mặc định tiếng Việt, nút Tiếng Việt đứng trước. */
  viFirst?: boolean;
}) {
  const [view, setView] = useState<View>(viFirst ? "vi" : "main");
  const [traditional, setTraditional] = useState<AreaIntroCopy | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.areaView = view;
    document.documentElement.dataset.areaMedium = medium;
    return () => {
      if (document.documentElement.dataset.areaView === view) delete document.documentElement.dataset.areaView;
      delete document.documentElement.dataset.areaMedium;
    };
  }, [view]);

  async function selectView(next: View) {
    setView(next);
    if (next === "hant" && !traditional) {
      setBusy(true);
      try {
        const OpenCC = await import("opencc-js/cn2t");
        const convert = OpenCC.Converter({ from: "cn", to: "tw" });
        const convertList = (items: readonly string[]) => items.map((item) => convert(item));
        setTraditional({
          name: convert(copy.mainName),
          desc: convert(copy.mainDesc),
          who: convert(copy.mainWho),
          points: convertList(copy.mainPoints),
          mainName: convert(copy.mainName),
          mainDesc: convert(copy.mainDesc),
          mainWho: convert(copy.mainWho),
          mainPoints: convertList(copy.mainPoints),
        });
      } finally {
        setBusy(false);
      }
    }
  }

  const shown = view === "vi"
    ? { name: copy.name, desc: copy.desc, who: copy.who, points: copy.points }
    : view === "en"
      ? {
          name: copy.englishName ?? copy.mainName,
          desc: copy.englishDesc ?? copy.mainDesc,
          who: copy.englishWho ?? copy.mainWho,
          points: copy.englishPoints ?? copy.mainPoints,
        }
      : view === "hant" && traditional
        ? traditional
        : { name: copy.mainName, desc: copy.mainDesc, who: copy.mainWho, points: copy.mainPoints };

  const options: [View, string][] = viFirst
    ? [["vi", "Tiếng Việt"], ["main", "English"]]
    : medium === "en"
    ? [["main", "English"], ["vi", "Tiếng Việt"]]
    : medium === "es"
      ? [["main", "Español"], ["en", "English"], ["vi", "Tiếng Việt"]]
      : [["main", "简体"], ["hant", "繁體"], ["vi", "Tiếng Việt"]];
  const learnTitle = view === "vi"
    ? "Bạn sẽ học được gì"
    : view === "en"
      ? "What you'll learn"
      : view === "hant"
        ? "你會學到什麼"
        : medium === "es"
          ? "Qué aprenderás"
          : medium === "en"
            ? "What you'll learn"
            : "你会学到什么";

  const facts = view === "vi"
    ? `${courseCount} khoá · ${lessonCount} bài · Dành cho: ${shown.who}`
    : view === "en"
      ? `${courseCount} course${courseCount === 1 ? "" : "s"} · ${lessonCount} lessons · For: ${shown.who}`
      : view === "hant"
        ? `${courseCount} 個課程 · ${lessonCount} 篇課程 · 適合：${shown.who}`
        : medium === "en"
          ? `${courseCount} course${courseCount === 1 ? "" : "s"} · ${lessonCount} lessons · For: ${shown.who}`
          : medium === "es"
            ? `${courseCount} curso${courseCount === 1 ? "" : "s"} · ${lessonCount} lecciones · Para: ${shown.who}`
            : `${courseCount} 个课程 · ${lessonCount} 篇课程 · 适合：${shown.who}`;

  return (
    <>
      <h1>{shown.name}</h1>
      <p className="sub">{shown.desc}</p>
      <p className="facts">{facts}</p>
      <div className="lang-switch" role="group" aria-label="Chọn ngôn ngữ phần giới thiệu mảng">
        {options.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={`btn small ${view === value ? "" : "ghost light"}`}
            aria-pressed={view === value}
            disabled={busy && value === "hant"}
            onClick={() => selectView(value)}
          >
            {busy && value === "hant" ? "…" : label}
          </button>
        ))}
      </div>
      <h2>{learnTitle}</h2>
      <ul className="check two-col">
        {shown.points.map((point) => <li key={point}>{point}</li>)}
      </ul>
    </>
  );
}
