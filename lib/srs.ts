// Lặp lại ngắt quãng (biến thể SM-2), lưu trong trình duyệt — không cần đăng nhập.
export type SrsCard = {
  id: string; front: string; back: string; deck: string; href: string;
  ease: number; interval: number; reps: number; due: number; lapses: number;
  /** Lúc sửa gần nhất (ms) – để đồng bộ giữa các máy biết bản nào mới hơn. */
  mt?: number;
};
export type Rating = 1 | 2 | 3 | 4; // Quên · Khó · Nhớ · Dễ

const KEY = "the-nho:v1";
const DAY = 86_400_000;
const MIN = 60_000;

export function loadCards(): Record<string, SrsCard> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { return {}; }
}
const DEL_KEY = "the-nho:del:v1";
export const CHANGED = "the-nho:changed";
export const SYNCED = "the-nho:synced";

/** Dấu đã xoá ("c:<thẻ>", "d:<bộ>") -> thời điểm xoá; để máy khác cũng xoá theo khi đồng bộ. */
export function loadTombs(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(DEL_KEY) ?? "{}"); } catch { return {}; }
}
export function addTombs(keys: string[], now = Date.now()) {
  if (!keys.length) return;
  const t = loadTombs();
  for (const k of keys) t[k] = now;
  localStorage.setItem(DEL_KEY, JSON.stringify(t));
}
const same = (a: SrsCard, b: SrsCard) => JSON.stringify({ ...a, mt: 0 }) === JSON.stringify({ ...b, mt: 0 });

/** Lưu toàn bộ thẻ; tự ghi lại thẻ nào vừa đổi / bị xoá để đồng bộ. */
export function saveCards(c: Record<string, SrsCard>) {
  const old = loadCards();
  const now = Date.now();
  for (const [k, v] of Object.entries(c)) if (!old[k] || !same(old[k], v)) v.mt = now;
  addTombs(Object.keys(old).filter((k) => !c[k]).map((k) => `c:${k}`), now);
  localStorage.setItem(KEY, JSON.stringify(c));
  window.dispatchEvent(new Event(CHANGED));
}

/** Ghi thẳng dữ liệu đã đồng bộ (không đánh dấu là thay đổi mới). */
export function writeSynced(cards: Record<string, SrsCard>, tombs: Record<string, number>) {
  localStorage.setItem(KEY, JSON.stringify(cards));
  localStorage.setItem(DEL_KEY, JSON.stringify(tombs));
}

/**
 * Lần ôn tiếp theo sau khi tự đánh giá (kiểu Anki).
 * Thẻ mới / vừa quên (reps = 0): Quên 1 phút · Khó 10 phút · Nhớ 1 ngày · Dễ 3 ngày.
 * Thẻ đã thuộc: khoảng cách giãn dần theo độ dễ (ease), luôn Khó < Nhớ < Dễ.
 */
export function schedule(c: SrsCard, r: Rating, now = Date.now()): SrsCard {
  let { ease, interval, reps, lapses } = c;
  const learning = reps === 0;
  if (r === 1) {
    if (!learning) lapses++;
    return { ...c, ease: Math.max(1.3, ease - 0.2), interval: 0, reps: 0, lapses, due: now + MIN, mt: now };
  }
  if (learning) {
    if (r === 2) return { ...c, ease: Math.max(1.3, ease - 0.15), interval: 0, reps: 0, lapses, due: now + 10 * MIN, mt: now };
    interval = r === 3 ? 1 : 3;
    if (r === 4) ease += 0.15;
    return { ...c, ease, interval, reps: 1, lapses, due: now + interval * DAY, mt: now };
  }
  const iv = Math.max(1, interval);
  const hard = Math.max(1, Math.round(iv * 1.2));
  const good = Math.max(hard + 1, Math.round(iv * ease));
  const easy = Math.max(good + 1, Math.round(iv * ease * 1.3));
  if (r === 2) { ease = Math.max(1.3, ease - 0.15); interval = hard; }
  if (r === 3) interval = good;
  if (r === 4) { ease += 0.15; interval = easy; }
  interval = Math.min(interval, 3650);
  return { ...c, ease, interval, reps: reps + 1, lapses, due: now + interval * DAY, mt: now };
}

/** Khoảng thời gian dự kiến cho từng nút, để hiện trên nút. */
export function preview(c: SrsCard, r: Rating) {
  return fmtGap(schedule(c, r, 0).due);
}
export function fmtGap(ms: number) {
  if (ms < 60 * MIN) return `${Math.max(1, Math.round(ms / MIN))} phút`;
  if (ms < DAY) return `${Math.round(ms / (60 * MIN))} giờ`;
  const d = Math.round(ms / DAY);
  if (d < 30) return `${d} ngày`;
  if (d < 365) return `${(d / 30).toFixed(d < 300 ? 1 : 0).replace(".0", "").replace(".", ",")} tháng`;
  return `${(d / 365).toFixed(1).replace(".0", "").replace(".", ",")} năm`;
}

export const newCard = (x: { id: string; front: string; back: string; deck: string; href: string }): SrsCard =>
  ({ ...x, ease: 2.5, interval: 0, reps: 0, due: 0, lapses: 0 });

// ---- Hàng ôn hôm nay và cấp độ nhớ 1–5 (như Mochi) ----

/** Thẻ chưa học lần nào. */
export const isNew = (c: SrsCard) => c.reps === 0 && c.lapses === 0 && c.due === 0;

/** Hàng ôn hôm nay: thẻ đến hạn ôn lại trước, rồi tới toàn bộ thẻ mới (không giới hạn). */
export function todayQueue(all: SrsCard[], now = Date.now()) {
  const reviews = all.filter((c) => !isNew(c) && c.due <= now).sort((a, b) => a.due - b.due);
  const news = all.filter(isNew).sort((a, b) => a.id.localeCompare(b.id));
  return { reviews, news };
}

/** Cấp độ nhớ: 0 = chưa học, 1 = ≤ 1 ngày, 2 = ≤ 3 ngày, 3 = ≤ 10 ngày, 4 = ≤ 30 ngày, 5 = > 30 ngày (nhớ lâu). */
export function memoryLevel(c: SrsCard): number {
  if (isNew(c)) return 0;
  const d = c.interval;
  return d <= 1 ? 1 : d <= 3 ? 2 : d <= 10 ? 3 : d <= 30 ? 4 : 5;
}
