"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { MASTERY_CHANGED, readMastery, type Lv } from "@/lib/mastery";
import { MasteryDot } from "@/components/Mastery";

type L = { slug: string; no: number; title: string };
export const planKey = (course: string) => `ke-hoach:v1:${course}`;
const DAY = 864e5;
const iso = (d: Date) => d.toLocaleDateString("sv");
const vn = (t: number) => new Date(t).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });

export default function KeHoach({ course, lessons, school = false }: { course: string; lessons: L[]; school?: boolean }) {
  const onTap = school ? "thi thử cả khoá" : "ôn tập tổng hợp cả khoá";
  const [target, setTarget] = useState("");
  const [start, setStart] = useState(0);
  const [m, setM] = useState<Record<string, Lv>>({});

  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem(planKey(course)) ?? "null");
      if (p?.target) { setTarget(p.target); setStart(p.start ?? Date.now()); }
    } catch {}
    const load = () => setM(readMastery());
    load();
    window.addEventListener(MASTERY_CHANGED, load);
    return () => window.removeEventListener(MASTERY_CHANGED, load);
  }, [course]);

  function save(t: string) {
    setTarget(t);
    const s = Date.now();
    setStart(s);
    if (t) localStorage.setItem(planKey(course), JSON.stringify({ target: t, start: s }));
    else localStorage.removeItem(planKey(course));
  }

  // Chia các bài chưa thành thạo đều cho các tuần còn lại; tuần cuối dành để ôn tổng.
  const plan = useMemo(() => {
    if (!target) return null;
    const end = new Date(target + "T23:59:59").getTime();
    const now = Date.now();
    const left = lessons.filter((l) => (m[l.slug] ?? 0) < 3);
    const done = lessons.length - left.length;
    const weeks = Math.max(1, Math.ceil((end - now) / (7 * DAY)));
    const studyWeeks = weeks > 2 ? weeks - 1 : weeks;
    const per = Math.ceil(left.length / studyWeeks);
    const out: { from: number; to: number; items: L[]; review?: boolean }[] = [];
    for (let w = 0; w < weeks; w++) {
      const from = now + w * 7 * DAY, to = Math.min(end, from + 7 * DAY - DAY);
      const items = w < studyWeeks ? left.slice(w * per, (w + 1) * per) : [];
      out.push({ from, to, items, review: w >= studyWeeks });
    }
    return { out, done, left: left.length, weeks, per, late: end < now };
  }, [target, lessons, m]);

  const minDate = iso(new Date(Date.now() + DAY));

  return (
    <>
      <div className="card">
        <p style={{ marginTop: 0 }}>Chọn ngày bạn muốn học xong khoá này{school ? " (ví dụ ngày thi)" : ""}. Web sẽ chia các bài <b>chưa thành thạo</b> ra từng tuần. Bài nào đạt 🟢 Thành thạo sẽ tự rút khỏi kế hoạch. Kế hoạch chỉ lưu trên máy của bạn.</p>
        <label className="row" style={{ gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <span>Học xong trước ngày:</span>
          <input type="date" min={minDate} value={target} onChange={(e) => save(e.target.value)} />
          {target && <button type="button" className="btn ghost small" onClick={() => save("")}>Xoá kế hoạch</button>}
        </label>
      </div>

      {plan && (plan.late ? (
        <div className="card">Ngày đã chọn đã qua. Hãy chọn một ngày mới nhé.</div>
      ) : (
        <>
          <div className="card msum">
            <div className="msum-top"><b>Đã thành thạo {plan.done}/{lessons.length} bài</b><span className="muted small">còn {plan.weeks} tuần · khoảng {plan.per} bài/tuần</span></div>
            <div className="msum-bar"><span className="m3" style={{ width: `${(plan.done / lessons.length) * 100}%` }} /></div>
            {plan.per > 6 && <p className="small" style={{ margin: 0 }}>⚠️ Mỗi tuần hơi nhiều bài. Nếu được, hãy chọn ngày xa hơn — học đều mỗi ngày một chút sẽ nhớ lâu hơn học dồn.</p>}
            {plan.left === 0 && <p style={{ margin: 0 }}>🎉 Bạn đã thành thạo mọi bài. Dùng thời gian còn lại để <Link href={`/thi-thu/${course}`}>{onTap}</Link> và ôn lại cho lên 🟣 Làm chủ.</p>}
          </div>
          {plan.out.map((w, i) => (
            <div key={i} className={`card kh-week${i === 0 ? " now" : ""}`}>
              <b>{i === 0 ? "📌 Tuần này" : `Tuần ${i + 1}`}</b> <span className="muted small">({vn(w.from)} – {vn(w.to)})</span>
              {w.review ? (
                <p className="small" style={{ margin: "6px 0 0" }}>🔁 Ôn tổng: <Link href={`/thi-thu/${course}`}>{onTap}</Link>, làm <Link href="/thach-dau">thách đấu mỗi ngày</Link>, ôn lại các bài chưa 🟣 Làm chủ.</p>
              ) : w.items.length ? (
                <ul className="kh-list">
                  {w.items.map((l) => (
                    <li key={l.slug}><MasteryDot slug={l.slug} /> <Link href={`/posts/${l.slug}`}>Bài {l.no}. {l.title}</Link></li>
                  ))}
                </ul>
              ) : (
                <p className="small muted" style={{ margin: "6px 0 0" }}>Không có bài mới — ôn lại và làm thách đấu.</p>
              )}
            </div>
          ))}
        </>
      ))}
    </>
  );
}
