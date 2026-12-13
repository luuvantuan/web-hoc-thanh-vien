"use client";

import { useCourseLanguage } from "@/components/CourseLanguage";

type View = "en" | "vi";

export default function EnglishCourseIntro({
  courseName,
  courseNameVi,
  subtitle,
  subtitleVi,
  learn,
  learnVi,
  viFirst = false,
}: {
  courseName: string;
  courseNameVi: string;
  subtitle: string;
  subtitleVi: string;
  learn: string[];
  learnVi: string[];
  /** Khoá tiếng Việt có bản tiếng Anh: nút Tiếng Việt đứng trước. */
  viFirst?: boolean;
}) {
  const { view, setView } = useCourseLanguage();
  const options: [View, string][] = viFirst ? [["vi", "Tiếng Việt"], ["en", "English"]] : [["en", "English"], ["vi", "Tiếng Việt"]];

  return (
    <>
      <h1>{view === "en" ? courseName : courseNameVi}</h1>
      <p className="sub">{view === "en" ? subtitle : subtitleVi}</p>
      <div className="lang-switch" role="group" aria-label={view === "vi" ? "Chọn ngôn ngữ giới thiệu khoá" : "Choose course introduction language"}>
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
      <div className="card" style={{ marginTop: 32 }}>
        <h2 style={{ marginTop: 0 }}>{view === "en" ? "What you'll learn" : "Bạn sẽ học được gì"}</h2>
        <ul className="check two-col">
          {(view === "en" ? learn : learnVi).map((item) => <li key={item}>{item}</li>)}
        </ul>
      </div>
    </>
  );
}
