// Tra nghĩa tiếng Việt của một từ tiếng Anh (dữ liệu OVDP Anh – Việt, GPL-2, trong public/tu-dien/vi/).
// Tự đưa dạng biến đổi về từ gốc: studies → study, went → go, running → run…
export type ViGroup = [pos: string, senses: string[]];
export type ViEntry = { word: string; base?: string; groups: ViGroup[] };
type Raw = { m?: ViGroup[]; x?: string };

const shard = new Map<string, Promise<Record<string, Raw>>>();
function get(w: string): Promise<Raw | undefined> {
  const k = (w + "_").slice(0, 2).replace(/[^a-z]/g, "_");
  if (!shard.has(k)) shard.set(k, fetch(`/tu-dien/vi/${k}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
  return shard.get(k)!.then((d) => d[w]);
}

/** Các dạng gốc có thể có của một từ, theo thứ tự ưu tiên. */
export function candidates(w: string): string[] {
  const c = [w];
  const add = (x: string) => x.length > 1 && !c.includes(x) && c.push(x);
  if (w.endsWith("'s")) add(w.slice(0, -2));
  if (w.endsWith("n't")) add(w.slice(0, -3));
  if (w.endsWith("ies")) add(w.slice(0, -3) + "y");
  if (w.endsWith("es")) add(w.slice(0, -2));
  if (w.endsWith("s") && !w.endsWith("ss")) add(w.slice(0, -1));
  if (w.endsWith("ied")) add(w.slice(0, -3) + "y");
  if (w.endsWith("ed")) { add(w.slice(0, -2)); add(w.slice(0, -1)); if (/(.)\1ed$/.test(w)) add(w.slice(0, -3)); }
  if (w.endsWith("ing")) { add(w.slice(0, -3)); add(w.slice(0, -3) + "e"); if (/(.)\1ing$/.test(w)) add(w.slice(0, -4)); if (w.endsWith("ying")) add(w.slice(0, -4) + "ie"); }
  if (w.endsWith("ier")) add(w.slice(0, -3) + "y");
  if (w.endsWith("iest")) add(w.slice(0, -4) + "y");
  if (w.endsWith("er")) { add(w.slice(0, -2)); add(w.slice(0, -1)); if (/(.)\1er$/.test(w)) add(w.slice(0, -3)); }
  if (w.endsWith("est")) { add(w.slice(0, -3)); add(w.slice(0, -2)); if (/(.)\1est$/.test(w)) add(w.slice(0, -4)); }
  if (w.endsWith("ly")) { add(w.slice(0, -2)); if (w.endsWith("ily")) add(w.slice(0, -3) + "y"); }
  return c;
}

const cache = new Map<string, Promise<ViEntry | null>>();
export function viLookup(raw: string): Promise<ViEntry | null> {
  const w = raw.trim().toLowerCase().replace(/’/g, "'");
  if (!cache.has(w))
    cache.set(w, (async () => {
      for (const c of candidates(w)) {
        let e = await get(c);
        let base = c !== w ? c : undefined;
        if (e?.x) { const r = await get(e.x); if (r?.m) { base = e.x; e = r; } }
        if (e?.m?.length) return { word: w, base, groups: e.m };
      }
      return null;
    })());
  return cache.get(w)!;
}

// ---- Cụm từ: chạm một từ → tìm cụm dài nhất chứa từ đó (look after, in spite of, be interested in…) ----
const pshard = new Map<string, Promise<Record<string, string[]>>>();
function getPhrase(k: string): Promise<string[] | undefined> {
  const s = (k + "_").slice(0, 2).replace(/[^a-z]/g, "_");
  if (!pshard.has(s)) pshard.set(s, fetch(`/tu-dien/vi-cum/${s}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
  return pshard.get(s)!.then((d) => d[k]);
}

const BE = new Set(["am", "is", "are", "was", "were", "been", "being", "be", "'m", "'re", "'s"]);
const IRREG: Record<string, string> = {
  went: "go", gone: "go", goes: "go", took: "take", taken: "take", got: "get", gotten: "get", gave: "give", given: "give",
  came: "come", made: "make", did: "do", does: "do", done: "do", had: "have", has: "have", put: "put", ran: "run",
  woke: "wake", woken: "wake", grew: "grow", grown: "grow", brought: "bring", broke: "break", broken: "break",
  caught: "catch", kept: "keep", found: "find", stood: "stand", sat: "sit", threw: "throw", thrown: "throw", cut: "cut",
  spent: "spend", paid: "pay", set: "set", saw: "see", seen: "see", looked: "look", picked: "pick", turned: "turn",
};
function firstForms(w: string): string[] {
  const out = [w];
  if (BE.has(w)) out.push("be");
  if (IRREG[w]) out.push(IRREG[w]);
  for (const c of candidates(w)) if (!out.includes(c)) out.push(c);
  return out;
}

export type PhraseHit = { start: number; end: number; text: string; meanings: string[] };
/** words: các từ (chữ thường) của một đoạn liền mạch; i: vị trí từ được chạm. */
export async function phraseAt(words: string[], i: number): Promise<PhraseHit | null> {
  for (let len = Math.min(6, words.length); len >= 2; len--) {
    for (let s = Math.max(0, i - len + 1); s <= i && s + len <= words.length; s++) {
      const rest = words.slice(s + 1, s + len).join(" ");
      for (const f of firstForms(words[s])) {
        const m = await getPhrase(`${f} ${rest}`);
        if (m?.length) return { start: s, end: s + len, text: `${f} ${rest}`, meanings: m };
      }
    }
  }
  return null;
}
