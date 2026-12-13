// SEO bài blog: kiểm tra kiểu Rank Math (chạy ở trình duyệt trong trang soạn bài) và báo IndexNow khi đăng bài.
// Không có công cụ nào bảo đảm lên top Google: phần này giúp mỗi bài đạt chuẩn kỹ thuật, còn thứ hạng phụ thuộc nội dung, link trỏ về và thời gian.
import { SITE } from "@/lib/site";

/** Khoá IndexNow (công khai theo chuẩn IndexNow, không phải mật khẩu). Bing, Yandex, Seznam, Naver đọc ở /indexnow.txt. */
export const INDEXNOW_KEY = "7a3f975244149b10ea9e14640f98073e";

export const toSlug = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export type SeoInput = { title: string; seoTitle: string; seoDesc: string; excerpt: string; slug: string; content: string; focus: string; image: string };
export type SeoCheck = { ok: boolean; warn?: boolean; text: string; weight: number };

const lower = (s: string) => s.toLocaleLowerCase("vi");
const plain = (md: string) => md.replace(/```[\s\S]*?```/g, " ").replace(/!\[[^\]]*\]\([^)]*\)|<[^>]+>/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[#*_>`|]/g, " ");

/** Bảng kiểm SEO và điểm 0–100. */
export function seoChecks(x: SeoInput): { score: number; checks: SeoCheck[] } {
  const kw = lower(x.focus.trim());
  const title = (x.seoTitle || x.title).trim();
  const desc = (x.seoDesc || x.excerpt).trim();
  const text = plain(x.content);
  const words = text.split(/\s+/).filter(Boolean);
  const firstPara = lower(plain(x.content.split(/\n\s*\n/).find((p) => p.trim() && !/^\s*(#|!\[|<img)/.test(p)) ?? ""));
  const headings = [...x.content.matchAll(/^#{2,4}\s+(.+)$/gm)].map((m) => lower(m[1]));
  const hits = kw ? lower(text).split(kw).length - 1 : 0;
  const density = words.length ? (hits * kw.split(/\s+/).length * 100) / words.length : 0;
  const imgs = [...x.content.matchAll(/!\[([^\]]*)\]\([^)]*\)|<img\b[^>]*>/g)];
  const noAlt = imgs.filter((m) => (m[0].startsWith("!") ? !m[1].trim() : !/\balt="[^"]+"/.test(m[0]))).length;
  const links = [...x.content.matchAll(/\]\(([^)\s]+)|href="([^"]+)"/g)].map((m) => m[1] ?? m[2]);
  const host = SITE.url.replace(/^https?:\/\//, "");
  const internal = links.some((l) => l.startsWith("/") || l.includes(host));
  const external = links.some((l) => /^https?:\/\//.test(l) && !l.includes(host));
  const slugKw = toSlug(kw);

  const c: SeoCheck[] = [];
  const add = (ok: boolean, text: string, weight = 1, warn = false) => c.push({ ok, warn: !ok && warn, text, weight });
  add(!!kw, kw ? `Có từ khoá chính: “${x.focus.trim()}”` : "Chưa có từ khoá chính (cụm từ người đọc hay gõ trên Google)", 2);
  if (kw) {
    add(lower(title).includes(kw), lower(title).startsWith(kw) ? "Từ khoá đứng đầu tiêu đề SEO" : lower(title).includes(kw) ? "Từ khoá có trong tiêu đề SEO (đưa lên đầu càng tốt)" : "Đưa từ khoá vào tiêu đề SEO", 2);
    add(lower(desc).includes(kw), lower(desc).includes(kw) ? "Từ khoá có trong mô tả" : "Đưa từ khoá vào mô tả", 1.5);
    add(!!slugKw && x.slug.includes(slugKw), x.slug.includes(slugKw) ? "Từ khoá có trong đường dẫn" : "Đưa từ khoá vào đường dẫn", 1.5);
    add(firstPara.includes(kw), firstPara.includes(kw) ? "Từ khoá có ở đoạn mở đầu" : "Nhắc từ khoá ngay ở đoạn mở đầu", 1.5);
    add(headings.some((h) => h.includes(kw)), headings.some((h) => h.includes(kw)) ? "Từ khoá có trong một tiêu đề phụ" : "Đặt từ khoá vào ít nhất một tiêu đề phụ (##)", 1, true);
    add(density >= 0.5 && density <= 2.5, `Từ khoá xuất hiện ${hits} lần (${density.toFixed(1)}%)${density < 0.5 ? ", nên nhắc thêm vài lần" : density > 2.5 ? ", hơi nhiều, Google có thể coi là nhồi từ khoá" : ""}`, 1, true);
  }
  add(title.length >= 30 && title.length <= 60, `Tiêu đề SEO ${title.length} ký tự${title.length > 60 ? " (dài quá 60, Google sẽ cắt)" : title.length < 30 ? " (ngắn, nên 30–60)" : ""}`, 1, title.length > 0);
  add(desc.length >= 120 && desc.length <= 160, desc.length ? `Mô tả ${desc.length} ký tự${desc.length > 160 ? " (dài quá 160)" : desc.length < 120 ? " (nên 120–160)" : ""}` : "Chưa có mô tả", 1, desc.length > 0);
  add(words.length >= 600, `Bài dài ${words.length.toLocaleString("vi-VN")} chữ${words.length < 600 ? " (bài từ 600 chữ thường lên Google tốt hơn)" : ""}`, 1.5, words.length >= 300);
  add(x.slug.length > 0 && x.slug.length <= 75, x.slug.length > 75 ? "Đường dẫn dài, nên rút gọn" : "Đường dẫn ngắn gọn", 0.5);
  add(!!x.image, x.image ? "Có ảnh đại diện" : "Thêm ảnh đại diện (hiện khi chia sẻ và trên Google)", 1);
  if (imgs.length) add(noAlt === 0, noAlt ? `${noAlt} ảnh chưa có chữ mô tả (alt)` : "Mọi ảnh đều có chữ mô tả", 0.5, true);
  add(internal, internal ? "Có link sang bài hoặc khoá học khác trên trang" : "Thêm link sang khoá học hoặc bài khác trên trang", 1, true);
  add(external, external ? "Có link tới nguồn uy tín bên ngoài" : "Có thể thêm link tới nguồn uy tín bên ngoài", 0.5, true);

  const total = c.reduce((s, x) => s + x.weight, 0);
  const got = c.reduce((s, x) => s + (x.ok ? x.weight : 0), 0);
  return { score: Math.round((got * 100) / total), checks: c };
}

/** Báo các máy tìm kiếm dùng IndexNow (Bing, Yandex, Seznam, Naver) là trang vừa đăng hoặc sửa. Google không dùng IndexNow mà đọc sitemap. */
export async function pingIndexNow(paths: string[]) {
  const host = SITE.url.replace(/^https?:\/\//, "");
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: `${SITE.url}/indexnow.txt`, urlList: paths.map((p) => `${SITE.url}${p}`) }),
  });
  if (!res.ok && res.status !== 202) console.error("indexnow", res.status, await res.text().catch(() => ""));
}
