// Từ điển Anh – Anh cho người học: phát âm kiểu AHD (đổi từ CMU Pronouncing Dictionary, giọng Mỹ, file tĩnh
// public/tu-dien/ahd/<chữ đầu>.json) + định nghĩa, ví dụ, âm thanh từ Wiktionary qua Free Dictionary API.
export type Sense = { definition: string; example?: string };
export type Meaning = { pos: string; senses: Sense[]; synonyms: string[] };
export type Entry = { word: string; ahd?: string; ipa?: string; audio?: string; meanings: Meaning[] };

export const AHD_URL = (w: string) => `https://ahdictionary.com/word/search.html?q=${encodeURIComponent(w)}`;
export const norm = (w: string) => w.trim().toLowerCase().replace(/[’]/g, "'").replace(/[^a-z' -]/g, "");

const ahdCache = new Map<string, Promise<Record<string, string>>>();
export async function ahdOf(w: string): Promise<string | undefined> {
  const k = /^[a-z]/.test(w) ? w[0] : "";
  if (!k) return;
  if (!ahdCache.has(k)) ahdCache.set(k, fetch(`/tu-dien/ahd/${k}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
  const d = await ahdCache.get(k)!;
  if (d[w]) return d[w];
  // cụm từ: ghép phát âm từng từ
  const parts = w.split(/[ -]+/).filter(Boolean);
  if (parts.length > 1) {
    const each = await Promise.all(parts.map((p) => ahdOf(p)));
    if (each.every(Boolean)) return each.map((x) => x!.split(", ")[0]).join(" ");
  }
}

const cache = new Map<string, Promise<Entry | null>>();
export function lookup(raw: string): Promise<Entry | null> {
  const w = norm(raw);
  if (!w) return Promise.resolve(null);
  if (!cache.has(w)) cache.set(w, load(w));
  return cache.get(w)!;
}

async function load(w: string): Promise<Entry | null> {
  const [ahd, api] = await Promise.all([
    ahdOf(w),
    fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ]);
  type Api = { phonetic?: string; phonetics?: { text?: string; audio?: string }[];
    meanings?: { partOfSpeech: string; synonyms?: string[]; definitions: { definition: string; example?: string; synonyms?: string[] }[] }[] };
  const list: Api[] = Array.isArray(api) ? api : [];
  if (!list.length && !ahd) return null;
  const phon = list.flatMap((e) => e.phonetics ?? []);
  const audio = phon.find((p) => p.audio?.includes("-us."))?.audio || phon.find((p) => p.audio)?.audio || undefined;
  const ipa = phon.find((p) => p.text)?.text || list.find((e) => e.phonetic)?.phonetic;
  const byPos = new Map<string, Meaning>();
  for (const e of list)
    for (const m of e.meanings ?? []) {
      const g = byPos.get(m.partOfSpeech) ?? { pos: m.partOfSpeech, senses: [], synonyms: [] };
      for (const d of m.definitions) if (g.senses.length < 6) g.senses.push({ definition: d.definition, example: d.example });
      for (const s of [...(m.synonyms ?? []), ...m.definitions.flatMap((d) => d.synonyms ?? [])])
        if (!g.synonyms.includes(s) && g.synonyms.length < 8) g.synonyms.push(s);
      byPos.set(m.partOfSpeech, g);
    }
  // Từ loại có nhiều nghĩa hơn (thường là nghĩa phổ biến) lên trước.
  const meanings = [...byPos.values()].sort((a, b) => b.senses.length - a.senses.length);
  return { word: w, ahd, ipa, audio, meanings };
}

/** Lấy các từ tiếng Anh "tra được" trong mặt thẻ: chỉ khi nội dung chủ yếu là chữ Latin, tối đa 4 từ. */
export function englishWords(html: string): string[] {
  const text = html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, " ").replace(/&[a-z]+;/g, " ");
  const first = text.split(/\n|\s[–—-]\s|[(:=/]/)[0].trim();
  if (!first || /[\p{Script=Han}]/u.test(first) || /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(first)) return [];
  const words = first.match(/[A-Za-z][A-Za-z']*/g) ?? [];
  if (!words.length || words.length > 6) return [];
  const stop = new Set(["a", "an", "the", "to", "of", "i", "you", "is", "are", "am", "it", "be", "and", "or", "in", "on", "at", "my", "your"]);
  const pick = words.length <= 2 ? [words.join(" ")] : [];
  for (const w of words) if (!stop.has(w.toLowerCase()) && w.length > 1) pick.push(w);
  return [...new Set(pick.map((w) => w.toLowerCase()))].slice(0, 4);
}
