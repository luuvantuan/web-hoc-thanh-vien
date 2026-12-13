import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteBlogPost, duplicateBlogPost, saveBlogPost } from "../../actions";
import ConfirmButton from "@/components/ConfirmButton";
import ImageField from "@/components/ImageField";
import LessonEditor from "@/components/LessonEditor";
import AutoTranslate from "@/components/admin/AutoTranslate";
import BlogPublishBox from "@/components/admin/BlogPublishBox";
import BlogSeoBox from "@/components/admin/BlogSeoBox";
import { requireAdmin } from "@/lib/auth";
import { SITE } from "@/lib/site";
import { followStats, sendState } from "@/lib/blog-follow";
import type { BlogPost } from "@/lib/blog";

const LANG_NAME = { en: "English", zh: "简体中文 (phồn thể tự đổi từ bản này)", es: "Español" } as const;
const SAVED: Record<string, string> = {
  draft: "Đã lưu nháp.",
  published: "Đã đăng bài.",
  scheduled: "Đã lên lịch: bài tự hiện trên blog khi tới giờ (chậm nhất khoảng 5 phút).",
  copied: "Đã tạo bản sao ở dạng nháp. Sửa tiêu đề và đường dẫn rồi lưu.",
};

// Trình soạn bài blog kiểu WordPress: cột trái viết bài, cột phải hộp Đăng bài, ảnh đại diện, xem trước Google.
export default async function EditBlogPost({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { id } = await params;
  const { error, saved } = await searchParams;
  const { supabase } = await requireAdmin();
  const isNew = id === "new";
  const { data } = isNew ? { data: null } : await supabase.from("blog_posts").select("*").eq("id", id).maybeSingle();
  const post = data as BlogPost | null;
  const [stats, send] = await Promise.all([followStats(), post ? sendState(post.id) : Promise.resolve(null)]);
  if (!isNew && !post) notFound();
  const live = !!post?.published && (!post.published_at || Date.parse(post.published_at) <= Date.now());

  return (
    <div className="wrap">
      <Link href="/admin/blog" className="muted">← Tất cả bài viết</Link>
      <div className="row" style={{ justifyContent: "space-between", marginTop: 12 }}>
        <h1 style={{ margin: 0 }}>{isNew ? "Viết bài mới" : "Sửa bài viết"}</h1>
        <span className="row" style={{ gap: 12 }}>
          {live && <Link href={`/blog/${post!.slug}`} target="_blank">Xem bài trên trang ↗</Link>}
          {!isNew && <Link href="/admin/blog/new" className="btn small ghost">+ Bài mới</Link>}
        </span>
      </div>
      {error && <div className="alert">{error}</div>}
      {saved && SAVED[saved] && (
        <div className="alert ok">
          {SAVED[saved]} {saved === "published" && post && <Link href={`/blog/${post.slug}`} target="_blank"><b>Xem bài →</b></Link>}
        </div>
      )}

      <form action={saveBlogPost} className="blog-ed">
        <input type="hidden" name="id" value={post?.id ?? ""} />
        <div className="stack blog-ed-main">
          <input name="title" required defaultValue={post?.title ?? ""} placeholder="Tiêu đề bài viết" className="blog-ed-title" aria-label="Tiêu đề" />
          <label className="small">
            Đường dẫn: <span className="muted">{SITE.url.replace(/^https?:\/\//, "")}/blog/</span>
            <input name="slug" defaultValue={post?.slug} placeholder="tự tạo từ tiêu đề" className="blog-ed-slug" />
            {post?.published && <span className="muted"> Đổi đường dẫn bài đã đăng sẽ làm hỏng link đã chia sẻ.</span>}
          </label>
          <div className="card stack">
            <LessonEditor name="content" defaultValue={post?.content ?? ""} />
          </div>
          <label>
            Mô tả ngắn <span className="muted small">(hiện trong danh sách bài, trên Google và khi chia sẻ Facebook; nên 120–160 ký tự)</span>
            <textarea name="excerpt" rows={2} defaultValue={post?.excerpt ?? ""} />
          </label>
          <div className="card stack">
            <AutoTranslate mode="blog" />
            <details data-ban-dich>
              <summary style={{ cursor: "pointer" }}><b>Bản dịch</b> <span className="muted">— để trống thì trang hiện bản tiếng Việt kèm ghi chú</span></summary>
              {(["en", "zh", "es"] as const).map((l) => (
                <fieldset key={l} className="stack" style={{ marginTop: 12 }}>
                  <legend><b>{LANG_NAME[l]}</b></legend>
                  <label>Tiêu đề<input name={`title_${l}`} defaultValue={post?.ml?.[l]?.title ?? ""} /></label>
                  <label>Mô tả ngắn<input name={`excerpt_${l}`} defaultValue={post?.ml?.[l]?.excerpt ?? ""} /></label>
                  <label>Nội dung (Markdown)<textarea name={`content_${l}`} rows={10} defaultValue={post?.ml?.[l]?.content ?? ""} /></label>
                </fieldset>
              ))}
            </details>
          </div>
        </div>

        <aside className="stack blog-ed-side">
          <BlogPublishBox init={{ published: !!post?.published, publishedAt: post?.published_at ?? null, isNew, slug: post?.slug ?? "" }} follow={{ ...stats, send }} />
          <div className="card stack blog-side-box">
            <ImageField name="image" defaultValue={post?.image ?? ""} label="Ảnh đại diện" />
          </div>
          <BlogSeoBox site={SITE.url} init={{ focus: post?.focus_kw ?? "", title: post?.seo_title ?? "", desc: post?.seo_desc ?? "" }} />
        </aside>
      </form>

      {post && (
        <div className="row" style={{ gap: 12, marginTop: 16 }}>
          <form action={duplicateBlogPost}>
            <input type="hidden" name="id" value={post.id} />
            <button className="btn small ghost">Nhân bản bài này</button>
          </form>
          <form action={deleteBlogPost}>
            <input type="hidden" name="id" value={post.id} />
            <ConfirmButton className="btn danger small" message="Xoá hẳn bài blog này? Không khôi phục được.">Xoá bài</ConfirmButton>
          </form>
        </div>
      )}
    </div>
  );
}
