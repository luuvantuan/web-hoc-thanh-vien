// Trang chủ kiểu app: từ các bài người học đã mở / đã học xong, trả về khoá chứa chúng kèm danh sách bài.
// Chỉ đọc danh sách bài đã đăng (công khai, lưu đệm 10 phút). Không cần đăng nhập, không ghi gì.
import { NextResponse } from "next/server";
import { fetchPostList } from "@/lib/fetch-all";
import { groupByCourse } from "@/lib/course";
import { loadSiteConfig } from "@/lib/site-config-server";
import { courseArea, courseHidden, orderedAreas } from "@/lib/site-config";

const SLUG = /^[a-z0-9][a-z0-9-]{0,199}$/;

export async function GET(req: Request) {
  const want = (new URL(req.url).searchParams.get("s") ?? "").split(",").filter((s) => SLUG.test(s)).slice(0, 40);
  if (!want.length) return NextResponse.json({ courses: [] });
  let posts: { slug: string; title: string }[], cfg: Awaited<ReturnType<typeof loadSiteConfig>>;
  try {
    [posts, cfg] = await Promise.all([fetchPostList<{ slug: string; title: string }>(), loadSiteConfig()]);
  } catch {
    return NextResponse.json({ courses: [] }, { status: 503 });
  }
  const areas = new Map(orderedAreas(cfg, true).map((a) => [a.key, a.name]));
  const wanted = new Set(want);
  const courses = groupByCourse(posts)
    .filter((c) => c.courseNo !== null && !courseHidden(c.slug, cfg) && c.lessons.some((l) => wanted.has(l.slug)))
    .slice(0, 12)
    .map((c) => {
      const area = courseArea(c.slug, cfg);
      return {
        slug: c.slug,
        name: c.name,
        area: area ? areas.get(area) ?? "" : "",
        lessons: c.lessons.map((l) => ({ s: l.slug, t: l.shortTitle, n: l.lessonNo })),
      };
    });
  return NextResponse.json({ courses }, { headers: { "Cache-Control": "private, max-age=60" } });
}
