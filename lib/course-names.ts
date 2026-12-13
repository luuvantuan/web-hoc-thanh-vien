import { SITE } from "@/lib/site";

// Tên khoá theo từng ngôn ngữ cho các khoá có nút chuyển ngữ (trang bài học, đường dẫn).
// course.name lấy từ tiêu đề bài: tiếng Việt, riêng 3 khoá ứng dụng tiếng Tây Ban Nha là tiếng Tây Ban Nha.
const MARKETING_EN: Record<string, string> = {
  "marketing-tu-con-so-0": "Marketing from Zero",
  "thuong-hieu-ca-nhan-cho-nguoi-moi": "Personal Branding for Beginners",
  "viet-noi-dung-khien-nguoi-ta-dung-lai": "Writing Content That Stops the Scroll",
  "mo-dau-video-hap-dan": "Opening Videos That Hook",
  "edit-video-capcut-co-ban": "Basic CapCut Video Editing",
  "ban-hang-online-cho-shop-nho": "Selling Online for Small Shops",
};
const SPANISH_EN: Record<string, string> = {
  "geografia-del-mundo-hispanohablante": "Geography of the Spanish-Speaking World",
  "historia-de-los-pueblos-hispanohablantes": "History of the Spanish-Speaking Peoples",
  "literatura-y-cultura-hispanohablantes": "Literature and Culture of the Spanish-Speaking World",
};
const SPANISH_VI: Record<string, string> = {
  "geografia-del-mundo-hispanohablante": "Địa lí thế giới nói tiếng Tây Ban Nha",
  "historia-de-los-pueblos-hispanohablantes": "Lịch sử các dân tộc nói tiếng Tây Ban Nha",
  "literatura-y-cultura-hispanohablantes": "Văn học và văn hoá các nước nói tiếng Tây Ban Nha",
};
const CHINESE: Record<string, string> = {
  "dong-y-can-ban": "中医基础",
  "duong-sinh-moi-ngay": "每日养生",
  "khi-cong-co-ban-bat-doan-cam": "气功基础：八段锦",
};

export type NameForms = { en?: string; es?: string; zh?: string; vi: string };

export function courseNameForms(slug: string, name: string): NameForms {
  const meta = SITE.courses[slug];
  if (meta?.medium === "es") return { es: name, en: SPANISH_EN[slug] ?? name, vi: SPANISH_VI[slug] ?? name };
  if (meta?.area === "duong-sinh") return { zh: CHINESE[slug] ?? name, vi: name };
  if (meta?.area === "marketing") return { en: MARKETING_EN[slug] ?? name, vi: name };
  if (meta?.area === "gym-yoga") return { en: meta.nameEn ?? name, vi: name };
  return { vi: name };
}
