"use client";
// Ngôn ngữ đang hiện trên trang (dùng chung cho các nút, thanh tiến độ, câu trích dẫn).
import { useOptionalCourseLanguage } from "@/components/CourseLanguage";
import { useMlLang } from "@/lib/use-ml-lang";

export type Loc = "vi" | "en" | "zh" | "hant" | "es";

/** Ngôn ngữ đang hiện trên trang: nút chuyển ngữ của khoá (Anh/Trung/TBN) hoặc nút đa ngôn ngữ chung (giống Mastery). */
export function usePageLocale(): Loc {
  const language = useOptionalCourseLanguage();
  const ml = useMlLang();
  return !language?.medium && ml ? ml
    : language?.medium === "es" && language.view === "main" ? "es"
    : language?.medium === "zh" && language.view === "main" ? "zh"
    : language?.medium === "zh" && language.view === "hant" ? "hant"
    : language?.view === "vi" ? "vi"
    : language?.medium ? "en" : "vi";
}
