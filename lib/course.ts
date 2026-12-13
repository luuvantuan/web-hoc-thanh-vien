// Bài thuộc khoá học khi tiêu đề có dạng:
//   "Khoá 1 · Dám mở miệng · Bài 3: 10 câu giới thiệu bản thân"
// Bài không theo mẫu này được xếp vào nhóm "Bài lẻ".
const PATTERN = /^Kho[áa]\s+(\d+)\s*·\s*(.+?)\s*·\s*Bài\s+(\d+)\s*:\s*(.+)$/i;

export type Lesson<T> = T & { courseNo: number | null; courseName: string | null; lessonNo: number | null; shortTitle: string };
export type CourseGroup<T> = { courseNo: number | null; courseName: string | null; slug: string; name: string; lessons: Lesson<T>[] };

export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const LOOSE = { slug: "bai-le", name: "Bài lẻ" };

export function parseTitle(title: string) {
  const m = title.match(PATTERN);
  if (!m) return { courseNo: null, courseName: null, lessonNo: null, shortTitle: title };
  return { courseNo: Number(m[1]), courseName: m[2], lessonNo: Number(m[3]), shortTitle: m[4] };
}

export function groupByCourse<T extends { title: string }>(posts: T[]): CourseGroup<T>[] {
  const groups = new Map<string, CourseGroup<T>>();
  for (const p of posts) {
    const info = parseTitle(p.title);
    const key = info.courseNo === null ? "le" : String(info.courseNo);
    if (!groups.has(key))
      groups.set(key, {
        courseNo: info.courseNo,
        courseName: info.courseName,
        slug: info.courseName ? slugify(info.courseName) : LOOSE.slug,
        name: info.courseName ?? LOOSE.name,
        lessons: [],
      });
    groups.get(key)!.lessons.push({ ...p, ...info });
  }
  const list = [...groups.values()];
  list.forEach((g) => g.lessons.sort((a, b) => (a.lessonNo ?? 0) - (b.lessonNo ?? 0)));
  // Khoá theo số thứ tự tăng dần; "Bài lẻ" xuống cuối.
  return list.sort((a, b) => (a.courseNo ?? Infinity) - (b.courseNo ?? Infinity));
}
