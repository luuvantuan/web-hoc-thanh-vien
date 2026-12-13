// Từ điển Việt – Anh (OVDP, GPL-2): public/tu-dien/vi-en/<2 chữ đầu không dấu>.json
export type ViEnEntry = { m: [string, string[]][]; e?: [string, string][] };
type Shard = Record<string, ViEnEntry>;
const cache = new Map<string, Promise<Shard>>();

export const plainVi = (s: string) =>
  s.toLowerCase().replace(/đ/g, "d").normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC");
export const hasViMarks = (s: string) => /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i.test(s);
export const normVi = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();

function shard(q: string) {
  const k = (plainVi(q).replace(/[^a-z]/g, "") + "__").slice(0, 2).replace(/[^a-z]/g, "_");
  if (!cache.has(k)) cache.set(k, fetch(`/tu-dien/vi-en/${k}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
  return cache.get(k)!;
}

/** Tra tiếng Việt: mục đúng từ (nếu có) và các từ gần giống (cùng chữ khi bỏ dấu, hoặc bắt đầu bằng từ đó). */
const CLASSIFIER = /^(con|cái|chiếc|quả|trái|cây|bông|củ|tờ|quyển|cuốn|ngôi|toà|tòa|người|sự|việc|cuộc|những|các|một)\s+/;

export async function viEnLookup(raw: string): Promise<{ word?: string; entry?: ViEnEntry; similar: string[] }> {
  const r = await lookupOnce(normVi(raw));
  // "con mèo", "quả táo" → từ điển ghi "mèo", "táo": thử bỏ từ chỉ loại ở đầu.
  if (!r.entry && CLASSIFIER.test(normVi(raw))) {
    const r2 = await lookupOnce(normVi(raw).replace(CLASSIFIER, ""));
    if (r2.entry) return { ...r2, similar: [...r.similar, ...r2.similar].slice(0, 16) };
  }
  // Cụm không phải mục riêng (vd "mèo cái"): tìm trong câu ví dụ của từ đầu cụm.
  if (!r.entry) {
    const q = normVi(raw).replace(CLASSIFIER, "");
    const parts = q.split(" ");
    for (let n = parts.length - 1; n >= 1; n--) {
      const head = await lookupOnce(parts.slice(0, n).join(" "));
      const ex = head.entry?.e?.find(([vi]) => normVi(vi) === q);
      if (ex) return { word: q, entry: { m: [["", [ex[1]]]], e: head.entry!.e!.filter((x) => x !== ex) }, similar: [head.word!, ...r.similar].filter(Boolean).slice(0, 16) };
    }
  }
  return r;
}

async function lookupOnce(q: string): Promise<{ word?: string; entry?: ViEnEntry; similar: string[] }> {
  if (!q) return { similar: [] };
  const d = await shard(q);
  const p = plainVi(q);
  const exact = d[q] ? q : undefined;
  const same = Object.keys(d).filter((k) => k !== q && plainVi(k) === p);
  const longer = Object.keys(d).filter((k) => k !== q && (k.startsWith(q + " ") || (!hasViMarks(q) && plainVi(k).startsWith(p + " "))))
    .sort((a, b) => a.length - b.length);
  const word = exact ?? (same.length === 1 ? same[0] : undefined);
  return { word, entry: word ? d[word] : undefined, similar: [...same.filter((k) => k !== word), ...longer].slice(0, 16) };
}
