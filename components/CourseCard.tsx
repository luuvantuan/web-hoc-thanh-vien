import Link from "next/link";
import * as OpenCC from "opencc-js/cn2t";
import { SITE } from "@/lib/site";
import type { CourseGroup } from "@/lib/course";
import { getCourseThemeStyle } from "@/lib/course-theme";
import { coverStyle } from "@/lib/site-config";
import { loadSiteConfig } from "@/lib/site-config-server";
import { courseNameForms } from "@/lib/course-names";
import { COURSE_ML, isMlArea, join, lessonsN, allFree } from "@/lib/ml";
import { M } from "@/components/Ml";
import TierBadge from "@/components/TierBadge";
import CoverButton from "@/components/CoverButton";
import { MoveButtons } from "@/components/AdminList";
import { DeleteButton } from "@/components/AdminCourse";
import { getSession } from "@/lib/auth";

type L = { is_free: boolean; excerpt: string | null; slug?: string };

const toHant = OpenCC.Converter({ from: "cn", to: "tw" });
const LEVEL: Record<string, { en: string; es: string; zh: string }> = {
  "Mới bắt đầu": { en: "Beginner", es: "Principiante", zh: "初学者" },
  "Sơ cấp": { en: "Elementary", es: "Básico", zh: "初级" },
};

// Thẻ khoá học: ảnh bìa chữ, tên, mô tả ngắn, số bài.
// Mọi chữ trên thẻ có bản theo từng ngôn ngữ (area-i18n-*): trang mảng có nút chuyển ngữ hiện đúng bản đang chọn;
// trang không có nút (trang chủ, /posts, trang ngôn ngữ) hiện bản tiếng Việt (area-i18n-fallback).
export default async function CourseCard({ course, isMember }: { course: CourseGroup<L>; isMember: boolean; plainVietnamese?: boolean }) {
  const meta = SITE.courses[course.slug];
  const n = course.lessons.length;
  const cfg = await loadSiteConfig();
  // Admin: nút đổi ảnh bìa nằm trên thẻ (ngoài thẻ <a> để bấm không mở khoá).
  const isAdmin = !!(await getSession()).profile?.is_admin;
  const withButton = (card: React.ReactElement) => !isAdmin ? card : (
    <div className="card-admin" data-sort={course.slug}>
      {card}
      <CoverButton slug={course.slug} hasCover={!!cfg.courses?.[course.slug]?.image} onCard />
      <div className="card-move">
        <MoveButtons kind="course" />
        {course.courseNo !== null && <DeleteButton kind="course" id={course.slug} name={course.name} />}
      </div>
      {course.lessons.some((l) => (l as L & { published?: boolean }).published === false) && <span className="badge pending card-draft">Có bài nháp</span>}
    </div>
  );
  // Màu và ảnh bìa admin chọn ở /admin/bo-cuc đè lên màu tự sinh.
  const cover = { ...getCourseThemeStyle(course.slug), ...coverStyle(course.slug, cfg) };
  const cm = isMlArea(meta?.area) ? COURSE_ML[course.slug] : undefined;
  if (cm) {
    // Mảng đa ngôn ngữ (lib/ml.ts): tiếng Việt mặc định, đổi theo nút MlSwitch trên trang mảng.
    return withButton(
      <Link href={`/khoa/${course.slug}`} className="card course-card">
        <div className={`cover area-${meta?.area} course-theme`} style={cover}>
          <M f={cm.name} />
          <TierBadge free={course.lessons.every((l) => l.is_free)} className="course-badge" />
        </div>
        <div className="body">
          <b><M f={cm.name} /></b>
          <p className="muted"><M f={cm.subtitle} /></p>
          <small className="muted"><M f={join(course.lessons.every((l) => l.is_free) ? [lessonsN(n), cm.level, allFree] : [lessonsN(n), cm.level])} /></small>
        </div>
      </Link>
    );
  }
  const free = course.lessons.filter((l) => l.is_free).length;
  const name = courseNameForms(course.slug, course.name);
  const level = meta?.level;
  const lv = level ? LEVEL[level] : undefined;
  const freeVi = n > 0 && free === n ? " · Miễn phí" : free > 0 && !isMember ? ` · ${free} bài học thử` : "";

  const forms = {
    name: { ...name, hant: name.zh ? toHant(name.zh) : undefined },
    sub: {
      vi: meta?.subtitleVi ?? (meta?.area === "marketing" ? undefined : meta?.subtitle) ?? course.lessons[0]?.excerpt ?? "",
      en: meta?.subtitleEn ?? (meta?.area === "marketing" ? meta.subtitle : undefined),
      es: meta?.subtitleEs,
      zh: meta?.subtitleZh,
      hant: meta?.subtitleZh ? toHant(meta.subtitleZh) : undefined,
    },
    stats: {
      vi: `${n} bài${level ? ` · ${level}` : ""}${freeVi}`,
      en: `${n} lessons${level ? ` · ${meta?.levelEn ?? lv?.en ?? level}` : ""} · Free`,
      es: `${n} lecciones${level ? ` · ${lv?.es ?? level}` : ""} · Gratis`,
      zh: `${n} 篇课程 · ${lv?.zh ?? level ?? "初学者"} · 免费`,
      hant: toHant(`${n} 篇课程 · ${lv?.zh ?? level ?? "初学者"} · 免费`),
    },
  };
  // Bản "chính" của trang mảng: Tây Ban Nha hoặc Trung (giản thể). Trang mảng tiếng Anh dùng area-i18n-en.
  const mainKey = meta?.medium === "es" ? "es" : meta?.area === "duong-sinh" ? "zh" : null;
  const T = (f: { vi: string; en?: string; es?: string; zh?: string; hant?: string }) => (
    <>
      {f.en && <span className="area-i18n-en">{f.en}</span>}
      {mainKey && f[mainKey] && <span className="area-i18n-main">{f[mainKey]}</span>}
      {f.hant && <span className="area-i18n-hant">{f.hant}</span>}
      <span className="area-i18n-vi">{f.vi}</span>
      <span className="area-i18n-fallback">{f.vi}</span>
    </>
  );

  return withButton(
    <Link
      href={meta?.area === "pho-thong" && course.lessons[0]?.slug ? `/posts/${course.lessons[0].slug}` : `/khoa/${course.slug}`}
      className="card course-card"
    >
      <div className={`cover area-${meta?.area ?? "khac"} course-theme`} style={cover}>
        {T(forms.name)}
        <TierBadge free={n > 0 && free === n} className="course-badge" />
      </div>
      <div className="body">
        <b>{T(forms.name)}</b>
        <p className="muted">{T(forms.sub)}</p>
        <small className="muted">{T(forms.stats)}</small>
      </div>
    </Link>
  );
}
