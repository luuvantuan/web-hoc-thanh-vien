// Mảng Phổ thông: lớp 1–12, mỗi lớp một danh sách môn (Chương trình GDPT 2018).
// Mỗi cặp lớp–môn là một "khoá" tên "<Môn> lớp <N>", slug = slugify(tên).
import SUBJECTS from "@/content/pho-thong/subjects.json";
import { slugify } from "@/lib/course";

export const LEVELS = [
  { key: "cap-1", name: "Cấp 1", full: "Tiểu học", grades: [1, 2, 3, 4, 5] },
  { key: "cap-2", name: "Cấp 2", full: "Trung học cơ sở", grades: [6, 7, 8, 9] },
  { key: "cap-3", name: "Cấp 3", full: "Trung học phổ thông", grades: [10, 11, 12] },
] as const;

// Chia môn theo khối. Môn không thuộc Tự nhiên / Xã hội xếp vào nhóm Năng khiếu & trải nghiệm.
export const GROUPS = [
  { key: "tu-nhien", name: "Khối Tự nhiên",
    subjects: ["Toán", "Tự nhiên và Xã hội", "Khoa học", "Khoa học tự nhiên", "Vật lí", "Hoá học", "Sinh học", "Tin học và Công nghệ", "Tin học", "Công nghệ"] },
  { key: "xa-hoi", name: "Khối Xã hội",
    subjects: ["Tiếng Việt", "Ngữ văn", "Tiếng Anh", "Đạo đức", "Giáo dục công dân", "Lịch sử và Địa lí", "Lịch sử", "Địa lí", "Giáo dục kinh tế và pháp luật", "Giáo dục quốc phòng và an ninh"] },
  { key: "nang-khieu", name: "Năng khiếu & trải nghiệm",
    subjects: ["Âm nhạc", "Mỹ thuật", "Nghệ thuật", "Giáo dục thể chất", "Hoạt động trải nghiệm", "Hoạt động trải nghiệm, hướng nghiệp"] },
] as const;
export const groupOf = (subject: string) => GROUPS.find((x) => (x.subjects as readonly string[]).includes(subject))?.key ?? "nang-khieu";
export const levelOf = (g: number) => LEVELS.find((l) => (l.grades as readonly number[]).includes(g))!;

export const GRADES = Array.from({ length: 12 }, (_, i) => i + 1);
export const subjectsOf = (g: number): string[] => (SUBJECTS as Record<string, string[]>)[String(g)] ?? [];
export const ptCourseSlug = (subject: string, g: number) => slugify(`${subject} lớp ${g}`);
export const gradeFromSub = (sub: string) => {
  const m = sub.match(/^lop-(\d{1,2})$/);
  const g = m ? Number(m[1]) : 0;
  return g >= 1 && g <= 12 ? g : null;
};
