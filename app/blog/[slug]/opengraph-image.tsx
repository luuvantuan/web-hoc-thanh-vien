import { SITE } from "@/lib/site";
import { getBlogPost } from "@/lib/blog";
import { ogImage, ogSize, ogContentType } from "@/lib/og";

export const alt = "Bài viết";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getBlogPost(slug);
  return ogImage({ kicker: "Blog", title: p?.title ?? SITE.name, sub: p?.excerpt || undefined });
}
