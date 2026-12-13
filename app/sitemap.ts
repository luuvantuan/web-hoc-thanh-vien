import type { MetadataRoute } from "next";
import { LANGS, SITE } from "@/lib/site";
import { courseHidden, orderedAreas } from "@/lib/site-config";
import { loadSiteConfig } from "@/lib/site-config-server";
import { GRADES } from "@/lib/pho-thong";
import { groupByCourse } from "@/lib/course";
import { fetchPostList } from "@/lib/fetch-all";
import { listBlogPosts } from "@/lib/blog";

// sitemap.xml — các trang xem được khi chưa đăng nhập (bài học cần đăng nhập nên không đưa vào).
export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const u = (p: string) => `${SITE.url}${p}`;
  const now = new Date();
  const cfg = await loadSiteConfig();
  const pages: MetadataRoute.Sitemap = [
    { url: u("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: u("/posts"), lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    ...orderedAreas(cfg).map((a) => ({ url: u(`/mang/${a.key}`), lastModified: now, changeFrequency: "weekly" as const, priority: 0.9 })),
    ...LANGS.map((l) => ({ url: u(`/mang/ngoai-ngu/${l.key}`), lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...GRADES.map((g) => ({ url: u(`/mang/pho-thong/lop-${g}`), lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...["/luyen-thi", "/tu-dien-anh", "/tu-dien-tbn", "/viet-chu", "/bai-tap", "/thach-dau", "/mien-tru-trach-nhiem"].map((p) => ({
      url: u(p), lastModified: now, changeFrequency: "monthly" as const, priority: 0.5,
    })),
  ];
  let courses: MetadataRoute.Sitemap = [];
  try {
    courses = groupByCourse(await fetchPostList()).filter((c) => !courseHidden(c.slug, cfg)).map((c) => ({
      url: u(`/khoa/${c.slug}`), lastModified: now, changeFrequency: "weekly" as const, priority: 0.7,
    }));
  } catch {
    // Không lấy được danh sách khoá thì vẫn trả các trang cố định.
  }
  let blog: MetadataRoute.Sitemap = [];
  try {
    blog = [
      { url: u("/blog"), lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 },
      ...(await listBlogPosts()).map((p) => ({
        url: u(`/blog/${p.slug}`), lastModified: new Date(p.updated_at), changeFrequency: "monthly" as const, priority: 0.6,
      })),
    ];
  } catch {}
  return [...pages, ...courses, ...blog];
}
