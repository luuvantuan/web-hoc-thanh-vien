// Mức thành thạo từng bài (chỉ lưu trên máy người học).
// 0 Chưa làm · 1 Đã thử · 2 Quen · 3 Thành thạo · 4 Làm chủ.
// "Làm chủ" chỉ đạt được khi đã Thành thạo và ít nhất 1 ngày sau vẫn làm đúng (nhớ lâu, không phải nhớ tạm).
export type Lv = 0 | 1 | 2 | 3 | 4;
type Rec = { lv: Lv; at: number; since?: number };
const KEY = "thanh-thao:v1";
export const MASTERY_CHANGED = "thanh-thao:changed";
const DAY = 864e5;

export const LEVELS: { name: string; tip: string }[] = [
  { name: "Chưa làm", tip: "Chưa làm bài tập của bài này" },
  { name: "Đã thử", tip: "Đúng dưới 50% — nên học lại lí thuyết" },
  { name: "Quen", tip: "Đúng 50–79% — làm thêm cho chắc" },
  { name: "Thành thạo", tip: "Đúng từ 80% — hôm sau ôn lại đúng để lên Làm chủ" },
  { name: "Làm chủ", tip: "Đã thành thạo và vẫn làm đúng khi ôn lại sau ít nhất 1 ngày" },
];

const fromScore = (pct: number): Lv => (pct >= 80 ? 3 : pct >= 50 ? 2 : 1);

function load(): Record<string, Rec> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { return {}; }
}
function save(m: Record<string, Rec>) {
  try { localStorage.setItem(KEY, JSON.stringify(m)); } catch {}
  window.dispatchEvent(new CustomEvent(MASTERY_CHANGED));
}

/** Toàn bộ mức thành thạo; bài chưa có bản ghi nhưng đã có điểm bài tập cũ thì suy ra từ điểm. */
export function readMastery(): Record<string, Lv> {
  if (typeof window === "undefined") return {};
  const out: Record<string, Lv> = {};
  try {
    const kq: Record<string, { score?: number }> = JSON.parse(localStorage.getItem("ket-qua:v1") ?? "{}");
    for (const [slug, v] of Object.entries(kq)) if (!slug.includes("#") && typeof v?.score === "number") out[slug] = fromScore(v.score);
  } catch {}
  for (const [slug, r] of Object.entries(load())) out[slug] = r.lv;
  return out;
}

function set(m: Record<string, Rec>, slug: string, lv: Lv, now: number) {
  const cur = m[slug];
  m[slug] = { lv, at: now, since: lv >= 3 ? (cur && cur.lv >= 3 && cur.since ? cur.since : now) : undefined };
}

/** Làm xong bài tập của một bài với tỉ lệ đúng pct (0–100). */
export function recordPractice(slug: string, pct: number) {
  if (typeof window === "undefined") return;
  const m = load(), now = Date.now(), cur = m[slug];
  let lv = fromScore(pct);
  if (lv === 3 && cur && cur.lv >= 3 && (cur.lv === 4 || now - (cur.since ?? now) >= DAY)) lv = 4;
  set(m, slug, lv, now);
  save(m);
}

/** Ôn lại một bài (thách đấu, tự đánh giá): đúng thì lên nấc, sai thì tụt một nấc. */
export function recordReview(slug: string, ok: boolean) {
  if (typeof window === "undefined") return;
  const m = load(), now = Date.now();
  const cur: Lv = m[slug]?.lv ?? readMastery()[slug] ?? 0;
  let lv: Lv;
  if (ok) lv = cur >= 3 ? (cur === 4 || now - (m[slug]?.since ?? now) >= DAY ? 4 : 3) : (Math.min(3, Math.max(cur + 1, 2)) as Lv);
  else lv = Math.max(1, cur - 1) as Lv;
  if (!m[slug] && cur >= 3) m[slug] = { lv: cur, at: now, since: now };
  set(m, slug, lv, now);
  save(m);
}
