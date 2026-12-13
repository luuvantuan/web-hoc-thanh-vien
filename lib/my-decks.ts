// Bộ thẻ do người học tự tạo (giống Anki). Danh sách bộ lưu ở "bo-the:v1";
// từng thẻ nằm chung kho lặp lại ngắt quãng (lib/srs.ts) với id "u:<bộ>:<thẻ>".
import { addTombs, CHANGED, loadCards, newCard, saveCards, type SrsCard } from "@/lib/srs";

export type MyDeck = { id: string; name: string; created: number; mt?: number };
const KEY = "bo-the:v1";
export const MY_HREF = "/on-tap/bo-the";

const rid = () => Math.random().toString(36).slice(2, 10);
export const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").trim().replace(/\n/g, "<br>");
export const unesc = (s: string) =>
  s.replace(/<br>/g, "\n").replace(/&quot;/g, '"').replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&");

export function loadDecks(): MyDeck[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
}
export function saveDecks(d: MyDeck[]) {
  const old = new Map(loadDecks().map((x) => [x.id, x]));
  const now = Date.now();
  for (const x of d) { const o = old.get(x.id); if (!o || o.name !== x.name) x.mt = now; }
  addTombs([...old.keys()].filter((id) => !d.some((x) => x.id === id)).map((id) => `d:${id}`), now);
  localStorage.setItem(KEY, JSON.stringify(d));
  window.dispatchEvent(new Event(CHANGED));
}
export function writeSyncedDecks(d: MyDeck[]) { localStorage.setItem(KEY, JSON.stringify(d)); }

export const deckLabel = (d: MyDeck) => `✎ ${d.name}`;
export const isOwn = (c: SrsCard, d: MyDeck) => c.id.startsWith(`u:${d.id}:`);

export function cardsOf(d: MyDeck): SrsCard[] {
  return Object.values(loadCards()).filter((c) => isOwn(c, d)).sort((a, b) => a.id.localeCompare(b.id));
}

export function createDeck(name: string): MyDeck {
  const d = { id: rid(), name: name.trim(), created: Date.now() };
  saveDecks([...loadDecks(), d]);
  return d;
}

export function renameDeck(d: MyDeck, name: string) {
  const decks = loadDecks().map((x) => (x.id === d.id ? { ...x, name: name.trim() } : x));
  saveDecks(decks);
  const all = loadCards();
  for (const c of Object.values(all)) if (isOwn(c, d)) c.deck = `✎ ${name.trim()}`;
  saveCards(all);
}

export function deleteDeck(d: MyDeck) {
  saveDecks(loadDecks().filter((x) => x.id !== d.id));
  const all = loadCards();
  for (const k of Object.keys(all)) if (k.startsWith(`u:${d.id}:`)) delete all[k];
  saveCards(all);
}

/** Thêm nhiều thẻ; front/back là chữ thường (sẽ được thoát HTML). */
export function addCards(d: MyDeck, pairs: [string, string][]) {
  const all = loadCards();
  const t = Date.now().toString(36);
  pairs.forEach(([f, b], i) => {
    const id = `u:${d.id}:${t}${i.toString(36).padStart(3, "0")}${rid().slice(0, 3)}`;
    all[id] = newCard({ id, front: esc(f), back: esc(b), deck: deckLabel(d), href: MY_HREF });
  });
  saveCards(all);
}

export function updateCard(id: string, front: string, back: string) {
  const all = loadCards();
  if (all[id]) { all[id].front = esc(front); all[id].back = esc(back); saveCards(all); }
}
export function deleteCard(id: string) {
  const all = loadCards();
  delete all[id];
  saveCards(all);
}

/** Đọc văn bản dán vào / file Anki .txt: mỗi dòng "mặt trước<TAB>mặt sau" hoặc "mặt trước :: mặt sau". */
export function parsePairs(text: string): [string, string][] {
  return text.replace(/\r\n/g, "\n").split("\n")
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => {
      const parts = l.includes("\t") ? l.split("\t") : l.split(/\s+::\s+|::/);
      return [parts[0] ?? "", parts.slice(1).join(" ")] as [string, string];
    })
    .map(([f, b]) => [stripHtml(f), stripHtml(b)] as [string, string])
    .filter(([f, b]) => f.trim() && b.trim());
}
const stripHtml = (s: string) => unesc(s.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "")).trim();

/** Xuất bộ thẻ ra .txt tách bằng TAB – nhập thẳng được vào Anki. */
export function exportTxt(d: MyDeck): string {
  return cardsOf(d).map((c) => `${unesc(c.front).replace(/\n/g, "<br>")}\t${unesc(c.back).replace(/\n/g, "<br>")}`).join("\n");
}

export function download(name: string, text: string, type = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Sao lưu / khôi phục toàn bộ thẻ (kể cả tiến độ ôn) – dùng khi đổi máy, đổi trình duyệt. */
export function backupAll(): string {
  return JSON.stringify({ v: 1, at: new Date().toISOString(), decks: loadDecks(), cards: loadCards() });
}
export function restoreAll(text: string): number {
  const j = JSON.parse(text);
  if (!j || typeof j.cards !== "object" || !Array.isArray(j.decks)) throw new Error("File sao lưu không hợp lệ");
  const all = loadCards();
  let n = 0;
  for (const [k, c] of Object.entries(j.cards as Record<string, SrsCard>)) {
    if (!c || typeof c.front !== "string" || typeof c.back !== "string") continue;
    const mine = k.startsWith("u:");
    // Thẻ tự tạo: thoát lại HTML cho an toàn; thẻ bài học giữ nguyên nội dung gốc.
    const risky = (s: string) => /<\s*(script|iframe|object|embed)|\son\w+\s*=|javascript:/i.test(s);
    const clean = (s: string) => esc(unesc(s.replace(/<br>/g, "\n")));
    all[k] = mine || risky(c.front) || risky(c.back) ? { ...c, front: clean(c.front), back: clean(c.back) } : c;
    n++;
  }
  saveCards(all);
  const have = new Set(loadDecks().map((d) => d.id));
  saveDecks([...loadDecks(), ...(j.decks as MyDeck[]).filter((d) => d?.id && d?.name && !have.has(d.id))]);
  return n;
}
