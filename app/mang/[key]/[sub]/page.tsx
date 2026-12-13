import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CourseCard from "@/components/CourseCard";
import { AddTile } from "@/components/AdminList";
import { getSession } from "@/lib/auth";
import { groupByCourse } from "@/lib/course";
import { GRADES, GROUPS, groupOf, gradeFromSub, levelOf, ptCourseSlug, subjectsOf } from "@/lib/pho-thong";
import { AREAS, LANGS, SITE } from "@/lib/site";
import { byCourseOrder, courseHidden, courseLang } from "@/lib/site-config";
import { loadSiteConfig } from "@/lib/site-config-server";
import { fetchPostList } from "@/lib/fetch-all";
import MlSwitch from "@/components/MlSwitch";
import { M, MlBoot, MlFreeAlert } from "@/components/Ml";
import { freeModeNow } from "@/lib/free-mode";
import { AREA_ML, LANG_ML, UI, coursesN, join, lessonsN } from "@/lib/ml";

type P = { params: Promise<{ key: string; sub: string }> };

// Trang con của một mảng:
//   /mang/ngoai-ngu/<ngôn ngữ>  — các khoá của một ngôn ngữ
//   /mang/pho-thong/lop-<N>     — các môn của một lớp, chia theo khối Tự nhiên / Xã hội
function resolve(key: string, sub: string) {
  if (key === "ngoai-ngu") {
    const l = LANGS.find((x) => x.key === sub);
    return l ? { kind: "lang" as const, title: l.name, desc: l.desc, lang: l } : null;
  }
  if (key === "pho-thong") {
    const g = gradeFromSub(sub);
    if (!g) return null;
    const lv = levelOf(g);
    return {
      kind: "grade" as const,
      title: `Lớp ${g}`,
      desc: `${lv.name} (${lv.full}) · Tóm tắt kiến thức trọng tâm ${subjectsOf(g).length} môn lớp ${g} theo chương trình giáo dục phổ thông 2018. Miễn phí.`,
      grade: g,
    };
  }
  return null;
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { key, sub } = await params;
  const r = resolve(key, sub);
  return r ? { title: `${r.title} · ${SITE.name}`, description: r.desc } : {};
}

export default async function Sub({ params }: P) {
  const freeNow = await freeModeNow();
  const { key, sub } = await params;
  const r = resolve(key, sub);
  if (!r) notFound();
  const area = AREAS.find((a) => a.key === key)!;
  const { supabase, isMember, profile } = await getSession();
  const [posts, cfg] = await Promise.all([fetchPostList(supabase), loadSiteConfig()]);
  const all = groupByCourse(posts ?? []).filter((c) => !courseHidden(c.slug, cfg));

  if (r.kind === "grade") {
    const g = r.grade;
    const bySlug = new Map(all.map((c) => [c.slug, c]));
    const lv = levelOf(g);
    return (
      <>
        <section className={`course-hero area-hero area-${area.key}`}>
          <div className="wrap">
            <Link href={`/mang/${area.key}#${lv.key}`} className="crumb">← Mảng {area.name} · {lv.name}</Link>
            <h1>{r.title}</h1>
            <p className="sub">{r.desc}</p>
          </div>
        </section>
        <div className="wrap">
          <p className="row grade-nav">
            {GRADES.map((x) => (
              <Link key={x} href={`/mang/pho-thong/lop-${x}`} className={`btn ghost small${x === g ? " active" : ""}`}>
                Lớp {x}
              </Link>
            ))}
          </p>
          {GROUPS.map((grp) => {
            const subjects = subjectsOf(g).filter((m) => groupOf(m) === grp.key);
            if (!subjects.length) return null;
            return (
              <section key={grp.key} className={`subject-group group-${grp.key}`}>
                <h2>{grp.name}</h2>
                <div className="course-grid">
                  {subjects.map((m) => {
                    const c = bySlug.get(ptCourseSlug(m, g));
                    return c ? (
                      <CourseCard key={m} course={c} isMember={isMember} />
                    ) : (
                      <div key={m} className="card course-card soon">
                        <div className="cover area-pho-thong">{m} lớp {g}</div>
                        <div className="body">
                          <b>{m} lớp {g}</b>
                          <p className="muted">Sắp có.</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </>
    );
  }

  const l = r.lang;
  const lm = LANG_ML[l.key];
  const courses = all.filter((c) => courseLang(c.slug, cfg) === l.key).sort(byCourseOrder(cfg));
  const lessons = courses.reduce((n, c) => n + c.lessons.length, 0);
  return (
    <>
      <MlBoot />
      <section className={`course-hero area-hero area-${area.key} course-lang-${l.key}`}>
        <div className="wrap">
          <Link href={`/mang/${area.key}`} className="crumb">← <M f={AREA_ML["ngoai-ngu"].name} /></Link>
          <h1><M f={lm?.name ?? { vi: l.name }} /></h1>
          <MlSwitch />
          <p className="sub"><M f={lm?.desc ?? { vi: l.desc }} /></p>
          <p className="facts"><M f={join([coursesN(courses.length), lessonsN(lessons)])} /></p>
        </div>
      </section>
      <div className={`wrap area-ngoai-ngu course-lang-${l.key}`}>
        <h2><M f={UI.courses} /></h2>
        {!isMember && <MlFreeAlert free={freeNow} />}
        <div className="course-grid">
          {courses.map((c) => (
            <CourseCard key={c.slug} course={c} isMember={isMember} />
          ))}
          {profile?.is_admin && <AddTile target={{ kind: "course", area: area.key, lang: l.key }} />}
        </div>
        {!courses.length && <p className="muted"><M f={UI.noCoursesYet} /></p>}
        <p className="muted row" style={{ marginTop: 32, gap: 16 }}>
          <span><M f={UI.otherLangs} /></span>
          {LANGS.filter((o) => o.key !== l.key).map((o) => (
            <Link key={o.key} href={`/mang/ngoai-ngu/${o.key}`}>
              <b><M f={LANG_ML[o.key]?.name ?? { vi: o.name }} /> →</b>
            </Link>
          ))}
        </p>
      </div>
    </>
  );
}
