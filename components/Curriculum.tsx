import { Fragment } from "react";
import Link from "next/link";
import type { Lesson } from "@/lib/course";
import { MasteryDot } from "@/components/Mastery";
import { DoneTick } from "@/components/LessonDone";
import { COURSE_LESSON_TITLES } from "@/lib/course-lesson-titles";
import { SITE } from "@/lib/site";
import { isMlArea, UI, type Tx } from "@/lib/ml";
import ML_TITLES from "@/lib/ml-lesson-titles.json";
import { M } from "@/components/Ml";
import TierBadge from "@/components/TierBadge";
import { AddTile, MoveButtons } from "@/components/AdminList";
import { getSession } from "@/lib/auth";
import { ChapterStart, ChapterTools, DeleteButton } from "@/components/AdminCourse";
import { loadSiteConfig } from "@/lib/site-config-server";
import { groupByCourse } from "@/lib/course";

const mlTitles = ML_TITLES as Record<string, Tx>;

type L = Lesson<{ slug: string; is_free: boolean; has_video?: boolean; published?: boolean; title: string }>;

// Mục lục khoá học: dùng ở trang khoá và cột bên của trang bài học.
export default async function Curriculum({
  lessons,
  isMember,
  current,
  area,
  medium,
  courseSlug,
}: {
  lessons: L[];
  isMember: boolean;
  current?: string;
  area?: string;
  medium?: string;
  courseSlug?: string;
}) {
  const ml = isMlArea(area);
  const isAdmin = !!(await getSession()).profile?.is_admin;
  const course = groupByCourse(lessons)[0]?.slug;
  const chapters = (course && (await loadSiteConfig()).courses?.[course]?.chapters) || [];
  const chapterOf = (slug: string) => chapters.findIndex((c) => c.lessons.includes(slug));
  return (
    <ol className="curriculum">
      {lessons.map((l, n) => {
        const locked = !l.is_free && !isMember;
        const ch = chapterOf(l.slug);
        const head = ch >= 0 && (n === 0 || chapterOf(lessons[n - 1].slug) !== ch);
        return (
          <Fragment key={l.slug}>
          {head && (
            <li className="chapter">
              <b>{chapters[ch].title}</b>
              {isAdmin && course && <ChapterTools course={course} index={ch} title={chapters[ch].title} />}
            </li>
          )}
          <li className={`${l.slug === current ? "current" : ""}${isAdmin ? " adm" : ""}`} data-sort={l.slug}>
            <Link href={`/posts/${l.slug}`} prefetch={false}>
              <span className="icon">{locked ? "🔒" : l.has_video ? "▶" : "📄"}</span>
              <span className="t">
                {ml ? <M f={mlTitles[l.slug] ?? { vi: l.shortTitle }} /> : courseSlug && area === "marketing" ? (
                  <>
                    <span className="course-i18n-en">{l.shortTitle}</span>
                    <span className="course-i18n-vi">{COURSE_LESSON_TITLES[l.slug]?.vi ?? `Bài ${l.lessonNo ?? ""}`}</span>
                  </>
                ) : courseSlug && area === "gym-yoga" ? (
                  <>
                    <span className="course-i18n-en">{COURSE_LESSON_TITLES[l.slug]?.en ?? l.shortTitle}</span>
                    <span className="course-i18n-vi">{l.shortTitle}</span>
                  </>
                ) : courseSlug && medium === "es" ? (
                  <>
                    <span className="course-i18n-es">{l.shortTitle}</span>
                    <span className="course-i18n-en">{COURSE_LESSON_TITLES[l.slug]?.en ?? `Lesson ${l.lessonNo ?? ""}`}</span>
                    <span className="course-i18n-vi">{COURSE_LESSON_TITLES[l.slug]?.vi ?? `Bài ${l.lessonNo ?? ""}`}</span>
                  </>
                ) : courseSlug && area === "duong-sinh" ? (
                  <>
                    <span className="course-i18n-zh">{COURSE_LESSON_TITLES[l.slug]?.zh ?? l.shortTitle}</span>
                    <span className="course-i18n-hant" data-course-hant data-course-simplified={COURSE_LESSON_TITLES[l.slug]?.zh ?? l.shortTitle}>
                      {COURSE_LESSON_TITLES[l.slug]?.zh ?? l.shortTitle}
                    </span>
                    <span className="course-i18n-vi">{COURSE_LESSON_TITLES[l.slug]?.vi ?? `Bài ${l.lessonNo ?? ""}`}</span>
                  </>
                ) : l.shortTitle}
              </span>
              {!locked && <DoneTick slug={l.slug} />}
              {!locked && <MasteryDot slug={l.slug} />}
              {l.published === false && <span className="badge pending">Nháp</span>}
              <TierBadge free={l.is_free} />
            </Link>
            {isAdmin && (
              <span className="move-btns">
                <MoveButtons kind="lesson" upDown />
                <ChapterStart slug={l.slug} />
                <DeleteButton kind="lesson" id={l.slug} name={l.shortTitle} />
              </span>
            )}
          </li>
          </Fragment>
        );
      })}
      {isAdmin && lessons[0] && <li className="add-li"><AddTile target={{ kind: "lesson", lesson: lessons[0].slug }} /></li>}
    </ol>
  );
}
