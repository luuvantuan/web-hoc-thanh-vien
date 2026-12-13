import Link from "next/link";
import BoCuc, { type CourseRow } from "@/components/admin/BoCuc";
import { requireAdmin } from "@/lib/auth";
import { groupByCourse } from "@/lib/course";
import { fetchAll } from "@/lib/fetch-all";
import { SITE } from "@/lib/site";
import { codeArea, orderedAreas } from "@/lib/site-config";
import { readSiteConfigRaw } from "@/lib/site-config-server";
import { listTrash, type TrashItem } from "@/lib/trash-server";

type P = { id: string; title: string; slug: string; is_free: boolean; published: boolean };

// Trang bố cục: sắp xếp, ẩn hiện, thêm và xoá mảng; tạo và xoá khoá; xếp khoá vào mảng; bật miễn phí hay chỉ thành viên;
// kéo thả thứ tự bài; Thùng rác để khôi phục bài, khoá, mảng đã xoá.
export default async function BoCucPage() {
  const { supabase } = await requireAdmin();
  const [posts, cfg, trash] = await Promise.all([
    fetchAll<P>(supabase, "posts", "id, title, slug, is_free, published"),
    readSiteConfigRaw(),
    listTrash().catch((): TrashItem[] | null => null),
  ]);
  const courses: CourseRow[] = groupByCourse(posts)
    .filter((c) => c.courseNo !== null)
    .map((c) => ({
      slug: c.slug,
      courseNo: c.courseNo,
      name: c.name,
      codeArea: codeArea(c.slug) ?? null,
      codeOrder: SITE.courses[c.slug]?.order ?? c.courseNo ?? 99999,
      lessons: c.lessons.map((l) => ({ id: l.id, slug: l.slug, no: l.lessonNo, title: l.shortTitle, free: l.is_free, published: l.published })),
    }));
  const nextCourseNo = Math.max(0, ...courses.map((c) => c.courseNo ?? 0)) + 1;

  return (
    <div className="wrap">
      <Link href="/admin" className="crumb">← Quản trị</Link>
      <h1>Bố cục mảng, khoá và bài</h1>
      {cfg === null ? (
        <p className="alert">Chưa đọc được bố cục đã lưu, nên chưa sửa được lúc này. Tải lại trang sau ít phút.</p>
      ) : (
        <BoCuc
          initialConfig={cfg}
          areas={orderedAreas(cfg, true).map((a) => ({ key: a.key, name: a.name, desc: a.desc, custom: a.custom }))}
          builtInNames={Object.fromEntries(orderedAreas({}, true).map((a) => [a.key, a.name]))}
          courses={courses}
          freeMode={SITE.freeMode}
          nextCourseNo={nextCourseNo}
          trash={trash}
        />
      )}
    </div>
  );
}
