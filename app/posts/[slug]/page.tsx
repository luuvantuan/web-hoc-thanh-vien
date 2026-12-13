import type { Metadata } from "next";
import Link from "next/link";
import ShareBar from "@/components/ShareBar";
import { notFound } from "next/navigation";
import Curriculum from "@/components/Curriculum";
import { getSession } from "@/lib/auth";
import { groupByCourse } from "@/lib/course";
import { lessonHtml, toEmbedUrl } from "@/lib/video";
import { SITE, isSchoolCourse } from "@/lib/site";
import { extractPractice } from "@/lib/practice";
import Practice from "@/components/practice/Practice";
import LocalizedPractice, { type PxSet } from "@/components/practice/LocalizedPractice";
import Flashcards from "@/components/practice/Flashcards";
import HanziTap from "@/components/hanzi/HanziTap";
import { fetchPostList } from "@/lib/fetch-all";
import { termMarker } from "@/lib/thuat-ngu";
import ThuatNgu from "@/components/ThuatNgu";
import DanhGiaLink from "@/components/DanhGiaLink";
import { CourseBackLink, CourseEnd, DoneButton, FinishCourseLink } from "@/components/LessonDone";
import LangSwitch from "@/components/LangSwitch";
import LessonVisit from "@/components/LessonVisit";
import { getCourseThemeStyle } from "@/lib/course-theme";
import type { ReactNode } from "react";
import { CourseLanguageProvider, type CourseMedium } from "@/components/CourseLanguage";
import { COURSE_LESSON_TITLES } from "@/lib/course-lesson-titles";
import { courseNameForms, type NameForms } from "@/lib/course-names";
import MlSwitch from "@/components/MlSwitch";
import { M, MlBoot } from "@/components/Ml";
import { AREA_ML, COURSE_ML, LANG_ML, UI, isMlArea, practiceN, toHant, type Tx } from "@/lib/ml";
import ML_TITLES from "@/lib/ml-lesson-titles.json";
import ML_EXCERPTS from "@/lib/ml-lesson-excerpts.json";
import BlockEditor from "@/components/BlockEditor";
import { PublishBar } from "@/components/AdminCourse";
import { markBlocks, splitBlocks } from "@/lib/blocks";
import TierBadge from "@/components/TierBadge";
import { withExercisePhotos } from "@/lib/exercise-photos";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const course = groupByCourse(await fetchPostList()).find((c) => c.lessons.some((l) => l.slug === slug));
  const lesson = course?.lessons.find((l) => l.slug === slug);
  if (!course || !lesson) return {};
  const description = lesson.excerpt || `Một bài trong khoá ${course.name} trên ${SITE.name}.`;
  return {
    title: `${lesson.shortTitle} · ${course.name}`,
    description,
    openGraph: { siteName: SITE.name, locale: "vi_VN", type: "article", title: lesson.shortTitle, description, url: `/posts/${slug}` },
  };
}

// Cấp 3: trang học một bài — nội dung + mục lục khoá ở cột bên.
export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { supabase, user, profile, isMember } = await getSession();
  const isAdmin = !!profile?.is_admin;

  // Danh sách (không có nội dung) để biết bài thuộc khoá nào.
  const list = await fetchPostList(supabase);
  const course = groupByCourse(list ?? []).find((c) => c.lessons.some((l) => l.slug === slug));
  const lesson = course?.lessons.find((l) => l.slug === slug);
  if (!course || !lesson) notFound();
  const i = course.lessons.indexOf(lesson);
  const prev = course.lessons[i - 1];
  const next = course.lessons[i + 1];

  // Phải đăng nhập mới xem được bài (kể cả bài miễn phí). RLS cũng chặn ở cơ sở dữ liệu.
  const { data: post } = user
    ? await supabase.from("posts").select("content, video_url").eq("slug", slug).maybeSingle()
    : { data: null };

  const grade = SITE.courses[course.slug]?.grade;
  const courseAreaKey = SITE.courses[course.slug]?.area ?? (grade ? "pho-thong" : undefined);
  // Khoá học bằng ngoại ngữ: phần trước <!-- vi --> là bản ngoại ngữ, phần sau là bản tiếng Việt (xem bằng nút chuyển).
  // Chỉ bật khi bài đã có bản dịch (bài chưa dịch vẫn hiện tiếng Việt như cũ).
  // Mảng đa ngôn ngữ (lib/ml.ts): bản tiếng Việt trước, các bản dịch sau <!-- ml:en|zh|es -->.
  const mlMode = isMlArea(SITE.courses[course.slug]?.area);
  const mlParts = mlMode ? (post?.content ?? "").split(/\n*<!-- ml:(en|zh|es) -->\n*/) : [];
  const mlMd: Partial<Record<"en" | "zh" | "es", string>> = {};
  for (let k = 1; k + 1 < mlParts.length; k += 2) mlMd[mlParts[k] as "en" | "zh" | "es"] = mlParts[k + 1];
  const [beforeVi = "", viMd = ""] = mlMode ? [mlParts[0] ?? ""] : (post?.content ?? "").split(/\n*<!-- vi -->\n*/);
  const [mainMd = "", enMd = ""] = beforeVi.split(/\n*<!-- en -->\n*/);
  // Khoá tiếng Việt có bản tiếng Anh (medium "vi", VD Gym & Yoga): bản chính tiếng Việt, bản tiếng Anh sau <!-- en -->.
  const medium = viMd || (enMd && SITE.courses[course.slug]?.medium === "vi") ? SITE.courses[course.slug]?.medium : undefined;
  const viHtml = post && viMd ? lessonHtml(viMd) : "";
  const enHtml = post && enMd ? lessonHtml(enMd) : "";
  // Admin sửa từng khối ngay trên trang: đánh dấu <!--b:N--> trước mỗi khối (lib/blocks.ts).
  const editBlocks = post && isAdmin ? splitBlocks(mainMd ?? "").map((b) => b.text) : null;
  const px = post ? extractPractice(editBlocks ? markBlocks(mainMd ?? "") : mainMd ?? "", slug) : null;
  const examHref = `/thi-thu/${course.slug}`;
  const langOf = SITE.courses[course.slug]?.lang;
  const tapLang = medium && medium !== "vi" ? medium : langOf === "tieng-trung" || /tiếng trung/i.test(course.name) ? "zh"
    : langOf === "tieng-tay-ban-nha" || /tây ban nha/i.test(course.name) ? "es"
    : langOf === "tieng-anh" || /tiếng anh|english/i.test(course.name) ? "en" : null;
  const english = tapLang !== null;
  const tapName = { en: "tiếng Anh", es: "tiếng Tây Ban Nha", zh: "tiếng Trung" }[tapLang ?? "en"];
  const nItems = px?.items.length ?? 0, nCards = px?.cards.length ?? 0;
  // Từ điển thuật ngữ (Toán, Lí, Hoá, Sinh): gắn chú giải vào nội dung, đề bài và lời giải. Khoá ngoại ngữ thì không.
  const tn = termMarker(tapLang ? "" : course.name);
  if (px) for (const it of px.items) {
    if ("q" in it) it.q = tn.mark(it.q);
    if (it.explain) it.explain = tn.mark(it.explain);
  }
  // Chia nội dung theo chỗ đặt khối bài tập: lí thuyết → bài tập → lí thuyết → bài tập…
  // Mục tiêu bài học (kiểu Coursera/edX): lấy các tiêu đề mục h2, gắn id để bấm nhảy tới.
  const heads: string[] = [];
  const html = (px ? tn.mark(lessonHtml(px.content)) : "").replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/g, (m, attrs: string, inner: string) => {
    const t = inner.replace(/<[^>]+>/g, "").trim();
    if (!t || /id=/.test(attrs) || /^(phần|✍️|🃏)|bài tập|thẻ nhớ|tóm tắt nhanh|ghi nhớ/i.test(t)) return m;
    heads.push(t);
    return `<h2${attrs} id="muc-${heads.length}">${inner}</h2>`;
  });
  const terms = tn.used();
  // Mỗi đoạn kèm các khối bài tập hiện ngay sau nó. Nếu chỗ đặt bài tập rơi vào giữa một khung <details>
  // (vd "Hiện đáp án"), gộp đoạn đó với đoạn sau cho tới khi khung đóng — chỉ dời khối đó, các khối khác giữ chỗ.
  const raw = html.split(/<!--px:\d+-->/);
  const open = (x: string) => (x.match(/<details/g)?.length ?? 0) - (x.match(/<\/details>/g)?.length ?? 0);
  let segs: { h: string; gs: number[] }[] = [];
  if (px && raw.length === px.groups.length + 1) {
    let buf = "", gs: number[] = [];
    raw.forEach((x, k) => {
      buf += x;
      if (k < px.groups.length) gs.push(k);
      if (open(buf) === 0 || k === raw.length - 1) { segs.push({ h: buf, gs }); buf = ""; gs = []; }
    });
  } else segs = [{ h: html.replace(/<!--px:\d+-->/g, ""), gs: [] }];
  const inline = segs.some((x) => x.gs.length > 0);
  const starts = px ? px.groups.map((_, k) => px.groups.slice(0, k).reduce((a, g) => a + g.length, 0)) : [];

  // Khoá có nút chuyển ngữ: mọi chữ trên trang (đường dẫn, tiêu đề, mục lục, nút) đổi theo nút, không chỉ nội dung bài.
  // Nhãn course-i18n-* hiện/ẩn theo CourseLanguageProvider; LangSwitch đặt chế độ cho provider.
  const cm: CourseMedium | null = !medium ? null : medium === "vi" ? "en" : medium;
  type F = { en?: ReactNode; es?: ReactNode; zh?: ReactNode; vi: ReactNode };
  const T = (f: F | NameForms, fallback: ReactNode) => !cm ? fallback : (
    <>
      {f.en !== undefined && <span className="course-i18n-en">{f.en}</span>}
      {f.es !== undefined && <span className="course-i18n-es">{f.es}</span>}
      {f.zh !== undefined && <><span className="course-i18n-zh">{f.zh}</span><span className="course-i18n-hant">{f.zh}</span></>}
      <span className="course-i18n-vi">{f.vi}</span>
    </>
  );
  const nameF = courseNameForms(course.slug, course.name);
  const lt = COURSE_LESSON_TITLES[slug];
  const st = lesson.shortTitle;
  const titleF: F = medium === "en" ? { en: st, vi: lt?.vi ?? st }
    : medium === "vi" ? { en: lt?.en ?? st, vi: st }
    : medium === "es" ? { es: st, en: lt?.en ?? st, vi: lt?.vi ?? st }
    : { zh: lt?.zh ?? st, vi: lt?.vi ?? st };
  const area = SITE.courses[course.slug]?.area;
  const areaF: F = area === "marketing" ? { en: "Marketing & Personal Branding", vi: "Marketing & thương hiệu" }
    : area === "gym-yoga" ? { en: "Gym & Yoga", vi: "Gym & Yoga" }
    : area === "duong-sinh" ? { zh: "养生与中医", vi: "Dưỡng sinh & Đông y" }
    : { es: "Idiomas", en: "Languages", vi: "Ngoại ngữ" };
  const shareMain = area === "duong-sinh" ? "觉得这篇课程有帮助？分享给朋友"
    : area === "marketing" ? "Found this lesson useful? Share it"
    : SITE.courses[course.slug]?.medium === "es" ? "¿Te ha servido esta lección? Compártela"
    : "Thấy bài hay? Chia sẻ";

  if (mlMode) {
    const aml = AREA_ML[area!];
    const cml = COURSE_ML[course.slug];
    const mt = (ML_TITLES as Record<string, Tx>)[slug] ?? { vi: lesson.shortTitle };
    const mx = (ML_EXCERPTS as Record<string, Tx>)[slug] ?? (lesson.excerpt ? { vi: lesson.excerpt } : null);
    const zhHtml = post && mlMd.zh ? lessonHtml(extractPractice(mlMd.zh, slug).content) : "";
    const tr = post ? {
      en: mlMd.en ? lessonHtml(extractPractice(mlMd.en, slug).content) : "",
      zh: zhHtml,
      hant: zhHtml ? toHant(zhHtml).replace(/-zh\.svg/g, "-hant.svg") : "",
      es: mlMd.es ? lessonHtml(extractPractice(mlMd.es, slug).content) : "",
    } : null;
    const missing = tr ? (["en", "zh", "hant", "es"] as const).filter((l) => !tr[l]) : [];
    // Bài tập + thẻ nhớ đã dịch: chỉ dùng khi đủ số câu và số thẻ như bản tiếng Việt.
    const pxTr: Partial<Record<"en" | "zh" | "hant" | "es", PxSet>> = {};
    if (px) for (const l of ["en", "zh", "es"] as const) {
      const p = mlMd[l] ? extractPractice(mlMd[l], slug) : null;
      if (!p || p.items.length !== px.items.length || p.cards.length !== px.cards.length) continue;
      pxTr[l] = {
        items: p.items.map((it, i) => ({ ...it, id: px.items[i].id })),
        cards: p.cards.map((c, i) => ({ ...c, id: px.cards[i].id })),
      };
    }
    if (pxTr.zh) pxTr.hant = JSON.parse(toHant(JSON.stringify(pxTr.zh))) as PxSet;
    const NOTE: Record<string, string> = {
      en: "The English version of this lesson is being written. Showing the Vietnamese version for now.",
      zh: "本课的中文版正在编写中，暂时显示越南语版本。",
      hant: "本課的中文版正在編寫中，暫時顯示越南語版本。",
      es: "La versión en español de esta lección se está preparando. Por ahora se muestra la versión en vietnamita.",
    };
    const PX_NOTE: Record<string, string> = {
      en: "Exercises and flashcards are in Vietnamese.",
      zh: "练习和记忆卡为越南语。",
      hant: "練習和記憶卡為越南語。",
      es: "Los ejercicios y las tarjetas están en vietnamita.",
    };
    return (
      <div className={`wrap lesson-page course-theme area-${area}`} style={getCourseThemeStyle(course.slug)}>
        <MlBoot />
        <div className="crumb-line muted">
          <Link href={`/mang/${area}`}><M f={aml.name} /></Link>
          {langOf && LANG_ML[langOf] && (
            <> › <Link href={`/mang/${area}/${langOf}`}><M f={LANG_ML[langOf].name} /></Link></>
          )}
          {" › "}
          <Link href={`/khoa/${course.slug}`}><M f={cml?.name ?? { vi: course.name }} /></Link>
        </div>
        <div className="lesson-layout">
          <article data-wordtap={tapLang ?? undefined}>
            {isAdmin && <PublishBar slug={slug} published={(lesson as { published?: boolean }).published !== false} name={lesson.shortTitle} />}
            <p className="course-tier"><TierBadge free={lesson.is_free} /></p>
            <h1><M f={mt} /></h1>
            <MlSwitch />
            {post && (nItems > 0 || nCards > 0 || tapLang) && (
              <div className="lesson-jump">
                {nItems > 0 && <a href="#bai-tap" className="btn small"><M f={practiceN(nItems)} /></a>}
                {nCards > 0 && <a href="#the-nho" className="btn ghost small"><M f={UI.flashcards} /> · {nCards}</a>}
                {tapLang && <span className="small muted"><M f={UI.wordTapHint} /></span>}
                {(nItems > 0 || nCards > 0) && (["en", "zh", "hant", "es"] as const).filter((l) => !pxTr[l]).map((l) => <span key={l} className="small muted" data-mlb={l}>{PX_NOTE[l]}</span>)}
              </div>
            )}
            {post && tr ? (
              <>
                {post.video_url && (
                  <div className="video">
                    <iframe src={toEmbedUrl(post.video_url)} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
                  </div>
                )}
                {missing.map((l) => <p key={l} className="alert ml-note" data-mlb={l}>{NOTE[l]}</p>)}
                {/* Nội dung do admin viết nên được tin cậy. Bản tiếng Việt (kèm bài tập) hiện cả khi ngôn ngữ đang chọn chưa có bản dịch. */}
                {/* Bài tập không chèn giữa bài mà đặt sau nội dung, để hiện ở mọi ngôn ngữ. */}
                <div className="lesson-body prose" data-mlb={["vi", ...missing].join(" ")} dangerouslySetInnerHTML={{ __html: withExercisePhotos(html.replace(/<!--px:\d+-->/g, "")) }} />
                {editBlocks && <BlockEditor kind="post" slug={slug} blocks={editBlocks} canTranslate={post.content.includes("<!-- ml:")} />}
                {(["en", "zh", "hant", "es"] as const).map((l) => tr[l] && (
                  <div key={l} className="prose" data-mlb={l} lang={l === "zh" ? "zh-Hans" : l === "hant" ? "zh-Hant" : l} dangerouslySetInnerHTML={{ __html: withExercisePhotos(tr[l]) }} />
                ))}
                {/\p{Script=Han}/u.test(post.content) && <HanziTap />}
                <LocalizedPractice vi={{ items: px!.items, cards: px!.cards }} tr={pxTr} slug={slug} lop={grade} deck={`${course.name} · ${lesson.shortTitle}`} href={`/posts/${slug}`} />
                {(px!.items.length > 0 || px!.cards.length > 0) && (
                  <div className="card px-links">
                    <Link href={examHref} className="btn ghost"><M f={UI.reviewCourse} /></Link>
                    <Link href="/on-tap" className="btn ghost"><M f={UI.reviewToday} /></Link>
                  </div>
                )}
              </>
            ) : (
              <>
                {mx?.vi && <p className="muted"><M f={mx} /></p>}
                <div className="card paywall">
                  <div style={{ fontSize: 40 }}>🔒</div>
                  <h2 style={{ marginTop: 8 }}><M f={UI.locked} /></h2>
                  <p className="muted"><M f={lesson.is_free ? UI.lockedFree : UI.lockedPaid} /></p>
                  <Link href={user ? "/account" : `/register?next=${encodeURIComponent(lesson.is_free ? `/posts/${slug}` : "/#gia")}`} className="btn">
                    <M f={lesson.is_free ? (user ? UI.choosePlan : UI.register) : UI.registerPaid} />
                  </Link>
                  {!user && (
                    <p className="muted">
                      <M f={UI.haveAccount} /> <Link href={`/login?next=/posts/${slug}`}><M f={UI.login} /></Link>
                    </p>
                  )}
                </div>
              </>
            )}
            <ShareBar path={`/posts/${slug}`} mlLabel={{ vi: "Thấy bài hay? Chia sẻ", en: "Found this lesson useful? Share it", zh: "觉得这篇有帮助？分享给朋友", hant: "覺得這篇有幫助？分享給朋友", es: "¿Te ha servido esta lección? Compártela" }} />
            {post && <div className="lesson-done-row"><DoneButton slug={slug} /><LessonVisit slug={slug} /></div>}
            {post && !next && <CourseEnd slug={slug} slugs={course.lessons.map((l) => l.slug)} courseHref={`/khoa/${course.slug}`} reviewHref={nItems > 0 ? examHref : undefined} />}
            <nav className="row" style={{ justifyContent: "space-between", marginTop: 40 }}>
              {prev ? <Link href={`/posts/${prev.slug}`} className="btn ghost"><M f={UI.prev} /></Link> : <CourseBackLink href={`/khoa/${course.slug}`} />}
              {post && nItems > 0 && <a href="#bai-tap" className="btn ghost"><M f={UI.practice} /></a>}
              {next ? <Link href={`/posts/${next.slug}`} className="btn"><M f={UI.next} /></Link> : post ? <FinishCourseLink slug={slug} href={`/khoa/${course.slug}`} /> : <span />}
            </nav>
          </article>
          <aside className="lesson-side">
            <div className="card">
              <b><M f={cml?.name ?? { vi: course.name }} /></b>
              <Curriculum lessons={course.lessons} isMember={isMember} current={slug} area={area} courseSlug={course.slug} />
            </div>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <CourseLanguageProvider medium={cm} initialView={medium === "vi" ? "vi" : undefined}>
    <div className={`wrap lesson-page course-theme${courseAreaKey ? ` area-${courseAreaKey}` : ""}`} style={getCourseThemeStyle(course.slug)}>
      <div className="crumb-line muted">
        {SITE.courses[course.slug]?.grade ? (
          <>
            <Link href="/mang/pho-thong">Phổ thông</Link> ›{" "}
            <Link href={`/mang/pho-thong/lop-${SITE.courses[course.slug]!.grade}`}>Lớp {SITE.courses[course.slug]!.grade}</Link> › {course.name}
          </>
        ) : (
          <>
            {SITE.courses[course.slug]?.area === "marketing" ? (
              <>
                <Link href="/mang/marketing">{T(areaF, "Marketing & Personal Branding")}</Link> › <Link href={`/khoa/${course.slug}`}>{T(nameF, course.name)}</Link>
              </>
            ) : SITE.courses[course.slug]?.medium === "es" ? (
              <>
                <Link href="/mang/ngoai-ngu">{T(areaF, "Idiomas")}</Link> › <Link href="/mang/ngoai-ngu/tieng-tay-ban-nha">{T({ es: "Español", en: "Spanish", vi: "Tiếng Tây Ban Nha" }, "Español")}</Link> › <Link href={`/khoa/${course.slug}`}>{T(nameF, course.name)}</Link>
              </>
            ) : SITE.courses[course.slug]?.area === "gym-yoga" ? (
              <>
                <Link href="/mang/gym-yoga">{T(areaF, "Gym & Yoga")}</Link> › <Link href={`/khoa/${course.slug}`}>{T(nameF, course.name)}</Link>
              </>
            ) : SITE.courses[course.slug]?.area === "tu-duy-ky-nang-song" ? (
              <>
                <Link href="/mang/tu-duy-ky-nang-song">Tư duy &amp; Kỹ năng sống</Link> › <Link href={`/khoa/${course.slug}`}>{course.name}</Link>
              </>
            ) : SITE.courses[course.slug]?.area === "duong-sinh" ? (
              <>
                <Link href="/mang/duong-sinh">{T(areaF, "养生与中医")}</Link> › <Link href={`/khoa/${course.slug}`}>{T(nameF, course.name)}</Link>
              </>
            ) : (
              <>
                <Link href="/posts">Khoá học</Link> › <Link href={`/khoa/${course.slug}`}>{course.name}</Link>
              </>
            )}
          </>
        )}
      </div>
      <div className="lesson-layout">
        <article data-wordtap={tapLang ?? undefined}>
          {isAdmin && <PublishBar slug={slug} published={(lesson as { published?: boolean }).published !== false} name={lesson.shortTitle} />}
          <p className="course-tier"><TierBadge free={lesson.is_free} /></p>
          <h1>{T(titleF, lesson.shortTitle)}</h1>
          {post && medium && <LangSwitch medium={medium} hasVi={!!viHtml} hasEn={!!enHtml} />}
          {post && (nItems > 0 || nCards > 0 || english || terms.length > 0) && (
            <div className="lesson-jump">
              {nItems > 0 && <a href="#bai-tap" className="btn small">{T({ en: `✍️ Practice · ${nItems} questions`, es: `✍️ Practicar · ${nItems} preguntas`, zh: `✍️ 练习 · ${nItems} 题`, vi: `✍️ Làm bài tập · ${nItems} câu` }, <>{SITE.courses[course.slug]?.area === "marketing" ? "✍️ Practice" : SITE.courses[course.slug]?.medium === "es" ? "✍️ Practicar" : "✍️ Làm bài tập"} · {nItems} {SITE.courses[course.slug]?.medium === "es" ? "preguntas" : SITE.courses[course.slug]?.area === "marketing" ? "questions" : "câu"}</>)}</a>}
              {nCards > 0 && <a href="#the-nho" className="btn ghost small">{T({ en: "🃏 Flashcards", es: "🃏 Tarjetas", zh: "🃏 记忆卡", vi: "🃏 Thẻ nhớ" }, SITE.courses[course.slug]?.area === "marketing" ? "🃏 Flashcards" : SITE.courses[course.slug]?.medium === "es" ? "🃏 Tarjetas" : "🃏 Thẻ nhớ")} · {nCards}</a>}
              {english && <span className="small muted">{T({
                en: `👆 Hover over or tap any ${{ en: "English", es: "Spanish", zh: "Chinese" }[tapLang ?? "en"]} word or phrase to see its meaning`,
                es: "👆 Pasa el cursor o toca cualquier palabra o frase en español para ver su significado",
                zh: "👆 将鼠标悬停或点按任意中文词语查看释义",
                vi: `👆 Rê chuột hoặc chạm vào từ, cụm ${tapName} bất kỳ để xem nghĩa`,
              }, `👆 Rê chuột hoặc chạm vào từ, cụm ${tapName} bất kỳ để xem nghĩa`)}</span>}
              {terms.length > 0 && <span className="small muted">📘 Rê chuột hoặc chạm vào chữ <span className="tn">gạch chấm</span> để xem giải thích thuật ngữ</span>}
            </div>
          )}
          {post && SITE.courses[course.slug]?.grade && heads.length >= 2 && (
            <nav className="card lesson-goals">
              <b>🎯 Trong bài này, em sẽ học:</b>
              <ol>
                {heads.map((h, i) => <li key={i}><a href={`#muc-${i + 1}`}>{h}</a></li>)}
              </ol>
            </nav>
          )}
          {post ? (
            <>
              {post.video_url && (
                <div className="video">
                  <iframe src={toEmbedUrl(post.video_url)} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
                </div>
              )}
              {/* Nội dung do admin viết nên được tin cậy. */}
              <div className="lesson-body" data-view="main">
                <div className="lesson-main" lang={medium === "zh" ? "zh-Hans" : medium}>
                  {segs.map(({ h, gs }, k) => (
                    <div key={k}>
                      <div className="prose" dangerouslySetInnerHTML={{ __html: h }} />
                      {gs.map((j) => (
                        <Practice key={j} items={px!.groups[j]} slug={slug} lop={grade} part={j} parts={px!.groups.length} start={starts[j]} />
                      ))}
                    </div>
                  ))}
                </div>
                {enHtml && <div className="lesson-en prose" lang="en" data-no-wordtap dangerouslySetInnerHTML={{ __html: enHtml }} />}
                {viHtml && <div className="lesson-vi prose" lang="vi" data-no-wordtap dangerouslySetInnerHTML={{ __html: viHtml }} />}
              </div>
              {editBlocks && <BlockEditor kind="post" slug={slug} blocks={editBlocks} />}
              {/\p{Script=Han}/u.test(px!.content) && <HanziTap />}
              {terms.length > 0 && <ThuatNgu terms={terms} />}
              
              {!inline && px!.items.length > 0 && <Practice items={px!.items} slug={slug} lop={grade} />}
              {px!.cards.length > 0 && <Flashcards cards={px!.cards} deck={`${course.name} · ${lesson.shortTitle}`} href={`/posts/${slug}`} />}
              {(px!.items.length > 0 || px!.cards.length > 0) && (
                <div className="card px-links">
                  {course.name?.startsWith("Luyện thi") && px!.items.length > 0 && (
                    <Link href={`${examHref}?de=${slug}`} className="btn">⏱ Làm đề này như thi thật</Link>
                  )}
                  {course.name?.startsWith("Luyện thi") && px!.items.length > 0 && (
                    <Link href={`/in-de/${slug}`} className="btn ghost">🖨 In đề ra giấy</Link>
                  )}
                  <Link href={examHref} className="btn ghost">{isSchoolCourse(course.slug) ? "📝 Thi thử cả khoá" : "🔁 Ôn tập tổng hợp cả khoá"}</Link>
                  {grade && <DanhGiaLink course={course.slug} />}
                  <Link href="/on-tap" className="btn ghost">🃏 Ôn tập hôm nay</Link>
                </div>
              )}
            </>
          ) : (
            <>
              {lesson.excerpt && <p className="muted">{lesson.excerpt}</p>}
              <div className="card paywall">
                <div style={{ fontSize: 40 }}>🔒</div>
                <h2 style={{ marginTop: 8 }}>Bài này dành cho thành viên</h2>
                {lesson.is_free ? (
                  <p className="muted">Đăng ký thành viên <b>miễn phí</b> (chỉ cần email) để học bài này cùng bài tập, thẻ nhớ và thi thử của mọi khoá.</p>
                ) : (
                  <p className="muted">Tham gia để học bài này và toàn bộ các khoá khác.</p>
                )}
                <Link href={user ? "/account" : `/register?next=${encodeURIComponent(lesson.is_free ? `/posts/${slug}` : "/#gia")}`} className="btn">
                  {user ? "Chọn gói thành viên" : lesson.is_free ? "Đăng ký miễn phí" : "Đăng ký để tham gia"}
                </Link>
                {!user && (
                  <p className="muted">
                    Đã là thành viên? <Link href={`/login?next=/posts/${slug}`}>Đăng nhập</Link>
                  </p>
                )}
              </div>
            </>
          )}
          <ShareBar
            path={`/posts/${slug}`}
            label={shareMain}
            localizedLabel={cm ? { main: shareMain, hant: "覺得這篇課程有幫助？分享給朋友", en: "Found this lesson useful? Share it", vi: "Thấy bài hay? Chia sẻ" } : undefined}
          />
          {post && <div className="lesson-done-row"><DoneButton slug={slug} /><LessonVisit slug={slug} /></div>}
          {post && !next && <CourseEnd slug={slug} slugs={course.lessons.map((l) => l.slug)} courseHref={`/khoa/${course.slug}`} reviewHref={nItems > 0 ? examHref : undefined} />}
          <nav className="row" style={{ justifyContent: "space-between", marginTop: 40 }}>
            {prev ? <Link href={`/posts/${prev.slug}`} className="btn ghost">{T({ en: "← Previous lesson", es: "← Lección anterior", zh: "← 上一篇", vi: "← Bài trước" }, SITE.courses[course.slug]?.area === "marketing" ? "← Previous lesson" : SITE.courses[course.slug]?.area === "duong-sinh" ? "← 上一篇" : SITE.courses[course.slug]?.medium === "es" ? "← Lección anterior" : "← Bài trước")}</Link> : <CourseBackLink href={`/khoa/${course.slug}`} />}
            {post && nItems > 0 && <a href="#bai-tap" className="btn ghost">{T({ en: "✍️ Practice", es: "✍️ Practicar", zh: "✍️ 练习", vi: "✍️ Luyện tập" }, SITE.courses[course.slug]?.area === "marketing" ? "✍️ Practice" : SITE.courses[course.slug]?.area === "duong-sinh" ? "✍️ 练习" : SITE.courses[course.slug]?.medium === "es" ? "✍️ Practicar" : "✍️ Luyện tập")}</a>}
            {next ? <Link href={`/posts/${next.slug}`} className="btn">{T({ en: "Next lesson →", es: "Siguiente lección →", zh: "下一篇 →", vi: "Bài tiếp theo →" }, SITE.courses[course.slug]?.area === "marketing" ? "Next lesson →" : SITE.courses[course.slug]?.area === "duong-sinh" ? "下一篇 →" : SITE.courses[course.slug]?.medium === "es" ? "Siguiente lección →" : "Bài tiếp theo →")}</Link> : post ? <FinishCourseLink slug={slug} href={`/khoa/${course.slug}`} /> : <span />}
          </nav>
        </article>
        <aside className="lesson-side">
          <div className="card">
            <b>{T(nameF, course.name)}</b>
            <Curriculum lessons={course.lessons} isMember={isMember} current={slug} area={SITE.courses[course.slug]?.area} medium={SITE.courses[course.slug]?.medium} courseSlug={cm ? course.slug : undefined} />
          </div>
        </aside>
      </div>
    </div>
    </CourseLanguageProvider>
  );
}
