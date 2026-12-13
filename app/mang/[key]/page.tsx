import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CourseCard from "@/components/CourseCard";
import { AddTile } from "@/components/AdminList";
import GradeTiles from "@/components/GradeTiles";
import LangTiles from "@/components/LangTiles";
import { getSession } from "@/lib/auth";
import { groupByCourse } from "@/lib/course";
import { AREAS, SITE } from "@/lib/site";
import { byCourseOrder, courseArea, courseHidden, orderedAreas, type AreaView } from "@/lib/site-config";
import { loadSiteConfig } from "@/lib/site-config-server";
import { fetchPostList } from "@/lib/fetch-all";
import AreaIntroSwitch from "@/components/AreaIntroSwitch";
import MlSwitch from "@/components/MlSwitch";
import { M, MlBoot, MlFreeAlert } from "@/components/Ml";
import { AREA_ML, AREA_NAME_ML, UI, coursesN, forWho, join, lessonsN } from "@/lib/ml";
import { freeModeNow } from "@/lib/free-mode";

const findArea = (key: string) => AREAS.find((a) => a.key === key);

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  const key = (await params).key;
  const area = orderedAreas(await loadSiteConfig()).find((a) => a.key === key);
  return area ? { title: `${area.name} · ${SITE.name}`, description: area.desc } : {};
}

// Trang một mảng học: giới thiệu mảng + các khoá thuộc mảng.
export default async function Area({ params }: { params: Promise<{ key: string }> }) {
  const freeNow = await freeModeNow();
  const key = (await params).key;
  // Bố cục admin chọn ở /admin/bo-cuc: mảng ẩn thì không mở được, tên và thứ tự theo admin.
  const cfg = await loadSiteConfig();
  const shownAreas = orderedAreas(cfg);
  const view = shownAreas.find((a) => a.key === key);
  if (!view) notFound();
  const { supabase, isMember, profile } = await getSession();
  const isAdmin = !!profile?.is_admin;
  const posts = await fetchPostList(supabase);
  const courses = groupByCourse(posts ?? []).filter((c) => courseArea(c.slug, cfg) === key && !courseHidden(c.slug, cfg)).sort(byCourseOrder(cfg));
  const lessons = courses.reduce((n, c) => n + c.lessons.length, 0);
  const others = shownAreas.filter((a) => a.key !== key);
  const area = findArea(key);
  if (!area) return <CustomArea freeNow={freeNow} area={view} courses={courses} lessons={lessons} others={others} isMember={isMember} isAdmin={isAdmin} />;
  const renamed = !!cfg.areas?.[key]?.name;
  const heroHue = view.hue !== undefined ? { style: { "--area-hue": view.hue } as React.CSSProperties, "data-hue": "" } : {};

  // Mảng đa ngôn ngữ (lib/ml.ts): tiếng Việt chính + English, 简体, 繁體, Español qua nút chuyển ngữ.
  const ml = AREA_ML[area.key];
  if (ml) {
    return (
      <>
        <MlBoot />
        <section className={`course-hero area-hero area-${area.key}`} {...heroHue}>
          <div className="wrap">
            <Link href="/#chon-mang" className="crumb"><M f={UI.chooseOtherArea} /></Link>
            <h1><M f={renamed ? { ...ml.name, vi: view.name } : ml.name} /></h1>
            <MlSwitch />
            <p className="sub"><M f={ml.desc} /></p>
            <p className="facts"><M f={join([coursesN(courses.length), lessonsN(lessons), forWho(ml.who)])} /></p>
          </div>
        </section>
        <div className="wrap">
          <h2><M f={UI.learnTitle} /></h2>
          <ul className="check two-col">
            {ml.points.map((p) => <li key={p.vi}><M f={p} /></li>)}
          </ul>
        </div>
        <div className="wrap">
          <h2><M f={area.key === "ngoai-ngu" ? UI.chooseLang : UI.courses} /></h2>
          {!isMember && <MlFreeAlert free={freeNow} />}
          {area.key === "ngoai-ngu" ? (
            <LangTiles courses={courses} />
          ) : (
            <>
              <div className="course-grid">
                {courses.map((c) => <CourseCard key={c.slug} course={c} isMember={isMember} />)}
                {isAdmin && <AddTile target={{ kind: "course", area: key }} />}
              </div>
              {!courses.length && <p className="muted"><M f={UI.noCourses} /></p>}
            </>
          )}
          <p className="muted row" style={{ marginTop: 32, gap: 16 }}>
            <span><M f={UI.wantMore} /></span>
            {others.map((o) => (
              <Link key={o.key} href={`/mang/${o.key}`}><b><M f={cfg.areas?.[o.key]?.name ? { ...(AREA_NAME_ML[o.key] ?? {}), vi: o.name } : AREA_NAME_ML[o.key] ?? { vi: o.name }} /> →</b></Link>
            ))}
          </p>
        </div>
      </>
    );
  }
  // Mảng có nút chuyển Anh – Việt: Marketing (mặc định tiếng Anh), Gym & Yoga (mặc định tiếng Việt).
  const enVi = area.key === "marketing" || area.key === "gym-yoga";
  // Bản tiếng Anh của phần giới thiệu mảng (AREAS[].main). Mảng không có thì không hiện nút chuyển ngôn ngữ.
  const main = "main" in area ? area.main : undefined;
  const hasLanguageSwitch = (enVi || area.key === "duong-sinh") && !!main;
  const localizedAreaNames: Record<string, { es: string; zh: string; hant: string; en: string }> = {
    "pho-thong": { es: "Educación general", zh: "普通教育", hant: "普通教育", en: "General Education" },
    "ngoai-ngu": { es: "Idiomas", zh: "外语", hant: "外語", en: "Languages" },
    marketing: { es: "Marketing y marca personal", zh: "市场营销与个人品牌", hant: "市場營銷與個人品牌", en: "Marketing & Personal Branding" },
    "duong-sinh": { es: "Bienestar y medicina tradicional china", zh: "养生与中医", hant: "養生與中醫", en: "Wellness & Traditional Chinese Medicine" },
    "gym-yoga": { es: "Gimnasio y yoga", zh: "健身与瑜伽", hant: "健身與瑜伽", en: "Gym & Yoga" },
    "tu-duy-ky-nang-song": { es: "Pensamiento y habilidades para la vida", zh: "思维与生活技能", hant: "思維與生活技能", en: "Thinking & Life Skills" },
  };

  return (
    <>
      <section className={`course-hero area-hero area-${area.key}`} {...heroHue}>
        <div className="wrap">
          <Link href="/#chon-mang" className="crumb">
            {hasLanguageSwitch ? (
              <>
                {!enVi && <span className="area-i18n-main">{area.key === "duong-sinh" ? "← 继续探索其他领域" : "← Explorar otras áreas"}</span>}
                {area.key === "duong-sinh" && <span className="area-i18n-hant">← 繼續探索其他領域</span>}
                <span className="area-i18n-en">← Choose another area</span>
                <span className="area-i18n-vi">← Chọn mảng khác</span>
              </>
            ) : "← Chọn mảng khác"}
          </Link>
          {hasLanguageSwitch ? (
            <AreaIntroSwitch
              medium={enVi ? "en" : "zh"}
              viFirst={area.key === "gym-yoga"}
              copy={{
                name: view.name,
                desc: view.desc,
                who: area.who,
                points: area.points,
                mainName: main?.name ?? "",
                mainDesc: main?.desc ?? "",
                mainWho: main?.who ?? "",
                mainPoints: main?.points ?? [],
              }}
              courseCount={courses.length}
              lessonCount={lessons}
            />
          ) : (
            <>
              <h1>{view.name}</h1>
              <p className="sub">{view.desc}</p>
              <p className="facts">{area.key === "pho-thong" ? `3 cấp · 12 lớp · ${lessons} bài` : `${courses.length} khoá · ${lessons} bài`} · Dành cho: {area.who}</p>
            </>
          )}
        </div>
      </section>

      {!hasLanguageSwitch && (
        <div className="wrap">
          <h2>Bạn sẽ học được gì</h2>
          <ul className="check two-col">
            {area.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="wrap">
        <h2>
          {enVi ? (
            <>
              <span className="area-i18n-en">Courses</span>
              <span className="area-i18n-vi">Các khoá học</span>
            </>
          ) : area.key === "duong-sinh" ? (
            <>
              <span className="area-i18n-main">课程</span>
              <span className="area-i18n-hant">課程</span>
              <span className="area-i18n-vi">Các khoá học</span>
            </>
          ) : area.key === "pho-thong" ? "Chọn lớp" : area.key === "ngoai-ngu" ? "Bạn muốn học ngôn ngữ nào?" : "Các khoá học"}
        </h2>
        {area.key === "pho-thong" ? (
          <Link href="/luyen-thi" className="card lt-banner">🎯 <b>Luyện thi tốt nghiệp THPT, đánh giá năng lực, vào lớp 10</b> — kho đề có lời giải chi tiết, sổ tay công thức →</Link>
        ) : null}
        {area.key === "pho-thong" ? (
          <div className="alert ok">Toàn bộ mảng Phổ thông <b>miễn phí</b>. <Link href="/register"><b>Đăng ký thành viên</b></Link> để vào học.</div>
        ) : !isMember && (
          <div className={freeNow ? "alert ok" : "alert"}>
            {enVi ? (
              <>
                <span className="area-i18n-en">{freeNow ? <>All courses are <b>free</b> — <Link href="/register">register for a free account</Link> to start learning.</> : <>Choose a course and <Link href="/register">create a free account</Link>.</>}</span>
                <span className="area-i18n-vi">{freeNow ? <>Toàn bộ khoá học <b>đang miễn phí</b> — chỉ cần <Link href="/register">đăng ký thành viên</Link> là học được.</> : <>Mỗi khoá có bài học thử miễn phí. <Link href="/#gia"><b>Xem các gói thành viên →</b></Link></>}</span>
              </>
            ) : area.key === "duong-sinh" ? (
              <>
                <span className="area-i18n-main">{freeNow ? <>全部课程均为<b>免费</b>。请<Link href="/register">注册免费账号</Link>开始学习。</> : <>请选择课程并<Link href="/register">注册免费账号</Link>。</>}</span>
                <span className="area-i18n-hant">{freeNow ? <>全部課程均為<b>免費</b>。請<Link href="/register">註冊免費帳號</Link>開始學習。</> : <>請選擇課程並<Link href="/register">註冊免費帳號</Link>。</>}</span>
                <span className="area-i18n-vi">{freeNow ? <>Toàn bộ khoá học <b>đang miễn phí</b> — chỉ cần <Link href="/register">đăng ký thành viên</Link> là học được.</> : <>Mỗi khoá có bài học thử miễn phí. <Link href="/#gia"><b>Xem các gói thành viên →</b></Link></>}</span>
              </>
            ) : freeNow ? (
              <>Toàn bộ khoá học <b>đang miễn phí</b> — chỉ cần <Link href="/register">đăng ký thành viên</Link> là học được.</>
            ) : (
              <>Mỗi khoá có bài học thử miễn phí. <Link href="/#gia"><b>Xem các gói thành viên →</b></Link></>
            )}
          </div>
        )}
        {area.key === "pho-thong" ? (
          <GradeTiles available={new Set(courses.map((c) => SITE.courses[c.slug]?.grade ?? 0))} />
        ) : area.key === "ngoai-ngu" ? (
          <LangTiles courses={courses} />
        ) : (
          <div className="course-grid">
            {courses.map((c) => (
              <CourseCard key={c.slug} course={c} isMember={isMember} />
            ))}
            {isAdmin && <AddTile target={{ kind: "course", area: key }} />}
          </div>
        )}
        {!courses.length && (
          <p className="muted">
            {hasLanguageSwitch ? (
              <>
                {!enVi && <span className="area-i18n-main">{area.key === "duong-sinh" ? "这个领域还没有课程。" : "Todavía no hay cursos en esta área."}</span>}
                {area.key === "duong-sinh" && <span className="area-i18n-hant">這個領域還沒有課程。</span>}
                <span className="area-i18n-en">There are no courses in this area yet.</span>
                <span className="area-i18n-vi">Mảng này chưa có khoá học nào.</span>
              </>
            ) : "Mảng này chưa có khoá học nào."}
          </p>
        )}

        {hasLanguageSwitch && others.length > 0 && (
          <p className="muted row" style={{ marginTop: 32, gap: 16 }}>
            {!enVi && <span className="area-i18n-main">{area.key === "duong-sinh" ? "想了解更多吗？" : "¿Quieres aprender más?"}</span>}
            {area.key === "duong-sinh" && <span className="area-i18n-hant">想了解更多嗎？</span>}
            <span className="area-i18n-en">Want to learn more?</span>
            <span className="area-i18n-vi">Muốn học thêm?</span>
            {others.map((o) => (
              <Link key={o.key} href={`/mang/${o.key}`}>
                <b>
                  {!enVi && <span className="area-i18n-main">{area.key === "duong-sinh" ? localizedAreaNames[o.key]?.zh ?? o.name : localizedAreaNames[o.key]?.es ?? o.name} →</span>}
                  {area.key === "duong-sinh" && <span className="area-i18n-hant">{localizedAreaNames[o.key]?.hant ?? o.name} →</span>}
                  <span className="area-i18n-en">{localizedAreaNames[o.key]?.en ?? o.name} →</span>
                  <span className="area-i18n-vi">Mảng {o.name} →</span>
                </b>
              </Link>
            ))}
          </p>
        )}
      </div>
    </>
  );
}

// Mảng admin thêm ở /admin/bo-cuc: trang đơn giản bằng tiếng Việt.
function CustomArea({ area, courses, lessons, others, isMember, freeNow, isAdmin }: {
  freeNow: boolean;
  isAdmin: boolean;
  area: AreaView;
  courses: Awaited<ReturnType<typeof groupByCourse<{ title: string; is_free: boolean; excerpt: string | null; slug: string }>>>;
  lessons: number;
  others: AreaView[];
  isMember: boolean;
}) {
  return (
    <>
      <section className={`course-hero area-hero area-${area.key}`} {...(area.hue !== undefined ? { style: { "--area-hue": area.hue } as React.CSSProperties, "data-hue": "" } : {})}>
        <div className="wrap">
          <Link href="/#chon-mang" className="crumb">← Chọn mảng khác</Link>
          <h1>{area.name}</h1>
          {area.desc && <p className="sub">{area.desc}</p>}
          <p className="facts">{courses.length} khoá · {lessons} bài</p>
        </div>
      </section>
      <div className="wrap">
        <h2>Các khoá học</h2>
        {!isMember && (
          <div className={freeNow ? "alert ok" : "alert"}>
            {freeNow
              ? <>Toàn bộ khoá học <b>đang miễn phí</b> — chỉ cần <Link href="/register">đăng ký thành viên</Link> là học được.</>
              : <>Mỗi khoá có bài học thử miễn phí. <Link href="/#gia"><b>Xem các gói thành viên →</b></Link></>}
          </div>
        )}
        <div className="course-grid">
          {courses.map((c) => <CourseCard key={c.slug} course={c} isMember={isMember} />)}
          {isAdmin && <AddTile target={{ kind: "course", area: area.key }} />}
        </div>
        {!courses.length && <p className="muted">Mảng này chưa có khoá học nào.</p>}
        {others.length > 0 && (
          <p className="muted row" style={{ marginTop: 32, gap: 16 }}>
            <span>Muốn học thêm?</span>
            {others.map((o) => <Link key={o.key} href={`/mang/${o.key}`}><b>Mảng {o.name} →</b></Link>)}
          </p>
        )}
      </div>
    </>
  );
}
