"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export type CourseMedium = "en" | "es" | "zh";
export type CourseView = "main" | "en" | "hant" | "vi";

type CourseLanguage = {
  medium: CourseMedium | null;
  view: CourseView;
  setView: (view: CourseView) => void;
};

const CourseLanguageContext = createContext<CourseLanguage | null>(null);

export function CourseLanguageProvider({
  medium,
  initialView,
  children,
}: {
  medium: CourseMedium | null;
  /** Mặc định: bản ngoại ngữ. Khoá tiếng Việt có bản tiếng Anh (Gym & Yoga) truyền "vi". */
  initialView?: CourseView;
  children: ReactNode;
}) {
  const [view, setView] = useState<CourseView>(initialView ?? (medium === "en" ? "en" : "main"));

  return (
    <CourseLanguageContext.Provider value={{ medium, view, setView }}>
      <div
        className="course-page"
        data-course-medium={medium ?? undefined}
        data-course-view={medium ? view : undefined}
      >
        {children}
      </div>
    </CourseLanguageContext.Provider>
  );
}

export function useCourseLanguage() {
  const language = useContext(CourseLanguageContext);
  if (!language) throw new Error("Course language controls require CourseLanguageProvider.");
  return language;
}

export function useOptionalCourseLanguage() {
  return useContext(CourseLanguageContext);
}
