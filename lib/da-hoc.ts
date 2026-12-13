// Bài người học tự đánh dấu "đã học xong". Lưu trên máy (localStorage), đồng bộ giữa các máy khi đã đăng nhập
// (components/DoneSync.tsx → app/api/da-hoc). Mỗi bài giữ thời điểm đổi gần nhất để gộp: lần đổi sau thắng.
export type DoneRec = { d: 0 | 1; t: number };
export type DoneMap = Record<string, DoneRec>;

const KEY = "da-hoc:v1";
export const DONE_CHANGED = "da-hoc:changed";
export const DONE_MAX = 20000;

const SLUG = /^[a-z0-9][a-z0-9-]{0,199}$/;

/** Kiểm dữ liệu (từ máy hoặc từ server); bỏ các dòng hỏng. */
export function cleanDone(x: unknown): DoneMap {
  const out: DoneMap = {};
  if (!x || typeof x !== "object" || Array.isArray(x)) return out;
  for (const [slug, r] of Object.entries(x as Record<string, unknown>)) {
    const rec = r as Partial<DoneRec> | null;
    if (!SLUG.test(slug) || !rec || (rec.d !== 0 && rec.d !== 1) || typeof rec.t !== "number" || !Number.isFinite(rec.t)) continue;
    out[slug] = { d: rec.d, t: rec.t };
    if (Object.keys(out).length >= DONE_MAX) break;
  }
  return out;
}

/** Gộp hai bản: với mỗi bài, bản đổi sau thắng. */
export function mergeDone(a: DoneMap, b: DoneMap): DoneMap {
  const out: DoneMap = { ...a };
  for (const [slug, r] of Object.entries(b)) if (!out[slug] || r.t > out[slug].t) out[slug] = r;
  return out;
}

export function loadDone(): DoneMap {
  if (typeof window === "undefined") return {};
  try { return cleanDone(JSON.parse(localStorage.getItem(KEY) ?? "{}")); } catch { return {}; }
}

export function writeDone(m: DoneMap, notify = true) {
  try { localStorage.setItem(KEY, JSON.stringify(m)); } catch {}
  if (notify) window.dispatchEvent(new CustomEvent(DONE_CHANGED));
}

/** Tập các bài đang được đánh dấu đã học. */
export function readDone(): Set<string> {
  return new Set(Object.entries(loadDone()).filter(([, r]) => r.d === 1).map(([s]) => s));
}

export function setDone(slug: string, done: boolean) {
  if (typeof window === "undefined" || !SLUG.test(slug)) return;
  const m = loadDone();
  m[slug] = { d: done ? 1 : 0, t: Date.now() };
  writeDone(m);
}
