"use client";
// Trang chủ kiểu app cho người đã đăng nhập: lời chào, chuỗi ngày học trong tuần, bài tiếp theo, khoá của bạn.
// Dữ liệu lấy trên máy (bài đã mở, bài đã học xong, Vườn) + /api/hoc-tiep (danh sách bài của các khoá đó).
import Link from "next/link";
import { useEffect, useState } from "react";
import { M } from "@/components/Ml";
import { DONE_CHANGED, loadDone } from "@/lib/da-hoc";
import { loadVisits } from "@/lib/hoc-gan-day";
import { curStreak, loadGarden, stageOf, STAGES, studiedToday } from "@/lib/garden";

type Course = { slug: string; name: string; area: string; lessons: { s: string; t: string; n: number | null }[] };
type View = {
  courses: (Course & { last: number; done: number })[];
  next: { course: Course; lesson: Course["lessons"][number]; done: number; resume: boolean } | null;
  week: boolean[];
  stage: string;
  streak: number;
  today: boolean;
};

const day = (t: number) => new Date(t).toLocaleDateString("sv");
const DAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const DAYS_EN = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const DAYS_ZH = ["一", "二", "三", "四", "五", "六", "日"];
const DAYS_ES = ["L", "M", "X", "J", "V", "S", "D"];

function weekDays(now = new Date()) {
  const d = new Date(now);
  const back = (d.getDay() + 6) % 7; // thứ Hai = 0
  d.setDate(d.getDate() - back);
  return Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() + i); return day(x.getTime()); });
}

function greet(h: number) {
  if (h < 11) return { vi: "Chào buổi sáng", en: "Good morning", zh: "早上好", es: "Buenos días" };
  if (h < 13) return { vi: "Chào buổi trưa", en: "Good day", zh: "中午好", es: "Buen día" };
  if (h < 18) return { vi: "Chào buổi chiều", en: "Good afternoon", zh: "下午好", es: "Buenas tardes" };
  return { vi: "Chào buổi tối", en: "Good evening", zh: "晚上好", es: "Buenas noches" };
}

async function build(): Promise<View> {
  const done = loadDone();
  const visits = loadVisits();
  const g = loadGarden();
  const isDone = (s: string) => done[s]?.d === 1;

  // Mốc thời gian mỗi bài: lần mở gần nhất hoặc lúc đánh dấu học xong.
  const when = new Map<string, number>();
  for (const v of visits) when.set(v.s, Math.max(when.get(v.s) ?? 0, v.t));
  for (const [s, r] of Object.entries(done)) if (r.d === 1) when.set(s, Math.max(when.get(s) ?? 0, r.t));

  const days = new Set([...when.values()].map(day));
  const week = weekDays().map((d) => days.has(d));
  const stage = STAGES[stageOf(g.tree.xp)].name;
  const base = { week, stage, streak: curStreak(g), today: studiedToday(g) || days.has(day(Date.now())) };

  const recent = [...when.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([s]) => s);
  if (!recent.length) return { ...base, courses: [], next: null };
  let list: Course[] = [];
  try {
    const r = await fetch(`/api/hoc-tiep?s=${recent.join(",")}`);
    if (r.ok) list = ((await r.json()) as { courses: Course[] }).courses ?? [];
  } catch { /* mất mạng: chỉ hiện chuỗi ngày */ }

  const courses = list
    .map((c) => ({ ...c, last: Math.max(0, ...c.lessons.map((l) => when.get(l.s) ?? 0)), done: c.lessons.filter((l) => isDone(l.s)).length }))
    .sort((a, b) => b.last - a.last);

  // Bài tiếp theo: khoá học gần nhất chưa xong. Bài vừa mở mà chưa xong → đọc tiếp bài đó; không thì bài chưa xong kế sau.
  let next: View["next"] = null;
  for (const c of courses) {
    if (c.done >= c.lessons.length) continue;
    const lastLesson = c.lessons.reduce((best, l, i) => ((when.get(l.s) ?? 0) > (when.get(c.lessons[best].s) ?? 0) ? i : best), 0);
    const cur = c.lessons[lastLesson];
    if (!isDone(cur.s)) { next = { course: c, lesson: cur, done: c.done, resume: true }; break; }
    const after = c.lessons.slice(lastLesson + 1).find((l) => !isDone(l.s)) ?? c.lessons.find((l) => !isDone(l.s))!;
    next = { course: c, lesson: after, done: c.done, resume: false };
    break;
  }
  return { ...base, courses, next };
}

export default function AppHome({ name }: { name: string }) {
  const [v, setV] = useState<View | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => build().then((x) => alive && setV(x));
    setNow(new Date());
    load();
    window.addEventListener(DONE_CHANGED, load);
    return () => { alive = false; window.removeEventListener(DONE_CHANGED, load); };
  }, []);

  // Ngày giờ lấy trên máy người học (máy chủ chạy giờ UTC), nên chỉ tính sau khi trang đã mở.
  const hour = now ? now.getHours() : null;
  const dateVi = now ? now.toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "long" }) : "";
  const todayIdx = now ? (now.getDay() + 6) % 7 : -1;
  const nWeek = v ? v.week.filter(Boolean).length : 0;

  return (
    <section className="app-home">
      <div className="ah-hello">
        <p className="ah-date">{dateVi ? dateVi.charAt(0).toUpperCase() + dateVi.slice(1) : "\u00a0"}</p>
        <h1>{hour === null ? <M f={{ vi: "Xin chào", en: "Hello", zh: "你好", es: "Hola" }} /> : <M f={greet(hour)} />}{name ? `, ${name}` : ""}.</h1>
        <p className="muted"><M f={{ vi: "Người tự học", en: "Self-learner", zh: "自学者", es: "Autodidacta" }} /></p>
        <Link href="/vuon" className="ah-pill">
          <span className="ah-pill-ic">🌱</span>
          <b>{v?.stage ?? "…"}</b>
          <span className="muted">🔥 {v?.streak ?? 0} <M f={{ vi: "ngày liên tiếp", en: "day streak", zh: "天连续", es: "días seguidos" }} /></span>
        </Link>
        <div className="ah-week" aria-label="Các ngày học trong tuần">
          {DAYS.map((d, i) => (
            <div key={d} className={`ah-day${v?.week[i] ? " on" : ""}${i === todayIdx ? " today" : ""}${todayIdx >= 0 && i > todayIdx ? " later" : ""}`}>
              <span className="ah-seed">{v?.week[i] ? "🌱" : ""}</span>
              <small><M f={{ vi: d, en: DAYS_EN[i], zh: DAYS_ZH[i], es: DAYS_ES[i] }} /></small>
            </div>
          ))}
        </div>
        <p className="muted ah-note">
          {v?.today
            ? <M f={{ vi: "Hôm nay bạn đã học rồi, giữ chuỗi nhé", en: "You studied today, keep the streak going", zh: "今天已经学习了，继续保持", es: "Hoy ya estudiaste, mantén la racha" }} />
            : <M f={{ vi: "Học một bài để gieo mầm hôm nay", en: "Study one lesson to plant today's seed", zh: "学一课，种下今天的种子", es: "Estudia una lección para sembrar hoy" }} />}
          {" · "}<M f={{ vi: "tuần này", en: "this week", zh: "本周", es: "esta semana" }} /> <b>{nWeek}/7</b>
        </p>
      </div>

      {v?.next ? (
        <div className="ah-next">
          <p className="ah-next-k"><M f={{ vi: "Bài tiếp theo trong", en: "Next lesson in", zh: "下一课：", es: "Siguiente lección en" }} /> {v.next.course.name}</p>
          <h2>{v.next.lesson.n ? `${String(v.next.lesson.n).padStart(2, "0")}. ` : ""}{v.next.lesson.t}</h2>
          <div className="ah-bar">
            <span style={{ width: `${Math.round((100 * v.next.done) / v.next.course.lessons.length)}%` }} />
            <small>{v.next.done}/{v.next.course.lessons.length} <M f={{ vi: "bài", en: "lessons", zh: "课", es: "lecciones" }} /></small>
          </div>
          <div className="ah-actions">
            <Link className="ah-btn light" href={`/posts/${v.next.lesson.s}`}>
              {v.next.resume ? <M f={{ vi: "Đọc tiếp", en: "Continue", zh: "继续", es: "Continuar" }} /> : <M f={{ vi: "Học bài này", en: "Start lesson", zh: "开始学习", es: "Empezar" }} />}
            </Link>
            <Link className="ah-btn dark" href={`/khoa/${v.next.course.slug}`}><M f={{ vi: "Xem giáo trình", en: "Curriculum", zh: "查看课程", es: "Ver temario" }} /></Link>
          </div>
        </div>
      ) : v ? (
        <div className="ah-next">
          <p className="ah-next-k"><M f={{ vi: "Bắt đầu từ đây", en: "Start here", zh: "从这里开始", es: "Empieza aquí" }} /></p>
          <h2><M f={{ vi: "Chọn một khoá và học bài đầu tiên", en: "Pick a course and take the first lesson", zh: "选一门课，学第一课", es: "Elige un curso y haz la primera lección" }} /></h2>
          <div className="ah-actions">
            <a className="ah-btn light" href="#chon-mang"><M f={{ vi: "Chọn khoá học", en: "Choose a course", zh: "选择课程", es: "Elegir curso" }} /></a>
          </div>
        </div>
      ) : (
        <div className="ah-next ah-wait" aria-hidden />
      )}

      {v && v.courses.length > 0 && (
        <>
          <div className="ah-head">
            <h2><M f={{ vi: "Khoá học của bạn", en: "Your courses", zh: "你的课程", es: "Tus cursos" }} /></h2>
            <a href="#chon-mang"><M f={{ vi: "Thêm khoá học", en: "Add a course", zh: "添加课程", es: "Añadir curso" }} /></a>
          </div>
          <div className="ah-courses">
            {v.courses.slice(0, 6).map((c) => {
              const pct = Math.round((100 * c.done) / Math.max(1, c.lessons.length));
              return (
                <Link key={c.slug} href={`/khoa/${c.slug}`} className="ah-course">
                  <small className="muted">{c.area}</small>
                  <b>{c.name}</b>
                  <div className="ah-bar small"><span style={{ width: `${pct}%` }} /></div>
                  <small className="muted">{c.done}/{c.lessons.length} <M f={{ vi: "bài", en: "lessons", zh: "课", es: "lecciones" }} />{pct === 100 ? " · ✅" : ""}</small>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
