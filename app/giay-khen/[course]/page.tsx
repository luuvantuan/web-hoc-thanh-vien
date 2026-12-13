import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { groupByCourse } from "@/lib/course";
import { fetchPostList } from "@/lib/fetch-all";
import { SITE } from "@/lib/site";
import GiayKhen from "./GiayKhen";

export const metadata: Metadata = { title: "Giấy khen" };

// Giấy khen tự in khi đã thành thạo mọi bài của khoá — phần thưởng cho chính mình, không phải chứng chỉ chính thức.
export default async function GiayKhenPage({ params }: { params: Promise<{ course: string }> }) {
  const { course: slug } = await params;
  const { profile } = await requireUser(`/giay-khen/${slug}`);
  const course = groupByCourse(await fetchPostList()).find((c) => c.slug === slug);
  if (!course) notFound();
  const slugs = course.lessons.filter((l) => !/^(tổng quan)/i.test(l.shortTitle)).map((l) => l.slug as string);
  return <GiayKhen course={slug} courseName={course.name} slugs={slugs} name={profile?.full_name ?? ""} site={SITE.name} />;
}
