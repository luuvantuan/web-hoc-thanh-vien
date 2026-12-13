import { SITE, AREAS } from "@/lib/site";
import { groupByCourse } from "@/lib/course";
import { fetchPostList } from "@/lib/fetch-all";
import { ogImage, ogSize, ogContentType } from "@/lib/og";

export const alt = "Giới thiệu khoá học";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = groupByCourse(await fetchPostList()).find((c) => c.slug === slug);
  const meta = SITE.courses[slug];
  const area = AREAS.find((a) => a.key === meta?.area);
  const kicker = [meta?.grade ? `Lớp ${meta.grade}` : area?.name, course ? `${course.lessons.length} bài` : ""].filter(Boolean).join(" · ");
  return ogImage({ kicker, title: course?.name ?? SITE.name, sub: meta?.subtitle });
}
