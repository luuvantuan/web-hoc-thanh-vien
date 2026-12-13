import Link from "next/link";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { groupByCourse } from "@/lib/course";
import { EXAM_KINDS, LUYEN_THI, ltSlug } from "@/lib/luyen-thi";
import { fetchPostList } from "@/lib/fetch-all";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Luyện thi tốt nghiệp, đánh giá năng lực, vào lớp 10" };

// Trang tổng của khu Luyện thi: nhóm theo kì thi, mỗi bộ đề một thẻ.
export default async function LuyenThi() {
  const { supabase } = await getSession();
  const list = await fetchPostList(supabase);
  const courses = groupByCourse(list ?? []);
  const bySlug = new Map(courses.map((c) => [c.slug, c]));

  return (
    <div className="wrap">
      <div className="crumb-line muted"><Link href="/mang/pho-thong">Phổ thông</Link> › Luyện thi</div>
      <h1>🎯 Luyện thi</h1>
      <p className="muted" style={{ maxWidth: 760 }}>
        Kho đề luyện có <b>lời giải chi tiết</b>, nhiều câu có <b>2–3 cách giải</b>. Mỗi đề làm được theo hai cách: đọc từng câu,
        bấm kiểm tra và xem lời giải ngay; hoặc bấm <b>"Làm đề như thi thật"</b> để có đồng hồ đếm ngược và chấm điểm khi nộp bài.
      </p>
      <nav className="lt-menu" aria-label="Chọn kì thi">
        {EXAM_KINDS.map((k) => {
          const items = LUYEN_THI.filter((c) => c.kind === k.key);
          const de = items.reduce((n, c) => n + Math.max((bySlug.get(ltSlug(c.name))?.lessons.length ?? 1) - 1, 0), 0);
          return (
            <a key={k.key} href={`#${k.key}`} className={`card lt-menu-item lt-${k.key}`}>
              <span className="lt-menu-icon" aria-hidden>{k.icon}</span>
              <b>{k.name}</b>
              <span className="muted small">{k.short}</span>
              <span className="lt-count">{k.key === "so-tay" ? `${items.length} bộ thẻ` : `${items.length} môn · ${de} đề`} →</span>
            </a>
          );
        })}
      </nav>
      <div className="alert">
        Đề do {SITE.name} biên soạn để luyện tập, bám sát dạng câu hỏi của các kì thi. Số câu mỗi đề có thể ít hơn đề thật;
        cấu trúc chính thức mỗi năm, các em xem thông báo của Bộ Giáo dục và Đào tạo và của trường tổ chức thi.
      </div>
      {EXAM_KINDS.map((k) => {
        const items = LUYEN_THI.filter((c) => c.kind === k.key);
        return (
          <section key={k.key} id={k.key} className="lt-section">
            <h2>{k.icon} {k.name}</h2>
            <p className="muted">{k.desc}</p>
            <div className="lt-grid">
              {items.map((c) => {
                const g = bySlug.get(ltSlug(c.name));
                const n = g ? g.lessons.length : 0;
                return g ? (
                  <Link key={c.no} href={`/khoa/${g.slug}`} className="card lt-card">
                    <b>{c.subject}</b>
                    <span className="muted small">{c.subtitle}</span>
                    <span className="lt-count">{k.key === "so-tay" ? "Bộ thẻ nhớ" : `${Math.max(n - 1, 0)} đề`} →</span>
                  </Link>
                ) : (
                  <div key={c.no} className="card lt-card soon">
                    <b>{c.subject}</b>
                    <span className="muted small">Đang biên soạn</span>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
