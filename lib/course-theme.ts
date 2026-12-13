import type { CSSProperties } from "react";
import { SITE } from "@/lib/site";

type CourseThemeStyle = CSSProperties & { "--course-hue": number };

export function getCourseThemeStyle(slug: string): CourseThemeStyle {
  const meta = SITE.courses[slug];
  const area = meta?.area ?? (meta?.grade ? "pho-thong" : "other");
  const areaCourses = Object.entries(SITE.courses)
    .filter(([, course]) => (course.area ?? (course.grade ? "pho-thong" : "other")) === area)
    .map(([courseSlug]) => courseSlug);
  const index = Math.max(0, areaCourses.indexOf(slug));
  const areaHue = [...area].reduce((hue, character) => (hue * 31 + character.charCodeAt(0)) % 360, 0);

  return { "--course-hue": (areaHue + index * 137.508) % 360 };
}
