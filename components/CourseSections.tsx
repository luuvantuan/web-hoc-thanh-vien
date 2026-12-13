import CourseCard from "@/components/CourseCard";
import { AddTile } from "@/components/AdminList";
import { getSession } from "@/lib/auth";
import GradeTiles from "@/components/GradeTiles";
import LangTiles from "@/components/LangTiles";
import { SITE } from "@/lib/site";
import { byCourseOrder, courseArea, courseHidden, orderedAreas } from "@/lib/site-config";
import { loadSiteConfig } from "@/lib/site-config-server";
import type { CourseGroup } from "@/lib/course";

type L = { is_free: boolean; excerpt: string | null };

// Chia khoá học theo mảng (admin xếp ở /admin/bo-cuc, mặc định theo SITE.courses[slug].area). Khoá chưa gắn mảng xuống nhóm "Khác".
export default async function CourseSections({
  courses,
  isMember,
  heading = "h2",
  listCoursesInArea = false,
}: {
  courses: CourseGroup<L>[];
  isMember: boolean;
  heading?: "h2" | "h3";
  listCoursesInArea?: boolean;
}) {
  const H = heading;
  const cfg = await loadSiteConfig();
  const isAdmin = !!(await getSession()).profile?.is_admin;
  const shown = courses.filter((c) => !courseHidden(c.slug, cfg));
  const areas = orderedAreas(cfg);
  const allKeys = new Set(orderedAreas(cfg, true).map((a) => a.key));
  const sections = [
    ...areas.map((a) => ({
      ...a,
      list: shown.filter((c) => courseArea(c.slug, cfg) === a.key).sort(byCourseOrder(cfg)),
    })),
    {
      key: "khac",
      name: "Khác",
      desc: "",
      list: shown.filter((c) => { const k = courseArea(c.slug, cfg); return !k || !allKeys.has(k); }).sort(byCourseOrder(cfg)),
    },
  ].filter((s) => s.list.length);
  return (
    <>
      {sections.map((s) => (
        <section key={s.key} id={s.key}>
          <H style={{ marginBottom: 4 }}>{s.name}</H>
          {s.desc && <p className="muted" style={{ marginTop: 0 }}>{s.desc}</p>}
          {s.key === "pho-thong" && !listCoursesInArea ? (
            <GradeTiles
              available={
                new Set(
                  s.list.map((c) => {
                    const match = c.slug.match(/^pt-lop-(\d+)-/);
                    return match ? Number(match[1]) : SITE.courses[c.slug]?.grade ?? 0;
                  })
                )
              }
            />
          ) : s.key === "ngoai-ngu" ? (
            <LangTiles courses={s.list} />
          ) : (
            <div className="course-grid">
              {s.list.map((c) => (
                <CourseCard key={c.slug} course={c} isMember={isMember} plainVietnamese={listCoursesInArea} />
              ))}
              {isAdmin && s.key !== "khac" && s.key !== "pho-thong" && <AddTile target={{ kind: "course", area: s.key }} />}
            </div>
          )}
        </section>
      ))}
    </>
  );
}
