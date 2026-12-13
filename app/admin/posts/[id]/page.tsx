import Link from "next/link";
import { notFound } from "next/navigation";
import { deletePost, savePost } from "../../actions";
import CourseFields, { type CourseOption } from "@/components/CourseFields";
import ConfirmButton from "@/components/ConfirmButton";
import LessonEditor from "@/components/LessonEditor";
import AutoTranslate from "@/components/admin/AutoTranslate";
import { isMlArea } from "@/lib/ml";
import { requireAdmin } from "@/lib/auth";
import { groupByCourse, parseTitle } from "@/lib/course";
import { AREAS, SITE } from "@/lib/site";
import { fetchAll } from "@/lib/fetch-all";

// Thứ tự mảng trong ô chọn khoá; "Khác" xuống cuối.
const areaRank = (name: string) => { const i = AREAS.findIndex((a) => a.name === name); return i < 0 ? 99 : i; };

export default async function EditPost({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { id } = await params;
  const { error, course: preset } = await searchParams;
  const { supabase } = await requireAdmin();
  const isNew = id === "new";
  const [{ data: post }, all] = await Promise.all([
    isNew ? Promise.resolve({ data: null }) : supabase.from("posts").select("*").eq("id", id).single(),
    fetchAll(supabase, "posts", "title", { column: "id" }),
  ]);
  if (!isNew && !post) notFound();

  const courses: CourseOption[] = groupByCourse(all ?? [])
    .filter((c) => c.courseNo !== null)
    .map((c) => ({
      no: c.courseNo!,
      name: c.courseName!,
      maxLesson: Math.max(0, ...c.lessons.map((l) => l.lessonNo ?? 0)),
      area: AREAS.find((a) => a.key === SITE.courses[c.slug]?.area)?.name ?? "Khác",
    }))
    .sort((a, b) => areaRank(a.area) - areaRank(b.area) || a.no - b.no);
  // Bài mới mở từ nút "+ Thêm bài" của một khoá: chọn sẵn khoá đó.
  const presetCourse = isNew && preset ? courses.find((c) => String(c.no) === preset) : undefined;
  const current = post
    ? parseTitle(post.title)
    : presetCourse
      ? { courseNo: presetCourse.no, courseName: presetCourse.name, lessonNo: presetCourse.maxLesson + 1, shortTitle: "" }
      : null;

  // Bài thuộc mảng đa ngôn ngữ: có nút dịch tự động (bản dịch nằm sau <!-- ml:en|zh|es --> trong nội dung).
  const courseSlug = current?.courseNo != null ? groupByCourse(all ?? []).find((c) => c.courseNo === current.courseNo)?.slug : undefined;
  const mlLesson = !!courseSlug && isMlArea(SITE.courses[courseSlug]?.area);

  return (
    <div className="wrap narrow">
      <Link href="/admin" className="muted">← Quản trị</Link>
      <h1 style={{ marginTop: 12 }}>{isNew ? "Bài mới" : "Sửa bài"}</h1>
      {error && <div className="alert">{error}</div>}
      {post && (
        <p className="muted" style={{ marginTop: -8 }}>
          <Link href={`/posts/${post.slug}`} target="_blank">Xem bài trên trang ↗</Link>
        </p>
      )}
      <form action={savePost} className="stack card">
        <input type="hidden" name="id" value={post?.id ?? ""} />
        <CourseFields courses={courses} current={current} />
        <label>Mô tả ngắn (ai cũng thấy, hiện dưới tên bài)<input name="excerpt" defaultValue={post?.excerpt ?? ""} /></label>
        <label>
          Video đầu bài (không bắt buộc): link YouTube, Vimeo hoặc link nhúng Bunny Stream
          <input name="video_url" defaultValue={post?.video_url ?? ""} placeholder="https://www.youtube.com/watch?v=…" />
        </label>
        <div style={{ display: "grid", gap: 6 }}>
          <b style={{ fontSize: 14 }}>Nội dung bài học</b>
          <LessonEditor name="content" defaultValue={post?.content ?? ""} />
        </div>
        {mlLesson && <AutoTranslate mode="lesson" />}
        <details>
          <summary className="muted" style={{ cursor: "pointer", fontSize: 14 }}>Tuỳ chọn nâng cao</summary>
          <label style={{ marginTop: 10 }}>
            Đường dẫn (để trống sẽ tự tạo từ tiêu đề; đổi đường dẫn bài cũ sẽ làm hỏng link đã chia sẻ)
            <input name="slug" defaultValue={post?.slug} placeholder="vd: k2-bai-1-so-dem" />
          </label>
        </details>
        <label className="inline"><input type="checkbox" name="is_free" defaultChecked={post?.is_free} /> Miễn phí (ai cũng xem được — dùng làm bài học thử)</label>
        <label className="inline"><input type="checkbox" name="published" defaultChecked={post?.published ?? true} /> Đăng ngay (bỏ chọn để lưu nháp)</label>
        <button className="btn">Lưu bài</button>
      </form>
      {!isNew && (
        <form action={deletePost} style={{ marginTop: 16 }}>
          <input type="hidden" name="id" value={post!.id} />
          <ConfirmButton className="btn danger small" message="Chuyển bài này vào Thùng rác? Khôi phục được trong 30 ngày ở trang Bố cục.">Xoá bài</ConfirmButton>
        </form>
      )}
    </div>
  );
}
