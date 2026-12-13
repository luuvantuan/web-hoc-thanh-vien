import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { groupByCourse } from "@/lib/course";
import { extractPractice, autoGradable } from "@/lib/practice";
import { SITE } from "@/lib/site";
import { fetchPostList } from "@/lib/fetch-all";
import DanhGia, { type BankLesson } from "./DanhGia";

export async function generateMetadata({ params }: { params: Promise<{ course: string }> }): Promise<Metadata> {
  const { course } = await params;
  return { title: `Tự đánh giá · ${course}` };
}

// Tự đánh giá đầu vào: mỗi bài trong khoá rút 1–2 câu → biết mình vững bài nào, cần học bài nào.
// Dành cho chính người học: không bấm giờ, có nút "chưa học phần này", kết quả chỉ lưu trên máy.
export default async function DanhGiaPage({ params }: { params: Promise<{ course: string }> }) {
  const { course: slug } = await params;
  const { supabase } = await requireUser(`/danh-gia/${slug}`);
  const list = await fetchPostList(supabase);
  const course = groupByCourse(list ?? []).find((c) => c.slug === slug);
  if (!course) notFound();

  const lessons = course.lessons.filter((l) => !/^(ôn tập|ôn thi|tổng quan)/i.test(l.shortTitle));
  const { data: posts } = await supabase.from("posts").select("slug, content").in("slug", lessons.map((l) => l.slug as string));
  const bySlug = new Map((posts ?? []).map((p) => [p.slug, p.content ?? ""]));
  const bank: BankLesson[] = lessons
    .map((l) => ({
      slug: l.slug as string,
      no: l.lessonNo ?? 0,
      title: l.shortTitle,
      items: extractPractice(bySlug.get(l.slug) ?? "", l.slug as string).items.filter(autoGradable),
    }))
    .filter((l) => l.items.length > 0);
  const grade = SITE.courses[slug]?.grade;

  return (
    <div className="wrap narrow">
      <div className="crumb-line muted">
        {grade ? <><Link href="/mang/pho-thong">Phổ thông</Link> › <Link href={`/mang/pho-thong/lop-${grade}`}>Lớp {grade}</Link> › </> : null}
        <Link href={`/khoa/${slug}`}>{course.name}</Link> › Tự đánh giá
      </div>
      <h1>🧭 Tự đánh giá · {course.name}</h1>
      {bank.length < 3 ? (
        <div className="card">Khoá này chưa đủ câu hỏi để tự đánh giá. Bạn quay lại sau nhé!</div>
      ) : (
        <DanhGia bank={bank} course={slug} lop={grade} />
      )}
    </div>
  );
}
