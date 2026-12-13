"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { processDueSends, queueSend } from "@/lib/blog-follow";
import { pingIndexNow } from "@/lib/seo";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { trashPosts } from "@/lib/trash-server";

const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// Ghép tiêu đề theo mẫu lib/course.ts: "Khoá N · Tên khoá · Bài M: Tên bài".
function composeTitle(f: FormData): string {
  const get = (k: string) => String(f.get(k) ?? "").trim();
  const lessonTitle = get("lesson_title");
  if (!lessonTitle) return "";
  let course = get("course"); // "N|Tên khoá", "new" hoặc "" (bài lẻ)
  if (course === "new") {
    const no = parseInt(get("new_course_no"), 10);
    const name = get("new_course_name");
    course = no && name ? `${no}|${name}` : "";
  }
  if (!course) return lessonTitle;
  const [no, name] = course.split("|");
  const lessonNo = parseInt(get("lesson_no"), 10) || 1;
  return `Khoá ${no} · ${name} · Bài ${lessonNo}: ${lessonTitle}`;
}

const BUCKET = "lesson-images";

// Tạo link tải ảnh lên (ký sẵn, dùng 1 lần). Trình duyệt tải thẳng lên Supabase Storage, không qua server.
export async function createImageUpload(fileName: string, contentType: string) {
  await requireAdmin();
  if (!/^image\/(png|jpeg|webp|gif)$/.test(contentType)) throw new Error("Chỉ nhận ảnh PNG, JPG, WEBP, GIF");
  const ext = (fileName.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "jpg";
  const base = slugify(fileName.replace(/\.[^.]+$/, "")).slice(0, 40) || "anh";
  const d = new Date();
  const path = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${base}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const storage = createAdminClient().storage.from(BUCKET);
  const { data, error } = await storage.createSignedUploadUrl(path);
  if (error || !data) throw new Error(error?.message ?? "Không tạo được link tải ảnh");
  return { path, token: data.token, publicUrl: storage.getPublicUrl(path).data.publicUrl };
}

export async function savePost(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const title = composeTitle(formData);
  if (!title) redirect(`/admin/posts/${id || "new"}?error=${encodeURIComponent("Thiếu tên bài")}`);
  const row = {
    title,
    slug: slugify(String(formData.get("slug") || title)),
    excerpt: String(formData.get("excerpt") ?? ""),
    content: String(formData.get("content") ?? ""),
    video_url: String(formData.get("video_url") ?? "").trim() || null,
    is_free: formData.get("is_free") === "on",
    published: formData.get("published") === "on",
    updated_at: new Date().toISOString(),
  };
  const { error } = id
    ? await supabase.from("posts").update(row).eq("id", id)
    : await supabase.from("posts").insert(row);
  if (error) redirect(`/admin/posts/${id || "new"}?error=${encodeURIComponent(error.message)}`);
  updateTag("posts");
  revalidatePath("/", "layout");
  redirect(`/admin?saved=${encodeURIComponent(row.slug)}`);
}

export async function deletePost(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id"));
  const { data } = await supabase.from("posts").select("title").eq("id", id).maybeSingle();
  // Cất vào thùng rác trước (khôi phục được 30 ngày ở trang Bố cục), cất không được thì không xoá.
  await trashPosts(supabase, [id], "lesson", (data?.title as string) ?? "Bài");
  updateTag("posts");
  revalidatePath("/", "layout");
  redirect("/admin");
}

function revalidateBlog() {
  revalidatePath("/blog", "layout");
  revalidatePath("/sitemap.xml");
}

// Lưu bài blog. Nút bấm gửi intent: "draft" (lưu nháp) hoặc "publish" (đăng / cập nhật / lên lịch).
// publish_at (ISO, do ô hẹn giờ phía trình duyệt điền) ở tương lai thì bài chỉ hiện từ lúc đó.
export async function saveBlogPost(formData: FormData) {
  const { supabase } = await requireAdmin();
  const get = (k: string) => String(formData.get(k) ?? "").trim();
  const id = get("id");
  // Lưu từ khung "Cài đặt & SEO" ngay trên trang blog: quay lại trang bài, không đụng nội dung và bản dịch (sửa theo từng khối).
  const onBlog = get("from") === "blog";
  const metaOnly = formData.get("meta_only") === "1";
  const back = (msg: string) =>
    redirect(onBlog ? `/blog/${get("old_slug") || get("slug")}?error=${encodeURIComponent(msg)}#cai-dat` : `/admin/blog/${id || "new"}?error=${encodeURIComponent(msg)}`);
  const title = get("title");
  if (!title) back("Thiếu tiêu đề");
  const ml: Record<string, { title?: string; excerpt?: string; content?: string }> = {};
  for (const l of ["en", "zh", "es"]) {
    const t = { title: get(`title_${l}`), excerpt: get(`excerpt_${l}`), content: String(formData.get(`content_${l}`) ?? "") };
    if (t.title || t.excerpt || t.content.trim()) ml[l] = t;
  }
  const intent = get("intent");
  const published = intent ? intent === "publish" : formData.get("published") === "on";
  const row = {
    title,
    slug: slugify(get("slug") || title),
    excerpt: get("excerpt"),
    ...(metaOnly ? {} : { content: String(formData.get("content") ?? ""), ml }),
    image: get("image") || null,
    seo_title: get("seo_title").slice(0, 120),
    seo_desc: get("seo_desc").slice(0, 300),
    focus_kw: get("focus_kw").slice(0, 80),
    published,
    updated_at: new Date().toISOString(),
  };
  const { data: old } = id ? await supabase.from("blog_posts").select("published_at").eq("id", id).maybeSingle() : { data: null };
  const at = get("publish_at");
  const chosen = at && !Number.isNaN(Date.parse(at)) ? new Date(at).toISOString() : null;
  // Không hẹn giờ: bài đăng giữ giờ đăng cũ (nếu đã qua), bài từng hẹn giờ mà bỏ hẹn thì đăng ngay.
  const oldAt: string | null = old?.published_at ?? null;
  const published_at = chosen ?? (published ? (oldAt && Date.parse(oldAt) <= Date.now() ? oldAt : new Date().toISOString()) : oldAt);
  const res = id
    ? await supabase.from("blog_posts").update({ ...row, published_at }).eq("id", id).select("id").single()
    : await supabase.from("blog_posts").insert({ ...row, published_at }).select("id").single();
  if (res.error) back(res.error.code === "23505" ? "Đường dẫn này đã có bài khác dùng" : res.error.message);
  revalidateBlog();
  // Ô "Gửi email cho người theo dõi": mỗi bài chỉ gửi một lần; bài hẹn giờ thì gửi khi tới giờ.
  if (published && formData.get("notify") === "on") {
    await queueSend(res.data!.id).catch(() => {});
    after(() => processDueSends().catch((e) => console.error("blog-follow", e)));
  }
  const state = !published ? "draft" : published_at && Date.parse(published_at) > Date.now() ? "scheduled" : "published";
  // Bài đã lên trang: báo Bing (và các máy dùng IndexNow) vào đọc ngay. Google tự đọc qua sitemap.
  if (state === "published") after(() => pingIndexNow([`/blog/${row.slug}`, "/blog"]).catch((e) => console.error("indexnow", e)));
  if (onBlog) {
    revalidatePath(`/blog/${row.slug}`);
    redirect(`/blog/${row.slug}?saved=${state}`);
  }
  redirect(`/admin/blog/${res.data!.id}?saved=${state}`);
}

// Nút "＋ Viết bài mới" trên trang blog: tạo bản nháp trống rồi mở ngay trang bài để viết theo từng khối.
export async function createBlogDraft() {
  const { supabase } = await requireAdmin();
  const slug = `bai-moi-${crypto.randomUUID().slice(0, 6)}`;
  const { error } = await supabase.from("blog_posts").insert({ title: "Bài viết mới", slug, content: "", published: false });
  if (error) redirect(`/blog?error=${encodeURIComponent(error.message)}`);
  redirect(`/blog/${slug}?moi=1`);
}

export async function deleteBlogPost(formData: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("blog_posts").delete().eq("id", String(formData.get("id")));
  revalidateBlog();
  redirect("/admin/blog?done=deleted");
}

// Nhân bản một bài thành bản nháp mới (đường dẫn thêm -ban-sao).
export async function duplicateBlogPost(formData: FormData) {
  const { supabase } = await requireAdmin();
  const { data: p } = await supabase.from("blog_posts").select("*").eq("id", String(formData.get("id"))).maybeSingle();
  if (!p) redirect("/admin/blog");
  let slug = `${p.slug}-ban-sao`;
  for (let n = 2; n < 50; n++) {
    const { count } = await supabase.from("blog_posts").select("id", { count: "exact", head: true }).eq("slug", slug);
    if (!count) break;
    slug = `${p.slug}-ban-sao-${n}`;
  }
  const { data, error } = await supabase.from("blog_posts").insert({
    title: `${p.title} (bản sao)`, slug, excerpt: p.excerpt, content: p.content, ml: p.ml, image: p.image,
    seo_title: p.seo_title ?? "", seo_desc: p.seo_desc ?? "", focus_kw: p.focus_kw ?? "",
    published: false, published_at: null,
  }).select("id").single();
  if (error) redirect(`/admin/blog?error=${encodeURIComponent(error.message)}`);
  redirect(`/admin/blog/${data!.id}?saved=copied`);
}

// Thao tác hàng loạt trong danh sách bài blog: đăng, chuyển về nháp, xoá.
export async function bulkBlogPosts(formData: FormData) {
  const { supabase } = await requireAdmin();
  const ids = formData.getAll("ids").map(String).filter(Boolean);
  const op = String(formData.get("op") ?? "");
  const back = String(formData.get("back") ?? "/admin/blog");
  const to = (q: string) => redirect(`${back.startsWith("/admin/blog") ? back.split("?")[0] : "/admin/blog"}?${q}`);
  if (!ids.length || !["publish", "draft", "delete"].includes(op)) to("error=" + encodeURIComponent("Chọn ít nhất một bài và một thao tác."));
  const now = new Date().toISOString();
  if (op === "delete") {
    const { error } = await supabase.from("blog_posts").delete().in("id", ids);
    if (error) to("error=" + encodeURIComponent(error.message));
  } else if (op === "draft") {
    const { error } = await supabase.from("blog_posts").update({ published: false, updated_at: now }).in("id", ids);
    if (error) to("error=" + encodeURIComponent(error.message));
  } else {
    // Bài chưa từng đăng thì lấy giờ đăng là bây giờ; bài đã có giờ đăng (kể cả hẹn giờ) giữ nguyên.
    const { error } = await supabase.from("blog_posts").update({ published: true, updated_at: now }).in("id", ids);
    if (error) to("error=" + encodeURIComponent(error.message));
    await supabase.from("blog_posts").update({ published_at: now }).in("id", ids).is("published_at", null);
  }
  revalidateBlog();
  to(`done=${op}&n=${ids.length}`);
}

// Duyệt tay khi khách chuyển khoản sai nội dung.
export async function approveOrder(formData: FormData) {
  const { supabase } = await requireAdmin();
  const code = String(formData.get("code"));
  const { data: order } = await supabase.from("orders").select("amount").eq("code", code).single();
  if (!order) redirect("/admin");
  await createAdminClient().rpc("confirm_payment", { p_code: code, p_amount: order.amount, p_sepay_id: null });
  revalidatePath("/admin");
  redirect("/admin");
}
