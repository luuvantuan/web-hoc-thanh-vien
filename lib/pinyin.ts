// Pinyin dạng số (xue2 xi2, lu:4) -> dấu thanh (xué xí, lǜ), và bỏ dấu để so khớp.
const MARKS: Record<string, string[]> = {
  a: ["ā", "á", "ǎ", "à"], e: ["ē", "é", "ě", "è"], i: ["ī", "í", "ǐ", "ì"],
  o: ["ō", "ó", "ǒ", "ò"], u: ["ū", "ú", "ǔ", "ù"], ü: ["ǖ", "ǘ", "ǚ", "ǜ"],
};

function syllable(s: string): string {
  const m = s.match(/^([a-zü:]+?)([1-5])$/i);
  let base = (m ? m[1] : s).replace(/u:|v/gi, "ü");
  const tone = m ? Number(m[2]) : 5;
  if (tone === 5 || tone < 1) return base;
  const lower = base.toLowerCase();
  let idx = lower.search(/[ae]/);
  if (idx < 0) idx = lower.indexOf("ou");
  if (idx < 0) for (let i = lower.length - 1; i >= 0; i--) if ("iouü".includes(lower[i])) { idx = i; break; }
  if (idx < 0) return base;
  const ch = lower[idx];
  const mark = MARKS[ch]?.[tone - 1];
  if (!mark) return base;
  const up = base[idx] !== ch;
  base = base.slice(0, idx) + (up ? mark.toUpperCase() : mark) + base.slice(idx + 1);
  return base;
}

export const toMarks = (py: string) => py.split(/\s+/).map(syllable).join(" ");
/** Bỏ dấu thanh, số, khoảng trắng: "xué xí" / "xue2 xi2" -> "xuexi"; ü -> u. */
export const pyKey = (s: string) =>
  s.toLowerCase().replace(/u:|v/g, "u").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z]/g, "");
