// Bài vừa mở gần đây (lưu trên máy, localStorage). Trang chủ kiểu app dùng để biết "Đọc tiếp" bài nào.
export type Visit = { s: string; t: number };
const KEY = "hoc-gan-day:v1";
const MAX = 40;
const SLUG = /^[a-z0-9][a-z0-9-]{0,199}$/;

export function loadVisits(): Visit[] {
  if (typeof window === "undefined") return [];
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(x) ? x.filter((v) => v && SLUG.test(v.s) && Number.isFinite(v.t)).slice(0, MAX) : [];
  } catch { return []; }
}

export function addVisit(slug: string) {
  if (typeof window === "undefined" || !SLUG.test(slug)) return;
  const list = [{ s: slug, t: Date.now() }, ...loadVisits().filter((v) => v.s !== slug)].slice(0, MAX);
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {}
}
