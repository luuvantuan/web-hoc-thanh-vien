import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { groupByCourse } from "@/lib/course";
import { extractPractice, autoGradable } from "@/lib/practice";
import { SITE, isSchoolCourse } from "@/lib/site";
import Exam from "./Exam";
import { fetchPostList } from "@/lib/fetch-all";

export async function generateMetadata({ params }: { params: Promise<{ course: string }> }): Promise<Metadata> {
  const { course } = await params;
  return { title: isSchoolCourse(course) ? `Thi thử · ${course}` : `Ôn tập tổng hợp · ${course}` };
}

// Đề thi thử của một khoá: lấy ngẫu nhiên từ ngân hàng câu hỏi của tất cả các bài.
export default async function ThiThuPage({ params, searchParams }: { params: Promise<{ course: string }>; searchParams: Promise<Record<string, string>> }) {
  const { course: slug } = await params;
  const { de } = await searchParams;
  const { supabase } = await requireUser(`/thi-thu/${slug}${de ? `?de=${de}` : ""}`);
  const list = await fetchPostList(supabase);
  const course = groupByCourse(list ?? []).find((c) => c.slug === slug);
  if (!course) notFound();

  const deLesson = de ? course.lessons.find((l) => l.slug === de) : undefined;
  const slugs = deLesson ? [deLesson.slug as string] : course.lessons.map((l) => l.slug as string);
  const { data: posts } = await supabase.from("posts").select("slug, content").in("slug", slugs);
  const bank = (posts ?? []).flatMap((p) => {
    const lesson = course.lessons.find((l) => l.slug === p.slug);
    const main = (p.content ?? "").split(/\n*<!-- (?:ml:(?:en|zh|es)|vi|en) -->\n*/)[0];
    return extractPractice(main, p.slug).items.filter(autoGradable).map((it) => ({ ...it, from: lesson?.shortTitle ?? "" }));
  });
  const grade = SITE.courses[slug]?.grade;
  // Một đề cố định: giữ thứ tự câu, thời gian lấy từ dòng "**Thời gian:** N phút" trong đề.
  const deContent = deLesson ? (posts ?? [])[0]?.content ?? "" : "";
  const minutes = Number(deContent.match(/\*\*Thời gian:\*\*\s*(\d+)/)?.[1] ?? 0) || Math.max(15, bank.length * 2);
  const preset = deLesson ? { key: `de-${deLesson.slug}`, name: deLesson.shortTitle, n: bank.length, min: minutes, note: "Làm như thi thật" } : undefined;

  const school = isSchoolCourse(slug);
  return (
    <div className="wrap narrow">
      <div className="crumb-line muted">
        {grade ? <><Link href="/mang/pho-thong">Phổ thông</Link> › <Link href={`/mang/pho-thong/lop-${grade}`}>Lớp {grade}</Link> › </> : null}
        <Link href={`/posts/${slugs[0]}`}>{course.name}</Link> › {school ? "Thi thử" : "Ôn tập tổng hợp"}
      </div>
      <h1>{school ? "📝" : "🔁"} {deLesson ? deLesson.shortTitle : `${school ? "Thi thử" : "Ôn tập tổng hợp"} · ${course.name}`}</h1>
      {bank.length < (deLesson ? 1 : 5) ? (
        <div className="card">Khoá này đang được bổ sung ngân hàng câu hỏi. Bạn quay lại sau nhé!</div>
      ) : (
        <Exam bank={bank} examKey={deLesson ? `de-${deLesson.slug}` : slug} lop={grade} preset={preset} school={school} />
      )}
    </div>
  );
}
