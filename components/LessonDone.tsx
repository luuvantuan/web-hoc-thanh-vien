"use client";
// Đánh dấu bài đã học xong: nút ở cuối bài, dấu ✓ trong mục lục, thanh "đã học x/y bài" ở trang khoá.
import Link from "next/link";
import { useEffect, useState } from "react";
import Quote from "@/components/Quote";
import { DONE_CHANGED, readDone, setDone } from "@/lib/da-hoc";
import { usePageLocale, type Loc } from "@/lib/use-page-locale";

type Text = Record<Loc, string>;


const TEXT = {
  mark: { vi: "☐ Đánh dấu đã học xong", en: "☐ Mark as completed", zh: "☐ 标记为已学完", hant: "☐ 標記為已學完", es: "☐ Marcar como completada" },
  done: { vi: "✅ Đã học xong", en: "✅ Completed", zh: "✅ 已学完", hant: "✅ 已學完", es: "✅ Completada" },
  undo: { vi: "Bấm lần nữa để bỏ đánh dấu", en: "Click again to unmark", zh: "再点一次取消标记", hant: "再點一次取消標記", es: "Pulsa otra vez para desmarcar" },
  progress: { vi: "Đã học xong", en: "Completed", zh: "已学完", hant: "已學完", es: "Completadas" },
  lessons: { vi: "bài", en: "lessons", zh: "课", hant: "課", es: "lecciones" },
  all: { vi: "Bạn đã học xong cả khoá!", en: "You have finished the whole course!", zh: "你已学完整门课程！", hant: "你已學完整門課程！", es: "¡Has terminado todo el curso!" },
  last: { vi: "🏁 Đây là bài cuối của khoá", en: "🏁 This is the last lesson of the course", zh: "🏁 这是本课程的最后一课", hant: "🏁 這是本課程的最後一課", es: "🏁 Esta es la última lección del curso" },
  left: { vi: "Bạn còn {n} bài chưa đánh dấu học xong. Quay lại học nốt để hoàn thành khoá nhé.", en: "{n} lessons are not marked as completed yet. Go back and finish them to complete the course.", zh: "还有 {n} 课没有标记为已学完。回去学完它们，就能完成整门课程。", hant: "還有 {n} 課沒有標記為已學完。回去學完它們，就能完成整門課程。", es: "Te quedan {n} lecciones sin marcar como completadas. Vuelve y termínalas para completar el curso." },
  firstLeft: { vi: "Học tiếp bài chưa xong", en: "Continue with an unfinished lesson", zh: "继续学未完成的课", hant: "繼續學未完成的課", es: "Seguir con una lección pendiente" },
  course: { vi: "Về trang khoá học", en: "Back to the course page", zh: "返回课程页面", hant: "返回課程頁面", es: "Volver a la página del curso" },
  review: { vi: "🔁 Ôn tập cả khoá", en: "🔁 Review the whole course", zh: "🔁 复习整门课程", hant: "🔁 複習整門課程", es: "🔁 Repasar todo el curso" },
  back: { vi: "← Trang khoá học", en: "← Course page", zh: "← 课程页面", hant: "← 課程頁面", es: "← Página del curso" },
  finish: { vi: "🏁 Hoàn thành khoá", en: "🏁 Finish the course", zh: "🏁 完成课程", hant: "🏁 完成課程", es: "🏁 Terminar el curso" },
} satisfies Record<string, Text>;

function useDone() {
  const [s, setS] = useState<Set<string> | null>(null);
  useEffect(() => {
    const load = () => setS(readDone());
    load();
    window.addEventListener(DONE_CHANGED, load);
    window.addEventListener("storage", load);
    return () => { window.removeEventListener(DONE_CHANGED, load); window.removeEventListener("storage", load); };
  }, []);
  return s;
}

/** Nút bật/tắt "đã học xong" ở cuối bài. */
export function DoneButton({ slug }: { slug: string }) {
  const done = useDone();
  const loc = usePageLocale();
  const on = !!done?.has(slug);
  return (
    <button
      type="button"
      className={`btn ${on ? "done-on" : "ghost"}`}
      aria-pressed={on}
      title={on ? TEXT.undo[loc] : undefined}
      disabled={!done}
      onClick={() => setDone(slug, !on)}
    >
      {on ? TEXT.done[loc] : TEXT.mark[loc]}
    </button>
  );
}

/** Dấu ✓ cạnh bài đã học trong mục lục. */
export function DoneTick({ slug }: { slug: string }) {
  const done = useDone();
  if (!done?.has(slug)) return null;
  return <span className="done-tick" aria-label="✓">✓</span>;
}

/** Thanh tiến độ "đã học xong x/y bài" của cả khoá. */
export function DoneProgress({ slugs }: { slugs: string[] }) {
  const done = useDone();
  const loc = usePageLocale();
  if (!done || slugs.length === 0) return null;
  const n = slugs.filter((s) => done.has(s)).length;
  if (n === 0) return null;
  const pct = Math.round((n / slugs.length) * 100);
  return (
    <div className="done-progress">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <b>{TEXT.progress[loc]}</b>
        <span className="muted">{n}/{slugs.length} {TEXT.lessons[loc]} · {pct}%</span>
      </div>
      <div className="done-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${pct}%` }} /></div>
      {n === slugs.length && <p className="small" style={{ margin: "6px 0 0" }}>🎉 {TEXT.all[loc]}</p>}
    </div>
  );
}

/** Ô cuối bài cuối của khoá: tiến độ cả khoá, bài còn sót, nút về trang khoá và ôn tập, một câu truyền động lực. */
export function CourseEnd({ slug, slugs, courseHref, reviewHref }: { slug: string; slugs: string[]; courseHref: string; reviewHref?: string }) {
  const done = useDone();
  const loc = usePageLocale();
  const left = done ? slugs.filter((s) => s !== slug && !done.has(s)) : [];
  return (
    <div className="card course-end">
      <h3 style={{ marginTop: 0 }}>{TEXT.last[loc]}</h3>
      <DoneProgress slugs={slugs} />
      {left.length > 0 && <p className="small">{TEXT.left[loc].replace("{n}", String(left.length))}</p>}
      <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        {left.length > 0 && <Link href={`/posts/${left[0]}`} className="btn ghost">{TEXT.firstLeft[loc]}</Link>}
        {reviewHref && <Link href={reviewHref} className="btn ghost">{TEXT.review[loc]}</Link>}
        <Link href={courseHref} className="btn ghost">{TEXT.course[loc]}</Link>
      </div>
      <Quote />
    </div>
  );
}

/** Thay chỗ trống ở bài đầu khoá: nút quay về trang khoá. */
export function CourseBackLink({ href }: { href: string }) {
  const loc = usePageLocale();
  return <Link href={href} className="btn ghost">{TEXT.back[loc]}</Link>;
}

/** Thay chỗ trống ở bài cuối khoá: đánh dấu bài này đã học xong rồi về trang khoá. */
export function FinishCourseLink({ slug, href }: { slug: string; href: string }) {
  const loc = usePageLocale();
  return <Link href={href} className="btn" onClick={() => setDone(slug, true)}>{TEXT.finish[loc]}</Link>;
}
