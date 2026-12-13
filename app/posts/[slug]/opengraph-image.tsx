import { SITE } from "@/lib/site";
import { groupByCourse } from "@/lib/course";
import { fetchPostList } from "@/lib/fetch-all";
import { ogImage, ogSize, ogContentType } from "@/lib/og";

export const alt = "Bài học";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = groupByCourse(await fetchPostList()).find((c) => c.lessons.some((l) => l.slug === slug));
  const lesson = course?.lessons.find((l) => l.slug === slug);
  return ogImage({ kicker: course?.name, title: lesson?.shortTitle ?? SITE.name, sub: lesson?.excerpt ?? undefined });
}
