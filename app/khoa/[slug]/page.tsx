import type { Metadata } from "next";
import Link from "next/link";
import ShareBar from "@/components/ShareBar";
import { notFound } from "next/navigation";
import Curriculum from "@/components/Curriculum";
import { getSession } from "@/lib/auth";
import { groupByCourse } from "@/lib/course";
import { AREAS, LANGS, SITE } from "@/lib/site";
import { fetchPostList } from "@/lib/fetch-all";
import DanhGiaLink from "@/components/DanhGiaLink";
import { MasterySummary } from "@/components/Mastery";
import { DoneProgress } from "@/components/LessonDone";
import CourseIntroSwitch from "@/components/CourseIntroSwitch";
import EnglishCourseIntro from "@/components/EnglishCourseIntro";
import ChineseCourseIntro from "@/components/ChineseCourseIntro";
import { CourseLanguageProvider, type CourseMedium } from "@/components/CourseLanguage";
import { getCourseThemeStyle } from "@/lib/course-theme";
import { coverStyle } from "@/lib/site-config";
import { loadSiteConfig } from "@/lib/site-config-server";
import MlSwitch from "@/components/MlSwitch";
import { M, MlBoot } from "@/components/Ml";
import { AREA_ML, COURSE_ML, LANG_ML, UI, authorLine, allFree, join, lessonsN } from "@/lib/ml";
import TierBadge from "@/components/TierBadge";
import { lessonHtml } from "@/lib/video";
import CoverButton from "@/components/CoverButton";
import IntroEditor from "@/components/IntroEditor";
import { OWNER } from "@/lib/owner";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const course = groupByCourse(await fetchPostList()).find((c) => c.slug === slug);
  if (!course) return {};
  const description = SITE.courses[slug]?.subtitle ?? `${course.lessons.length} bài học miễn phí trên ${SITE.name}.`;
  return {
    title: `${course.name} · ${SITE.name}`,
    description,
    openGraph: { siteName: SITE.name, locale: "vi_VN", type: "website", title: course.name, description, url: `/khoa/${slug}` },
  };
}

// Cấp 2: trang giới thiệu khoá — học được gì + nội dung khoá.
export default async function Course({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { supabase, user, profile, isMember } = await getSession();
  const posts = await fetchPostList(supabase);
  const course = groupByCourse(posts ?? []).find((c) => c.slug === slug);
  if (!course) notFound();
  const meta = SITE.courses[slug];
  const courseAreaKey = meta?.area ?? (meta?.grade ? "pho-thong" : undefined);
  const cfg = await loadSiteConfig();
  // Màu admin chọn ở /admin/bo-cuc (chỉ màu, ảnh bìa chỉ hiện trên thẻ khoá).
  const heroHue = coverStyle(slug, cfg)["--course-hue"];
  const heroStyle = heroHue === undefined ? getCourseThemeStyle(slug) : { ...getCourseThemeStyle(slug), "--course-hue": Number(heroHue) };
  // Ảnh bìa admin chọn cho khoá hiện làm nền đầu trang; phần giới thiệu thêm (chữ, ảnh, video) do admin viết.
  const hasCover = !!cfg.courses?.[slug]?.image;
  const coverProps = hasCover ? { ...heroStyle, ...coverStyle(slug, cfg) } : heroStyle;
  const intro = cfg.courses?.[slug]?.intro;
  const introCard = (
    <>
      {intro && <div className="card prose" style={{ marginTop: 32 }} dangerouslySetInnerHTML={{ __html: lessonHtml(intro) }} />}
      {profile?.is_admin && <IntroEditor slug={slug} intro={intro ?? ""} />}
    </>
  );
  const coverButton = profile?.is_admin ? <CoverButton slug={slug} hasCover={hasCover} /> : null;
  const area = AREAS.find((a) => a.key === (cfg.courses?.[slug]?.area ?? meta?.area));
  const lang = LANGS.find((l) => l.key === meta?.lang);
  const first = course.lessons.find((l) => l.is_free || isMember) ?? course.lessons[0];
  // Chữ trên trang theo nút "Miễn phí / Chỉ thành viên" từng bài ở /admin/bo-cuc, không theo SITE.freeMode.
  const freeN = course.lessons.filter((l) => l.is_free).length;
  const courseFree = freeN === course.lessons.length;
  const freeVi = courseFree ? "miễn phí toàn bộ" : freeN ? `${freeN} bài học thử miễn phí` : "chỉ dành cho thành viên";
  const freeEn = courseFree ? "all free" : freeN ? `${freeN} free lessons` : "members only";
  const freeEs = courseFree ? "Todas gratis" : freeN ? `${freeN} gratis` : "solo para miembros";
  // Mảng đa ngôn ngữ (lib/ml.ts): tiếng Việt chính + English, 简体, 繁體, Español qua nút chuyển ngữ.
  const cml = COURSE_ML[slug];
  const aml = meta?.area ? AREA_ML[meta.area] : undefined;
  if (cml && aml) {
    return (
      <>
        <MlBoot />
        <section className={`course-hero course-theme area-hero area-${courseAreaKey}${hasCover ? " has-cover" : ""}`} style={coverProps}>
          {coverButton}
          <div className="wrap">
            <Link href={`/mang/${meta!.area}`} className="crumb"><M f={aml.name} /></Link>
            {lang && LANG_ML[lang.key] && (
              <> · <Link href={`/mang/${meta!.area}/${lang.key}`} className="crumb"><M f={LANG_ML[lang.key].name} /></Link></>
            )}
            <p className="course-tier"><TierBadge free={courseFree} /></p>
            <h1><M f={cml.name} /></h1>
            <MlSwitch />
            <p className="sub"><M f={cml.subtitle} /></p>
            <p className="facts"><M f={join([lessonsN(course.lessons.length), cml.level, authorLine])} /></p>
            <div className="row">
              <Link href={`/posts/${first.slug}`} className="btn"><M f={UI.start} /></Link>
              {user && <Link href={`/ke-hoach/${slug}`} className="btn ghost light"><M f={UI.plan} /></Link>}
              {!isMember && !courseFree && (
                <Link href={user ? "/account" : `/register?next=${encodeURIComponent("/#gia")}`} className="btn ghost light"><M f={UI.unlock} /></Link>
              )}
            </div>
          </div>
        </section>
        <div className="wrap">
          <ShareBar path={`/khoa/${slug}`} mlLabel={{ vi: "Chia sẻ khoá học này với bạn bè:", en: "Share this course with friends:", zh: "把这门课程分享给朋友：", hant: "把這門課程分享給朋友：", es: "Comparte este curso con tus amigos:" }} />
        </div>
        <div className="wrap narrow">
          {introCard}
          <div className="card" style={{ marginTop: 32 }}>
            <h2 style={{ marginTop: 0 }}><M f={UI.learnTitle} /></h2>
            <ul className="check two-col">
              {cml.learn.map((x) => <li key={x.vi}><M f={x} /></li>)}
            </ul>
          </div>
          <h2><M f={UI.curriculum} /></h2>
          <p className="muted"><M f={join([lessonsN(course.lessons.length), allFree])} /></p>
          <DoneProgress slugs={course.lessons.map((l) => l.slug)} />
          <MasterySummary course={slug} slugs={course.lessons.map((l) => l.slug)} />
          <Curriculum lessons={course.lessons} isMember={isMember} area={meta?.area} courseSlug={slug} />
        </div>
      </>
    );
  }
  // Gym & Yoga: khoá tiếng Việt có bản tiếng Anh — dùng chung cơ chế Anh/Việt với Marketing nhưng mặc định tiếng Việt.
  const gym = meta?.area === "gym-yoga";
  const enVi = meta?.area === "marketing" || gym;
  const courseMedium: CourseMedium | null = enVi ? "en"
    : meta?.medium === "es" ? "es"
    : meta?.area === "duong-sinh" ? "zh" : null;

  return (
    <CourseLanguageProvider key={slug} medium={courseMedium} initialView={gym ? "vi" : undefined}>
    <>
      <section className={`course-hero course-theme${courseAreaKey ? ` area-hero area-${courseAreaKey}` : ""}${hasCover ? " has-cover" : ""}`} style={coverProps}>
          {coverButton}
        <div className="wrap">
          <Link href={area ? `/mang/${area.key}` : "/posts"} className="crumb">
            {area?.key === "marketing" ? (
              <>
                <span className="course-i18n-en">Marketing & Personal Branding</span>
                <span className="course-i18n-vi">Marketing & thương hiệu</span>
              </>
            ) : gym ? (
              <>
                <span className="course-i18n-en">Gym & Yoga</span>
                <span className="course-i18n-vi">Mảng Gym & Yoga</span>
              </>
            ) : meta?.medium === "es" ? (
              <>
                <span className="course-i18n-es">Idiomas</span>
                <span className="course-i18n-en">Languages</span>
                <span className="course-i18n-vi">Mảng Ngoại ngữ</span>
              </>
            ) : area?.key === "duong-sinh" ? (
              <>
                <span className="course-i18n-zh">养生与中医</span>
                <span className="course-i18n-hant">養生與中醫</span>
                <span className="course-i18n-vi">Dưỡng sinh & Đông y</span>
              </>
            ) : area ? `Mảng ${area.name}` : "Khoá học"}
          </Link>
          {area && meta?.grade && <> · <Link href={`/mang/${area.key}/lop-${meta.grade}`} className="crumb">Lớp {meta.grade}</Link></>}
          {area && lang && <> · <Link href={`/mang/${area.key}/${lang.key}`} className="crumb">{meta?.medium === "es" ? (
            <>
              <span className="course-i18n-es">Español</span>
              <span className="course-i18n-en">Spanish</span>
              <span className="course-i18n-vi">{lang.name}</span>
            </>
          ) : lang.name}</Link></>}
          <p className="course-tier"><TierBadge free={courseFree} /></p>
          {!enVi && meta?.medium !== "es" && meta?.area !== "duong-sinh" && <h1>{course.name}</h1>}
          {meta?.area === "duong-sinh" && meta.learnZh ? (
            <ChineseCourseIntro
              courseName={{
                "dong-y-can-ban": "中医基础",
                "duong-sinh-moi-ngay": "每日养生",
                "khi-cong-co-ban-bat-doan-cam": "气功基础：八段锦",
              }[slug] ?? course.name}
              courseNameVi={course.name}
              subtitle={meta.subtitleZh ?? meta.subtitle}
              subtitleVi={meta.subtitleVi ?? meta.subtitle}
              learn={meta.learnZh}
              learnVi={meta.learn}
              startHref={`/posts/${first.slug}`}
              factsVi={`${course.lessons.length} bài · Mới bắt đầu · Người soạn: ${OWNER.short}`}
            />
          ) : meta?.medium === "es" ? (
            <CourseIntroSwitch
              courseName={course.name}
              courseNameEs={({
                "geografia-del-mundo-hispanohablante": "Geografía del mundo hispanohablante",
                "historia-de-los-pueblos-hispanohablantes": "Historia de los pueblos hispanohablantes",
                "literatura-y-cultura-hispanohablantes": "Literatura y cultura hispanohablantes",
              }[slug] ?? course.name)}
              courseNameEn={({
                "geografia-del-mundo-hispanohablante": "Geography of the Spanish-Speaking World",
                "historia-de-los-pueblos-hispanohablantes": "History of Spanish-Speaking Peoples",
                "literatura-y-cultura-hispanohablantes": "Literature and Culture of the Spanish-Speaking World",
              }[slug] ?? "Exploring the Spanish-Speaking World")}
              courseNameVi={({
                "geografia-del-mundo-hispanohablante": "Địa lí thế giới Tây Ban Nha",
                "historia-de-los-pueblos-hispanohablantes": "Lịch sử các dân tộc nói tiếng Tây Ban Nha",
                "literatura-y-cultura-hispanohablantes": "Văn học và văn hoá Tây Ban Nha",
              }[slug] ?? "Khám phá thế giới Tây Ban Nha")}
              subtitle={meta.subtitle}
              subtitleEs={meta.subtitleEs ?? meta.subtitle}
              subtitleEn={meta.subtitleEn ?? meta.subtitle}
              factsEs={`${course.lessons.length} lecciones · Nivel: A2–B1 · Profesor: ${OWNER.short}`}
              factsEn={`${course.lessons.length} lessons · Level: A2–B1 · Instructor: ${OWNER.shortAscii}`}
              factsVi={`${course.lessons.length} bài · Trình độ: A2–B1 · Người soạn: ${OWNER.short}`}
              learnEs={slug === "geografia-del-mundo-hispanohablante"
                ? ["El mundo hispanohablante en el mapa", "La geografía de España", "Los Andes, la Amazonia y Patagonia"]
                : slug === "historia-de-los-pueblos-hispanohablantes"
                  ? ["Mayas, aztecas e incas", "Al-Ándalus y 1492", "Las independencias y sus protagonistas"]
                  : ["Don Quijote y Cervantes", "Poesía hispanoamericana", "El boom y el realismo mágico", "Fiestas y patrimonio"]}
              learnEn={slug === "geografia-del-mundo-hispanohablante"
                ? ["The Spanish-speaking world on the map", "The geography of Spain", "The Andes, the Amazon and Patagonia"]
                : slug === "historia-de-los-pueblos-hispanohablantes"
                  ? ["The Maya, Aztec and Inca civilizations", "Al-Andalus and 1492", "Independence movements and their leaders"]
                  : ["Don Quixote and Cervantes", "Hispanic American poetry", "The literary boom and magical realism", "Festivals and heritage"]}
              learnVi={slug === "geografia-del-mundo-hispanohablante"
                ? ["Thế giới nói tiếng Tây Ban Nha trên bản đồ", "Địa lí Tây Ban Nha", "Andes, Amazon và Patagonia"]
                : slug === "historia-de-los-pueblos-hispanohablantes"
                  ? ["Maya, Aztec và Inca", "Al-Ándalus và năm 1492", "Các cuộc độc lập và nhân vật lịch sử"]
                  : ["Don Quijote và Cervantes", "Thơ văn Mỹ Latin", "Cơn boom văn học và hiện thực huyền ảo", "Lễ hội và di sản"]}
              startHref={`/posts/${first.slug}`}
            />
          ) : gym && meta.learnEn ? (
            <EnglishCourseIntro
              courseName={meta.nameEn ?? course.name}
              courseNameVi={course.name}
              subtitle={meta.subtitleEn ?? meta.subtitle}
              subtitleVi={meta.subtitle}
              learn={meta.learnEn}
              learnVi={meta.learn}
              viFirst
            />
          ) : meta?.area === "marketing" && meta.learnEn ? (
            <EnglishCourseIntro
              courseName={{
                "marketing-tu-con-so-0": "Marketing from Zero",
                "thuong-hieu-ca-nhan-cho-nguoi-moi": "Personal Branding for Beginners",
                "viet-noi-dung-khien-nguoi-ta-dung-lai": "Writing Content That Stops the Scroll",
                "mo-dau-video-hap-dan": "Opening Videos That Hook",
                "edit-video-capcut-co-ban": "Basic CapCut Video Editing",
                "ban-hang-online-cho-shop-nho": "Selling Online for Small Shops",
              }[slug] ?? course.name}
              courseNameVi={course.name}
              subtitle={meta.subtitle}
              subtitleVi={meta.subtitleVi ?? meta.subtitle}
              learn={meta.learnEn}
              learnVi={meta.learn}
            />
          ) : meta && meta.subtitleEs && meta.subtitleEn ? (
            <CourseIntroSwitch subtitle={meta.subtitle} subtitleEs={meta.subtitleEs} subtitleEn={meta.subtitleEn} />
          ) : meta ? (
            <p className="sub">{meta.subtitle}</p>
          ) : null}
          {enVi ? (
            <p className="facts">
              <span className="course-i18n-en">{course.lessons.length} lessons · {meta?.levelEn ?? "Beginner"} · Instructor: {OWNER.shortAscii}</span>
              <span className="course-i18n-vi">{course.lessons.length} bài · {meta?.level ?? "Mới bắt đầu"} · Người soạn: {OWNER.short}</span>
            </p>
          ) : meta?.medium !== "es" && meta?.area !== "duong-sinh" && (
            <p className="facts">
              {`${course.lessons.length} bài${meta ? ` · Trình độ: ${meta.level}` : ""} · Người soạn: ${OWNER.short}`}
            </p>
          )}
          <div className="row">
            {meta?.medium !== "es" && meta?.area !== "duong-sinh" && (
              <Link href={`/posts/${first.slug}`} className="btn">
                {enVi ? (
                  <>
                    <span className="course-i18n-en">Start learning</span>
                    <span className="course-i18n-vi">Vào học</span>
                  </>
                ) : isMember || courseFree ? "Vào học" : first.is_free ? "Học thử miễn phí" : "Xem bài đầu"}
              </Link>
            )}
            {meta?.grade && user && <DanhGiaLink course={slug} className="btn ghost light" />}
            {user && (
              <Link href={`/ke-hoach/${slug}`} className="btn ghost light">
                {meta?.area === "duong-sinh" ? (
                  <>
                    <span className="course-i18n-zh">📅 制定学习计划</span>
                    <span className="course-i18n-hant">📅 制定學習計劃</span>
                    <span className="course-i18n-vi">📅 Lập kế hoạch học</span>
                  </>
                ) : enVi ? (
                  <>
                    <span className="course-i18n-en">📅 Study plan</span>
                    <span className="course-i18n-vi">📅 Lập kế hoạch học</span>
                  </>
                ) : meta?.medium === "es" ? (
                  <>
                    <span className="course-i18n-es">📅 Plan de estudio</span>
                    <span className="course-i18n-en">📅 Study plan</span>
                    <span className="course-i18n-vi">📅 Lập kế hoạch học</span>
                  </>
                ) : "📅 Lập kế hoạch học"}
              </Link>
            )}
            {!isMember && !courseFree && (
              <Link href={user ? "/account" : `/register?next=${encodeURIComponent("/#gia")}`} className="btn ghost light">
                {enVi ? (
                  <>
                    <span className="course-i18n-en">Unlock all courses</span>
                    <span className="course-i18n-vi">Mở khoá toàn bộ</span>
                  </>
                ) : meta?.medium === "es" ? (
                  <>
                    <span className="course-i18n-es">Desbloquear todos los cursos</span>
                    <span className="course-i18n-en">Unlock all courses</span>
                    <span className="course-i18n-vi">Mở khoá toàn bộ</span>
                  </>
                ) : meta?.area === "duong-sinh" ? (
                  <>
                    <span className="course-i18n-zh">解锁全部课程</span>
                    <span className="course-i18n-hant">解鎖全部課程</span>
                    <span className="course-i18n-vi">Mở khoá toàn bộ</span>
                  </>
                ) : "Mở khoá toàn bộ"}
              </Link>
            )}
          </div>
        </div>
      </section>
      <div className="wrap">
        <ShareBar
          path={`/khoa/${slug}`}
          label={meta?.area === "duong-sinh" ? "分享这门课程给朋友：" : meta?.area === "marketing" ? "Share this course with friends:" : meta?.medium === "es" ? "Comparte este curso con tus amigos:" : "Giới thiệu khoá này cho bạn bè"}
          localizedLabel={enVi
            ? { en: "Share this course with friends:", vi: "Chia sẻ khoá học này với bạn bè:" }
            : meta?.medium === "es"
              ? { main: "Comparte este curso con tus amigos:", en: "Share this course with friends:", vi: "Chia sẻ khoá học này với bạn bè:" }
              : meta?.area === "duong-sinh"
                ? { main: "分享这门课程给朋友：", hant: "分享這門課程給朋友：", vi: "Chia sẻ khoá học này với bạn bè:" }
                : undefined}
        />
      </div>

      <div className="wrap narrow">
        {introCard}
        {!!meta?.learn?.length && !enVi && meta.medium !== "es" && meta.area !== "duong-sinh" && (
          <div className="card" style={{ marginTop: 32 }}>
            <h2 style={{ marginTop: 0 }}>Bạn sẽ học được gì</h2>
            <ul className="check two-col">
              {meta.learn.map((x) => <li key={x}>{x}</li>)}
            </ul>
          </div>
        )}
        <h2>
          {enVi ? (
            <>
              <span className="course-i18n-en">Course curriculum</span>
              <span className="course-i18n-vi">Nội dung khoá học</span>
            </>
          ) : meta?.area === "duong-sinh" ? (
            <>
              <span className="course-i18n-zh">课程目录</span>
              <span className="course-i18n-hant">課程目錄</span>
              <span className="course-i18n-vi">Nội dung khoá học</span>
            </>
          ) : meta?.medium === "es" ? (
            <>
              <span className="course-i18n-es">Contenido del curso</span>
              <span className="course-i18n-en">Course curriculum</span>
              <span className="course-i18n-vi">Nội dung khoá học</span>
            </>
          ) : "Nội dung khoá học"}
        </h2>
        <p className="muted">
          {enVi ? (
            <>
              <span className="course-i18n-en">{course.lessons.length} lessons · {freeEn}</span>
              <span className="course-i18n-vi">{course.lessons.length} bài · {freeVi}</span>
            </>
          ) : meta?.area === "duong-sinh" ? (
            <>
              <span className="course-i18n-zh">{course.lessons.length} 篇课程{courseFree ? " · 全部免费" : ""}</span>
              <span className="course-i18n-hant">{course.lessons.length} 篇課程{courseFree ? " · 全部免費" : ""}</span>
              <span className="course-i18n-vi">{course.lessons.length} bài · {freeVi}</span>
            </>
          ) : meta?.medium === "es" ? (
            <>
              <span className="course-i18n-es">{course.lessons.length} lecciones · {freeEs}</span>
              <span className="course-i18n-en">{course.lessons.length} lessons · {freeEn}</span>
              <span className="course-i18n-vi">{course.lessons.length} bài · {freeVi}</span>
            </>
          ) : `${course.lessons.length} bài · ${freeVi}`}
        </p>
        <DoneProgress slugs={course.lessons.map((l) => l.slug)} />
        <MasterySummary course={slug} slugs={course.lessons.filter((l) => !/^(tổng quan)/i.test(l.shortTitle)).map((l) => l.slug)} />
        <Curriculum lessons={course.lessons} isMember={isMember} area={meta?.area} medium={meta?.medium} courseSlug={slug} />
      </div>
    </>
    </CourseLanguageProvider>
  );
}
