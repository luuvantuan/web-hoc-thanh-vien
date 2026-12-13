import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { groupByCourse } from "@/lib/course";
import { fetchPostList } from "@/lib/fetch-all";
import KeHoach from "./KeHoach";
import { isSchoolCourse } from "@/lib/site";

export const metadata: Metadata = { title: "Kế hoạch học" };

// Kế hoạch học tới một ngày đích (kiểu lịch học theo tuần của Coursera/edX) — do chính người học đặt, lưu trên máy.
export default async function KeHoachPage({ params }: { params: Promise<{ course: string }> }) {
  const { course: slug } = await params;
  await requireUser(`/ke-hoach/${slug}`);
  const course = groupByCourse(await fetchPostList()).find((c) => c.slug === slug);
  if (!course) notFound();
  const lessons = course.lessons
    .filter((l) => !/^(tổng quan)/i.test(l.shortTitle))
    .map((l) => ({ slug: l.slug as string, no: l.lessonNo ?? 0, title: l.shortTitle }));
  return (
    <div className="wrap narrow">
      <div className="crumb-line muted"><Link href={`/khoa/${slug}`}>{course.name}</Link> › Kế hoạch học</div>
      <h1>📅 Kế hoạch học · {course.name}</h1>
      <KeHoach course={slug} lessons={lessons} school={isSchoolCourse(slug)} />
    </div>
  );
}
