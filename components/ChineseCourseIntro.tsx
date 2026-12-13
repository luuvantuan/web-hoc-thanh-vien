"use client";

import Link from "next/link";
import { useState } from "react";
import { useCourseLanguage, type CourseView } from "@/components/CourseLanguage";
import { OWNER } from "@/lib/owner";

type View = Extract<CourseView, "main" | "hant" | "vi">;

export default function ChineseCourseIntro({
  courseName,
  courseNameVi,
  subtitle,
  subtitleVi,
  learn,
  learnVi,
  startHref,
  factsVi,
}: {
  courseName: string;
  courseNameVi: string;
  subtitle: string;
  subtitleVi: string;
  learn: string[];
  learnVi: string[];
  startHref: string;
  factsVi: string;
}) {
  const { view, setView } = useCourseLanguage();
  const [traditional, setTraditional] = useState<{ name: string; subtitle: string; learn: string[]; facts: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function selectView(next: View) {
    setView(next);
    if (next === "hant" && !traditional) {
      setBusy(true);
      try {
        const OpenCC = await import("opencc-js/cn2t");
        const convert = OpenCC.Converter({ from: "cn", to: "tw" });
        const factsSimplified = factsVi.replace(" bài ·", " 篇课程 ·").replace(" · Mới bắt đầu", " · 初学者").replace(` · Người soạn: ${OWNER.short}`, ` · 编写：${OWNER.short}`);
        const translated = {
          name: convert(courseName),
          subtitle: convert(subtitle),
          learn: learn.map((item) => convert(item)),
          facts: convert(factsSimplified),
        };
        document.querySelectorAll<HTMLElement>(".course-page [data-course-hant][data-course-simplified]").forEach((item) => {
          item.textContent = convert(item.dataset.courseSimplified ?? "");
        });
        setTraditional(translated);
      } finally {
        setBusy(false);
      }
    }
  }

  const shownName = view === "vi" ? courseNameVi : view === "hant" && traditional ? traditional.name : courseName;
  const shownSubtitle = view === "vi" ? subtitleVi : view === "hant" && traditional ? traditional.subtitle : subtitle;
  const shownLearn = view === "vi" ? learnVi : view === "hant" && traditional ? traditional.learn : learn;
  const title = view === "vi" ? "Bạn sẽ học được gì" : view === "hant" ? "你會學到什麼" : "你会学到什么";
  const factsSimplified = factsVi.replace(" bài ·", " 篇课程 ·").replace(" · Mới bắt đầu", " · 初学者").replace(` · Người soạn: ${OWNER.short}`, ` · 编写：${OWNER.short}`);
  const facts = view === "vi" ? factsVi : view === "hant" && traditional ? traditional.facts : factsSimplified;
  const startLabel = view === "vi" ? "Vào học" : view === "hant" ? "開始學習" : "开始学习";

  return (
    <>
      <h1>{shownName}</h1>
      <p className="sub">{shownSubtitle}</p>
      <div className="lang-switch" role="group" aria-label={view === "vi" ? "Chọn ngôn ngữ giới thiệu khoá" : view === "hant" ? "選擇課程語言" : "选择课程语言"}>
        {([["main", "简体"], ["hant", "繁體"], ["vi", "Tiếng Việt"]] as [View, string][]).map(([value, label]) => (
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
      <p className="facts">{facts}</p>
      <Link href={startHref} className="btn">{startLabel}</Link>
      <div className="card" style={{ marginTop: 32 }}>
        <h2 style={{ marginTop: 0 }}>{title}</h2>
        <ul className="check two-col">
          {shownLearn.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </div>
    </>
  );
}
