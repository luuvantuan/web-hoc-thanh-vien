"use client";

import Link from "next/link";
import { useCourseLanguage, type CourseView } from "@/components/CourseLanguage";

type View = Extract<CourseView, "main" | "en" | "vi">;

export default function CourseIntroSwitch({
  courseName,
  courseNameEs,
  courseNameEn,
  courseNameVi,
  subtitle,
  subtitleEs,
  subtitleEn,
  factsEs,
  factsEn,
  factsVi,
  learnEs,
  learnEn,
  learnVi,
  startHref,
}: {
  courseName?: string;
  courseNameEs?: string;
  courseNameEn?: string;
  courseNameVi?: string;
  subtitle: string;
  subtitleEs: string;
  subtitleEn: string;
  factsEs?: string;
  factsEn?: string;
  factsVi?: string;
  learnEs?: string[];
  learnEn?: string[];
  learnVi?: string[];
  startHref?: string;
}) {
  const { view, setView } = useCourseLanguage();
  const text = view === "vi" ? subtitle : view === "en" ? subtitleEn : subtitleEs;
  const facts = view === "vi" ? factsVi : view === "en" ? factsEn : factsEs;
  const learn = view === "vi" ? learnVi : view === "en" ? learnEn : learnEs;
  const learnTitle = view === "vi" ? "Bạn sẽ học được gì" : view === "en" ? "What you'll learn" : "Qué aprenderás";
  const startLabel = view === "vi" ? "Vào học" : view === "en" ? "Start learning" : "Empezar";
  const options: [View, string][] = [["main", "Español"], ["en", "English"], ["vi", "Tiếng Việt"]];

  return (
    <>
      {(courseNameEs || courseNameEn || courseNameVi) && (
        <h1>{view === "main" ? courseNameEs ?? courseName : view === "en" ? courseNameEn : courseNameVi ?? courseName}</h1>
      )}
      <p className="sub">{text}</p>
      <div className="lang-switch" role="group" aria-label={view === "vi" ? "Chọn ngôn ngữ giới thiệu khoá" : view === "en" ? "Choose course introduction language" : "Elige el idioma de presentación del curso"}>
        {options.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={`btn small ${view === value ? "" : "ghost light"}`}
            aria-pressed={view === value}
            onClick={() => setView(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {facts && <p className="facts">{facts}</p>}
      {startHref && <Link href={startHref} className="btn">{startLabel}</Link>}
      {learn && learn.length > 0 && (
        <div className="card" style={{ marginTop: 32 }}>
          <h2 style={{ marginTop: 0 }}>{learnTitle}</h2>
          <ul className="check two-col">
            {learn.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
      )}
    </>
  );
}
