"use server";
// Thao tác nhanh trong trang quản trị, không cần sửa code:
// bật/tắt miễn phí từng bài, cả khoá, cả mảng; đăng/ẩn bài; xoá bài; kéo thả đổi thứ tự bài trong khoá;
// lưu bố cục mảng và khoá (lib/site-config.ts); tạo khoá mới; xoá bài, khoá, mảng vào thùng rác và khôi phục.
import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { groupByCourse, parseTitle, slugify } from "@/lib/course";
import { fetchAll } from "@/lib/fetch-all";
import { AREAS, SITE } from "@/lib/site";
import { cleanConfig, courseArea, type SiteConfig } from "@/lib/site-config";
import { readSiteConfigRaw, writeSiteConfig } from "@/lib/site-config-server";
import { dropTrash, putTrash, readTrash, trashPosts } from "@/lib/trash-server";

type Row = { id: string; title: string; slug: string };

function refresh() {
  updateTag("posts");
  revalidatePath("/", "layout");
}

async function updateIds(supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"], ids: string[], patch: Record<string, unknown>) {
  for (let i = 0; i < ids.length; i += 200) {
    const { error } = await supabase.from("posts").update({ ...patch, updated_at: new Date().toISOString() }).in("id", ids.slice(i, i + 200));
    if (error) throw new Error(error.message);
  }
}

/** Một bài: miễn phí (true) hay chỉ thành viên (false). */
export async function setLessonFree(id: string, free: boolean) {
  const { supabase } = await requireAdmin();
  await updateIds(supabase, [id], { is_free: free });
  refresh();
}

/** Một bài: đăng (true) hay để nháp, ẩn khỏi người học (false). */
export async function setLessonPublished(id: string, published: boolean) {
  const { supabase } = await requireAdmin();
  await updateIds(supabase, [id], { published });
  refresh();
}

/** Cả khoá (theo đường dẫn khoá) hoặc cả mảng: miễn phí hay chỉ thành viên. Trả về số bài đã đổi. */
export async function setGroupFree(scope: { course?: string; area?: string }, free: boolean) {
  const { supabase } = await requireAdmin();
  const cfg = (await readSiteConfigRaw()) ?? {};
  const posts = await fetchAll<Row>(supabase, "posts", "id, title, slug");
  const courses = groupByCourse(posts).filter((c) =>
    scope.course ? c.slug === scope.course
    : scope.area ? courseArea(c.slug, cfg) === scope.area
    : false);
  const ids = courses.flatMap((c) => c.lessons.map((l) => l.id));
  if (!ids.length) return 0;
  await updateIds(supabase, ids, { is_free: free });
  refresh();
  return ids.length;
}

/** Đổi thứ tự bài trong một khoá: ids theo thứ tự mới; số "Bài N" trong tiêu đề được đánh lại từ 1. */
export async function reorderLessons(ids: string[]) {
  const { supabase } = await requireAdmin();
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500) throw new Error("Danh sách bài không hợp lệ");
  const { data, error } = await supabase.from("posts").select("id, title").in("id", ids);
  if (error || !data) throw new Error(error?.message ?? "Không đọc được bài");
  const byId = new Map(data.map((r) => [r.id as string, r.title as string]));
  const infos = ids.map((id) => ({ id, title: byId.get(id), info: parseTitle(byId.get(id) ?? "") }));
  const courseNo = infos[0]?.info.courseNo;
  if (courseNo == null || infos.some((x) => !x.title || x.info.courseNo !== courseNo)) throw new Error("Chỉ sắp xếp được các bài của cùng một khoá");
  // Bài đầu tiên giữ số cũ nhỏ nhất (có khoá bắt đầu từ Bài 0 hoặc Bài 2).
  const start = Math.min(...infos.map((x) => x.info.lessonNo ?? 1));
  const changed = infos
    .map((x, i) => ({ ...x, no: start + i }))
    .filter((x) => x.no !== x.info.lessonNo);
  for (const x of changed) {
    const title = `Khoá ${courseNo} · ${x.info.courseName} · Bài ${x.no}: ${x.info.shortTitle}`;
    const { error: e } = await supabase.from("posts").update({ title, updated_at: new Date().toISOString() }).eq("id", x.id);
    if (e) throw new Error(e.message);
  }
  if (changed.length) refresh();
  return changed.length;
}

/** Xoá một bài: cất vào thùng rác, khôi phục được trong 30 ngày. */
export async function deleteLesson(id: string) {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("posts").select("title").eq("id", id).maybeSingle();
  await trashPosts(supabase, [id], "lesson", (data?.title as string) ?? "Bài");
  refresh();
}

/** Xoá cả khoá (mọi bài có cùng số khoá): cất vào thùng rác, khôi phục được trong 30 ngày. */
export async function deleteCourse(courseNo: number) {
  const { supabase } = await requireAdmin();
  if (!Number.isInteger(courseNo)) throw new Error("Số khoá không hợp lệ");
  const posts = await fetchAll<Row>(supabase, "posts", "id, title, slug");
  const group = groupByCourse(posts).find((c) => c.courseNo === courseNo);
  if (!group) throw new Error("Không tìm thấy khoá này");
  const n = await trashPosts(supabase, group.lessons.map((l) => l.id), "course", `Khoá ${courseNo} · ${group.name}`);
  refresh();
  return n;
}

/** Tạo khoá mới ngay trong trang Bố cục: thêm bài 1 dạng nháp, xếp khoá vào mảng đã chọn. Trả về id bài để mở trình soạn. */
export async function createCourse(input: { name: string; area?: string }) {
  const { supabase } = await requireAdmin();
  const name = String(input.name ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  if (!name) throw new Error("Gõ tên khoá trước đã");
  if (name.includes("·")) throw new Error("Tên khoá không dùng dấu ·");
  const courseSlug = slugify(name);
  if (!courseSlug) throw new Error("Tên khoá cần có chữ hoặc số");
  const cfg = await readSiteConfigRaw();
  if (cfg === null) throw new Error("Chưa đọc được bố cục, thử lại sau ít phút");
  const posts = await fetchAll<Row>(supabase, "posts", "id, title, slug");
  const groups = groupByCourse(posts);
  if (groups.some((g) => g.slug === courseSlug)) throw new Error("Đã có khoá trùng tên này");
  const no = Math.max(0, ...groups.map((g) => g.courseNo ?? 0)) + 1;
  const taken = new Set(posts.map((p) => p.slug));
  let slug = `${courseSlug}-bai-1`;
  for (let n = 2; taken.has(slug); n++) slug = `${courseSlug}-bai-1-${n}`;
  const { data, error } = await supabase
    .from("posts")
    .insert({ slug, title: `Khoá ${no} · ${name} · Bài 1: Giới thiệu khoá`, excerpt: "", content: "", is_free: SITE.freeMode, published: false })
    .select("id")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Không tạo được khoá");
  const area = input.area && input.area !== "khac" ? input.area : undefined;
  if (area) {
    await writeSiteConfig({ ...cfg, courses: { ...cfg.courses, [courseSlug]: { ...cfg.courses?.[courseSlug], area } } });
    updateTag("site-config");
  }
  refresh();
  return { id: data.id as string, courseNo: no, slug: courseSlug };
}

/** Xoá một mảng admin thêm: cất vào thùng rác (cùng danh sách khoá đã xếp vào), khoá chuyển về nhóm Khác. Bài không bị xoá. */
export async function deleteArea(key: string) {
  await requireAdmin();
  const cfg = await readSiteConfigRaw();
  if (cfg === null) throw new Error("Chưa đọc được bố cục, thử lại sau ít phút");
  const extra = cfg.extraAreas?.find((a) => a.key === key);
  if (!extra) throw new Error("Mảng có sẵn chỉ ẩn được, không xoá được");
  const courses = Object.entries(cfg.courses ?? {}).filter(([, v]) => v.area === key).map(([s]) => s);
  await putTrash("area", cfg.areas?.[key]?.name ?? extra.name, { area: { extra, conf: cfg.areas?.[key], courses } });
  const rest = { ...cfg.areas };
  delete rest[key];
  const next = cleanConfig({
    ...cfg,
    extraAreas: (cfg.extraAreas ?? []).filter((a) => a.key !== key),
    areas: rest,
    courses: Object.fromEntries(Object.entries(cfg.courses ?? {}).map(([s, v]) => [s, v.area === key ? { ...v, area: undefined } : v])),
  });
  await writeSiteConfig(next);
  updateTag("site-config");
  revalidatePath("/", "layout");
  return next;
}

/** Khôi phục một món trong thùng rác. Khoá đã có số trùng với khoá khác thì được đánh số mới. */
export async function restoreTrash(id: string) {
  const { supabase } = await requireAdmin();
  const { item, data } = await readTrash(id);
  if (data.area) {
    const cfg = await readSiteConfigRaw();
    if (cfg === null) throw new Error("Chưa đọc được bố cục, thử lại sau ít phút");
    const { extra, conf, courses } = data.area;
    if (AREAS.some((a) => a.key === extra.key) || cfg.extraAreas?.some((a) => a.key === extra.key)) throw new Error(`Đã có mảng "${extra.name}"`);
    const cs = { ...cfg.courses };
    for (const s of courses) if (!cs[s]?.area) cs[s] = { ...cs[s], area: extra.key };
    await writeSiteConfig({ ...cfg, extraAreas: [...(cfg.extraAreas ?? []), extra], areas: { ...cfg.areas, ...(conf ? { [extra.key]: conf } : {}) }, courses: cs });
    await dropTrash(id, true);
    updateTag("site-config");
    revalidatePath("/", "layout");
    return `Đã khôi phục mảng "${item.label}" ✓`;
  }
  const rows = data.posts ?? [];
  if (!rows.length) { await dropTrash(id, true); return "Món này trống."; }
  const { data: clash } = await supabase.from("posts").select("slug").in("slug", rows.map((r) => r.slug).slice(0, 500));
  const clashSlugs = (clash ?? []).map((r) => r.slug as string);
  if (clashSlugs.length) throw new Error(`Đã có bài khác dùng đường dẫn ${clashSlugs.slice(0, 3).join(", ")}. Đổi đường dẫn bài đó rồi thử lại.`);
  // Số khoá đã được khoá khác dùng (khoá mới tạo sau khi xoá) thì đổi sang số mới để hai khoá không gộp làm một.
  const existing = await fetchAll<Row>(supabase, "posts", "id, title, slug");
  const nameOf = new Map<number, string>();
  for (const p of existing) { const t = parseTitle(p.title); if (t.courseNo !== null) nameOf.set(t.courseNo, t.courseName ?? ""); }
  let free = Math.max(0, ...nameOf.keys()) + 1;
  const remap = new Map<number, number>();
  for (const r of rows) {
    const t = parseTitle(r.title);
    if (t.courseNo === null || remap.has(t.courseNo)) continue;
    const other = nameOf.get(t.courseNo);
    if (other !== undefined && other !== t.courseName) remap.set(t.courseNo, free++);
  }
  const fixed = rows.map((r) => {
    const t = parseTitle(r.title);
    const to = t.courseNo !== null ? remap.get(t.courseNo) : undefined;
    return to ? { ...r, title: `Khoá ${to} · ${t.courseName} · Bài ${t.lessonNo}: ${t.shortTitle}` } : r;
  });
  for (let i = 0; i < fixed.length; i += 20) {
    const { error } = await supabase.from("posts").upsert(fixed.slice(i, i + 20), { onConflict: "id" });
    if (error) throw new Error(error.message);
  }
  await dropTrash(id, true);
  refresh();
  const moved = [...remap.values()];
  return `Đã khôi phục ${fixed.length} bài ✓${moved.length ? ` Số khoá đã có người dùng nên khoá được đánh số mới: ${moved.join(", ")}.` : ""}`;
}

/** Xoá hẳn một món trong thùng rác. Lệnh nhập khoá từ file vẫn bỏ qua các bài này. */
export async function purgeTrash(id: string) {
  await requireAdmin();
  await dropTrash(id, false);
}

/** Lưu bố cục mảng và khoá. Trả về bản đã kiểm, để trang quản trị hiện đúng cái đã lưu. */
export async function saveSiteConfig(cfg: SiteConfig) {
  await requireAdmin();
  const clean = cleanConfig(cfg);
  await writeSiteConfig(clean);
  updateTag("site-config");
  revalidatePath("/", "layout");
  return clean;
}
