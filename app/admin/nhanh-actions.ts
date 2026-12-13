"use server";
// Thao tác ngay trên trang (components/AdminList.tsx, CoverButton.tsx, IntroEditor.tsx): thêm mảng, khoá, bài; đổi thứ tự; ảnh bìa và giới thiệu khoá.
import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createCourse, deleteArea, deleteCourse, deleteLesson, reorderLessons } from "@/app/admin/bo-cuc-actions";
import { groupByCourse, slugify } from "@/lib/course";
import { fetchAll } from "@/lib/fetch-all";
import { byCourseOrder, courseArea, orderedAreas, type Chapter, type CourseConf, type SiteConfig } from "@/lib/site-config";
import { readSiteConfigRaw, writeSiteConfig } from "@/lib/site-config-server";
import { SITE } from "@/lib/site";

type Row = { id: string; title: string; slug: string };
export type SortKind = "area" | "course" | "lesson";

function refresh() {
  updateTag("posts");
  updateTag("site-config");
  revalidatePath("/", "layout");
}

async function config(): Promise<SiteConfig> {
  const cfg = await readSiteConfigRaw();
  if (cfg === null) throw new Error("Chưa đọc được bố cục, thử lại sau ít phút");
  return cfg;
}

async function allPosts() {
  const { supabase } = await requireAdmin();
  return { supabase, posts: await fetchAll<Row>(supabase, "posts", "id, title, slug") };
}

async function setCourseConf(slug: string, patch: Partial<CourseConf>) {
  const cfg = await config();
  await writeSiteConfig({ ...cfg, courses: { ...cfg.courses, [slug]: { ...cfg.courses?.[slug], ...patch } } });
}

export async function quickArea(name: string) {
  await requireAdmin();
  const clean = String(name ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  const key = slugify(clean).slice(0, 60);
  if (!key) throw new Error("Gõ tên mảng trước đã");
  const cfg = await config();
  if (orderedAreas(cfg, true).some((a) => a.key === key) || key === "khac") throw new Error("Đã có mảng trùng tên này");
  if ((cfg.extraAreas?.length ?? 0) >= 30) throw new Error("Đã đủ 30 mảng thêm");
  await writeSiteConfig({ ...cfg, extraAreas: [...(cfg.extraAreas ?? []), { key, name: clean }] });
  refresh();
  return `/mang/${key}`;
}

/** Khoá mới: bài 1 ở dạng nháp (chỉ admin thấy), viết xong bấm Đăng. */
export async function quickCourse(name: string, area: string, lang?: string) {
  const { id, slug } = await createCourse({ name, area });
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("posts").select("slug").eq("id", id).single();
  if (lang) await setCourseConf(slug, { lang });
  refresh();
  return `/posts/${data!.slug}`;
}

/** Thêm bài nháp vào cuối khoá có bài `lesson`. */
export async function quickLesson(at: { lesson: string }, title: string) {
  const clean = String(title ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  if (!clean) throw new Error("Gõ tên bài trước đã");
  const { supabase, posts } = await allPosts();
  const course = groupByCourse(posts).find((c) => c.lessons.some((l) => l.slug === at.lesson));
  if (!course || course.courseNo === null) throw new Error("Không tìm thấy khoá");
  const no = Math.max(0, ...course.lessons.map((l) => l.lessonNo ?? 0)) + 1;
  const taken = new Set(posts.map((p) => p.slug));
  const base = `${course.slug}-bai-${no}`;
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  const { error } = await supabase.from("posts").insert({
    slug, title: `Khoá ${course.courseNo} · ${course.courseName} · Bài ${no}: ${clean}`,
    excerpt: "", content: "", is_free: SITE.freeMode, published: false,
  });
  if (error) throw new Error(error.message);
  // Khoá đã chia chương thì bài mới thuộc chương của bài cuối.
  const last = course.lessons[course.lessons.length - 1]?.slug;
  await editChapters(course.slug, (list) => list.map((c) => (c.lessons.includes(last) ? { ...c, lessons: [...c.lessons, slug] } : c)));
  refresh();
  return `/posts/${slug}`;
}

/** Lấy mục ở vị trí i đặt vào vị trí j (kéo thả); hai mục kề nhau thì là đổi chỗ. */
const place = <T,>(list: T[], i: number, j: number) => { list.splice(j, 0, ...list.splice(i, 1)); return list; };

/** Đưa mảng `a` (theo key), khoá hoặc bài `a` (theo đường dẫn) tới chỗ của `b`. */
export async function quickMove(kind: SortKind, a: string, b: string) {
  await requireAdmin();
  if (kind === "area") {
    const cfg = await config();
    const keys = orderedAreas(cfg, true).map((x) => x.key);
    const i = keys.indexOf(a), j = keys.indexOf(b);
    if (i < 0 || j < 0) throw new Error("Không tìm thấy mảng");
    const areas = { ...cfg.areas };
    place(keys, i, j).forEach((k, order) => { areas[k] = { ...areas[k], order }; });
    await writeSiteConfig({ ...cfg, areas });
    refresh();
    return;
  }
  const { posts } = await allPosts();
  const groups = groupByCourse(posts);
  if (kind === "lesson") {
    const course = groups.find((c) => c.lessons.some((l) => l.slug === a));
    const i = course?.lessons.findIndex((l) => l.slug === a) ?? -1, j = course?.lessons.findIndex((l) => l.slug === b) ?? -1;
    if (!course || i < 0 || j < 0) throw new Error("Hai bài không cùng một khoá");
    await reorderLessons(place(course.lessons.map((l) => l.id), i, j));
    // Kéo sang chương khác thì bài theo chương của chỗ thả.
    await editChapters(course.slug, (list) => {
      const to = list.findIndex((c) => c.lessons.includes(b));
      return list.map((c, n) => ({ ...c, lessons: [...c.lessons.filter((s) => s !== a), ...(n === to ? [a] : [])] }));
    });
    refresh();
    return;
  }
  // Đánh lại thứ tự cho cả mảng, để danh sách đang xem (có thể chỉ là một ngôn ngữ) đổi đúng hai khoá này.
  const cfg = await config();
  const area = courseArea(a, cfg);
  const slugs = groups.filter((c) => courseArea(c.slug, cfg) === area).sort(byCourseOrder(cfg)).map((c) => c.slug);
  const i = slugs.indexOf(a), j = slugs.indexOf(b);
  if (i < 0 || j < 0) throw new Error("Chỉ đổi chỗ được hai khoá cùng một mảng");
  const courses = { ...cfg.courses };
  place(slugs, i, j).forEach((s, order) => { courses[s] = { ...courses[s], order }; });
  await writeSiteConfig({ ...cfg, courses });
  refresh();
}

/** Ảnh bìa riêng của khoá. Để trống = bỏ. */
export async function quickCover(slug: string, image: string) {
  await requireAdmin();
  await setCourseConf(slug, { image });
  refresh();
}

/** Phần giới thiệu thêm của khoá. Để trống = bỏ. */
export async function quickIntro(slug: string, intro: string) {
  await requireAdmin();
  await setCourseConf(slug, { intro });
  refresh();
}

/** Đăng hoặc chuyển nháp một bài, hoặc mọi bài trong khoá chứa bài đó. */
export async function quickPublish(lesson: string, published: boolean, wholeCourse = false) {
  const { supabase, posts } = await allPosts();
  const course = groupByCourse(posts).find((c) => c.lessons.some((l) => l.slug === lesson));
  if (!course) throw new Error("Không tìm thấy bài");
  const ids = course.lessons.filter((l) => wholeCourse || l.slug === lesson).map((l) => l.id);
  const { error } = await supabase.from("posts").update({ published, updated_at: new Date().toISOString() }).in("id", ids);
  if (error) throw new Error(error.message);
  refresh();
}

/** Xoá khoá hoặc bài (theo đường dẫn), mảng admin thêm (theo key) vào Thùng rác. Mảng có sẵn trong code không xoá được nên ẩn đi. */
export async function quickDelete(kind: SortKind, id: string) {
  if (kind === "area") {
    await requireAdmin();
    const cfg = await config();
    if (cfg.extraAreas?.some((a) => a.key === id)) { await deleteArea(id); return; }
    if (!orderedAreas(cfg, true).some((a) => a.key === id)) throw new Error("Không tìm thấy mảng");
    await writeSiteConfig({ ...cfg, areas: { ...cfg.areas, [id]: { ...cfg.areas?.[id], hidden: true } } });
    refresh();
    return;
  }
  const { posts } = await allPosts();
  const groups = groupByCourse(posts);
  if (kind === "lesson") {
    const lesson = posts.find((p) => p.slug === id);
    if (!lesson) throw new Error("Không tìm thấy bài");
    await deleteLesson(lesson.id);
  } else {
    const course = groups.find((c) => c.slug === id);
    if (!course || course.courseNo === null) throw new Error("Không tìm thấy khoá");
    await deleteCourse(course.courseNo);
  }
  refresh();
}

async function editChapters(course: string, change: (list: Chapter[]) => Chapter[]) {
  const cfg = await config();
  const list = cfg.courses?.[course]?.chapters ?? [];
  const next = change(list).filter((c) => c.lessons.length);
  if (list.length || next.length) await setCourseConf(course, { chapters: next });
}

/** Danh sách đường dẫn bài của khoá, đúng thứ tự. */
async function lessonsOf(course: string) {
  const { posts } = await allPosts();
  const found = groupByCourse(posts).find((c) => c.slug === course);
  if (!found) throw new Error("Không tìm thấy khoá");
  return found.lessons;
}

/** Bắt đầu chương mới từ bài `lesson`: bài này và các bài sau nó (tới chương kế) sang chương mới. */
export async function quickChapter(lesson: string, title: string) {
  const { posts } = await allPosts();
  const course = groupByCourse(posts).find((c) => c.lessons.some((l) => l.slug === lesson));
  if (!course) throw new Error("Không tìm thấy bài");
  const slugs = course.lessons.map((l) => l.slug);
  await editChapters(course.slug, (list) => {
    const chapterOf = (s: string) => list.findIndex((c) => c.lessons.includes(s));
    const from = slugs.indexOf(lesson), old = chapterOf(lesson);
    const moved: string[] = [];
    for (let i = from; i < slugs.length && chapterOf(slugs[i]) === old; i++) moved.push(slugs[i]);
    const kept = list.map((c) => ({ ...c, lessons: c.lessons.filter((s) => !moved.includes(s)) }));
    kept.splice(old + 1, 0, { title, lessons: moved });
    return kept;
  });
  refresh();
}

/** Đổi tên chương; title = null thì bỏ chương, bài dồn vào chương trước. */
export async function quickChapterEdit(course: string, index: number, title: string | null) {
  await requireAdmin();
  await editChapters(course, (list) => {
    if (!list[index]) return list;
    if (title !== null) return list.map((c, i) => (i === index ? { ...c, title } : c));
    return list
      .map((c, i) => (i === index - 1 ? { ...c, lessons: [...c.lessons, ...list[index].lessons] } : c))
      .filter((_, i) => i !== index);
  });
  refresh();
}

/** Đổi chỗ cả chương với chương trước / sau, đánh lại số bài cho khớp. */
export async function quickChapterMove(course: string, index: number, dir: -1 | 1) {
  const lessons = await lessonsOf(course);
  const cfg = await config();
  const list = [...(cfg.courses?.[course]?.chapters ?? [])];
  const to = index + dir;
  if (!list[index] || !list[to]) return;
  place(list, index, to);
  const inChapter = new Set(list.flatMap((c) => c.lessons));
  const order = [
    ...lessons.filter((l) => !inChapter.has(l.slug)),
    ...list.flatMap((c) => lessons.filter((l) => c.lessons.includes(l.slug))),
  ];
  await reorderLessons(order.map((l) => l.id));
  await setCourseConf(course, { chapters: list });
  refresh();
}
