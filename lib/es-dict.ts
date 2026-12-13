// Từ điển Tây Ban Nha (Wiktionary qua kaikki.org, CC BY-SA 4.0): public/tu-dien/es/<2 chữ đầu không dấu>.json
export type EsEntry = { m?: [string, string, string[]][]; i?: string; v?: string[]; x?: [string, string][]; f?: [string, number][] };
type Shard = Record<string, EsEntry>;
const cache = new Map<string, Promise<Shard>>();
let dang: Promise<string[]> | null = null;

export const plainEs = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC");
export const normEs = (s: string) => s.normalize("NFC").toLowerCase().replace(/[¿?¡!.,;:"]/g, "").replace(/\s+/g, " ").trim();
const shard = (w: string) => {
  const k = (plainEs(w).replace(/[^a-z]/g, "") + "__").slice(0, 2).replace(/[^a-z]/g, "_");
  if (!cache.has(k)) cache.set(k, fetch(`/tu-dien/es/${k}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
  return cache.get(k)!;
};
export const formNames = () => (dang ??= fetch("/tu-dien/es/_dang.json").then((r) => r.json()).catch(() => []));

export type EsResult = { word: string; entry?: EsEntry; forms: { lemma: string; desc: string; entry?: EsEntry }[]; similar: string[] };

/** Tra một từ tiếng Tây Ban Nha; gõ không dấu cũng được (hablo, esta → está). Dạng chia/số nhiều dẫn về từ gốc. */
export async function esLookup(raw: string): Promise<EsResult | null> {
  const q = normEs(raw);
  if (!q) return null;
  const d = await shard(q);
  let word = q;
  if (!d[q]) {
    const alt = Object.keys(d).find((k) => plainEs(k) === plainEs(q));
    if (alt) word = alt;
  }
  const e = d[word];
  const names = await formNames();
  const forms = await Promise.all((e?.f ?? []).map(async ([lemma, i]) => ({ lemma, desc: names[i] ?? "", entry: (await shard(lemma))[lemma] })));
  const p = plainEs(q);
  const similar = Object.keys(d).filter((k) => k !== word && plainEs(k).startsWith(p)).sort((a, b) => a.length - b.length).slice(0, 12);
  return { word, entry: e?.m ? e : undefined, forms, similar };
}

const revCache = new Map<string, Promise<Record<string, string[]>>>();
/** Từ tiếng Anh → các từ Tây Ban Nha (nghĩa chính trước). */
export async function esFromEnglish(en: string): Promise<string[]> {
  const h = en.toLowerCase().replace(/\(.*?\)/g, "").replace(/^(to|a|an|the)\s+/, "").trim();
  if (!/^[a-z][a-z' -]*$/.test(h)) return [];
  const k = (h.replace(/[^a-z]/g, "") + "__").slice(0, 2).replace(/[^a-z]/g, "_");
  if (!revCache.has(k)) revCache.set(k, fetch(`/tu-dien/es-en/${k}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
  return (await revCache.get(k)!)[h] ?? [];
}
