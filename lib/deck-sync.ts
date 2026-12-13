// Gộp dữ liệu thẻ nhớ giữa các máy (dùng ở cả trình duyệt lẫn server, không chạm localStorage).
// Mỗi thẻ/bộ có mt = lúc sửa gần nhất; bản nào mới hơn thì thắng. Xoá được ghi bằng dấu "c:<id>" / "d:<id>".
import { esc, unesc, type MyDeck } from "@/lib/my-decks";
import type { SrsCard } from "@/lib/srs";

export type Snapshot = { v: 2; decks: MyDeck[]; cards: Record<string, SrsCard>; del: Record<string, number> };
export const emptySnap = (): Snapshot => ({ v: 2, decks: [], cards: {}, del: {} });

const KEEP_TOMBS = 180 * 86_400_000;
const newer = (a: SrsCard, b: SrsCard) =>
  (a.mt ?? 0) !== (b.mt ?? 0) ? (a.mt ?? 0) > (b.mt ?? 0) : a.reps !== b.reps ? a.reps > b.reps : a.due >= b.due;

export function merge(a: Snapshot, b: Snapshot, now = Date.now()): Snapshot {
  const del: Record<string, number> = {};
  for (const [k, t] of [...Object.entries(a.del), ...Object.entries(b.del)])
    if (now - t < KEEP_TOMBS) del[k] = Math.max(del[k] ?? 0, t);

  const cards: Record<string, SrsCard> = {};
  for (const src of [a.cards, b.cards])
    for (const [k, c] of Object.entries(src)) if (!cards[k] || newer(c, cards[k])) cards[k] = c;
  for (const k of Object.keys(cards)) if ((del[`c:${k}`] ?? -1) >= (cards[k].mt ?? 0)) delete cards[k];

  const decks = new Map<string, MyDeck>();
  for (const d of [...a.decks, ...b.decks]) {
    const o = decks.get(d.id);
    if (!o || (d.mt ?? 0) > (o.mt ?? 0)) decks.set(d.id, d);
  }
  for (const id of [...decks.keys()]) if ((del[`d:${id}`] ?? -1) >= (decks.get(id)!.mt ?? 0)) decks.delete(id);
  // Thẻ tự tạo của bộ đã bị xoá thì bỏ luôn.
  for (const k of Object.keys(cards)) if (k.startsWith("u:") && !decks.has(k.split(":")[1])) delete cards[k];

  return { v: 2, decks: [...decks.values()].sort((x, y) => x.created - y.created), cards, del };
}

const risky = (s: string) => /<\s*(script|iframe|object|embed|style|link|meta)|\son\w+\s*=|javascript:/i.test(s);
const clean = (s: string) => esc(unesc(s.replace(/<br>/g, "\n")));
const num = (x: unknown, d = 0) => (typeof x === "number" && Number.isFinite(x) ? x : d);
const str = (x: unknown, max: number) => (typeof x === "string" ? x.slice(0, max) : "");

/** Kiểm tra + làm sạch dữ liệu nhận được (không tin dữ liệu từ máy khác/từ mạng). */
export function sanitize(x: unknown): Snapshot {
  const j = (x ?? {}) as Partial<Snapshot>;
  const out = emptySnap();
  if (j.cards && typeof j.cards === "object")
    for (const [k, c] of Object.entries(j.cards).slice(0, 50_000)) {
      if (!c || typeof c.front !== "string" || typeof c.back !== "string" || k.length > 200) continue;
      const front = str(c.front, 5000), back = str(c.back, 10000);
      const mine = k.startsWith("u:");
      out.cards[k] = {
        id: k, deck: str(c.deck, 200), href: str(c.href, 300).startsWith("/") ? str(c.href, 300) : "/on-tap",
        front: mine || risky(front) ? clean(front) : front, back: mine || risky(back) ? clean(back) : back,
        ease: num(c.ease, 2.5), interval: num(c.interval), reps: num(c.reps), due: num(c.due), lapses: num(c.lapses), mt: num(c.mt),
      };
    }
  if (Array.isArray(j.decks))
    for (const d of j.decks.slice(0, 2000))
      if (d && typeof d.id === "string" && typeof d.name === "string" && d.id.length < 40)
        out.decks.push({ id: d.id, name: d.name.slice(0, 80), created: num(d.created), mt: num(d.mt) });
  if (j.del && typeof j.del === "object")
    for (const [k, t] of Object.entries(j.del).slice(0, 100_000)) if (k.length < 220) out.del[k] = num(t);
  return out;
}
