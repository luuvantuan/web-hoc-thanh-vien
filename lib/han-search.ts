import "server-only";
// Tìm từ trong data/zh/dict.json theo chữ Hán, pinyin, âm Hán Việt hoặc nghĩa tiếng Việt.
import { readFileSync } from "node:fs";
import path from "node:path";
import { pyKey, toMarks } from "@/lib/pinyin";

type Row = [string, string, string, string, string, number, number]; // giản, phồn, pinyin, hv, nghĩa, hsk, tần suất
export type HanHit = { s: string; t?: string; py: string; hv: string; vi: string[]; hsk: number; by: string };

let DB: { rows: Row[]; alt: Record<string, string[]>; keys: string[]; hvPlain: string[]; hvKey: string[] } | null = null;
function db() {
  if (!DB) {
    const j = JSON.parse(readFileSync(path.join(process.cwd(), "data/zh/dict.json"), "utf8")) as { rows: Row[]; alt: Record<string, string[]> };
    DB = { ...j, keys: j.rows.map((r) => pyKey(r[2])), hvPlain: j.rows.map((r) => plain(r[3])), hvKey: j.rows.map((r) => vkey(r[3])) };
  }
  return DB;
}

const HAN = /[\u3400-\u9fff\uf900-\ufaff]/;
/** So Hán Việt không phụ thuộc chỗ đặt dấu (thuỷ = thủy, hoà = hòa): dấu thanh đưa về cuối mỗi tiếng. */
const TONES = /[̣̀́̃̉]/g;
const vkey = (s: string) =>
  s.toLowerCase().normalize("NFD").split(/\s+/).map((w) => w.replace(TONES, "") + (w.match(TONES)?.[0] ?? "")).join(" ").normalize("NFC");
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").normalize("NFC");
/** q xuất hiện như một cụm từ trọn vẹn trong g (không dính chữ khác). */
function wordIn(g: string, q: string) {
  let at = g.indexOf(q);
  while (at >= 0) {
    const before = at === 0 ? " " : g[at - 1];
    const after = at + q.length >= g.length ? " " : g[at + q.length];
    if (" ;,".includes(before) && " ;,".includes(after)) return true;
    at = g.indexOf(q, at + 1);
  }
  return false;
}
const hasViDiacritics = (s: string) => /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(s);
const hasPinyinTone = (s: string) => /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i.test(s) || /[a-z][1-5]/i.test(s);

export function searchHan(raw: string, limit = 40): HanHit[] {
  const q = raw.trim().toLowerCase().normalize("NFC").slice(0, 40);
  if (!q) return [];
  const { rows, alt, keys, hvPlain, hvKey } = db();
  const score = new Map<number, { sc: number; by: string }>();
  const add = (i: number, sc: number, by: string) => {
    const r = rows[i];
    const bonus = (r[5] ? 30 - r[5] * 3 : 0) + (r[6] < 999999 ? 10 - Math.min(10, r[6] / 1000) : 0) - r[0].length * 0.5 - (r[2][0] <= "Z" ? 8 : 0);
    const cur = score.get(i);
    if (!cur || cur.sc < sc + bonus) score.set(i, { sc: sc + bonus, by });
  };

  if (HAN.test(q)) {
    const han = [...q].filter((c) => HAN.test(c)).join("");
    rows.forEach((r, i) => {
      if (r[0] === han || r[1] === han) add(i, 100, "chữ Hán");
      else if (han.length > 1 && (r[0].startsWith(han) || r[1].startsWith(han))) add(i, 40, "chữ Hán");
      else if (r[0].length === 1 && han.includes(r[0])) add(i, 60 - han.indexOf(r[0]), "từng chữ");
    });
  } else {
    const k = pyKey(q);
    const toned = hasPinyinTone(q);
    const qMarks = q.replace(/\s+/g, "");
    const vi = hasViDiacritics(q) && !/[āǎēěīǐōǒūǔǖǘǚǜ]/.test(q);
    const qPlain = plain(q);
    const qKey = vkey(q);
    rows.forEach((r, i) => {
      // pinyin
      if (k && keys[i] === k) {
        if (!toned) { if (!vi) add(i, 80, "pinyin"); }
        else if (toMarks(r[2]).toLowerCase().replace(/\s+/g, "") === qMarks || r[2].toLowerCase().replace(/\s+/g, "").replace(/u:/g, "v") === qMarks.replace(/ü/g, "v")) add(i, 95, "pinyin");
      }
      // Hán Việt
      if (r[3]) {
        if (hvKey[i] === qKey) add(i, 90, "Hán Việt");
        else if (!vi && hvPlain[i] === qPlain) add(i, 70, "Hán Việt");
      }
      if (r[0].length === 1 && !q.includes(" ")) {
        const a = alt[r[1] || r[0]];
        if (a && (a.some((x) => vkey(x) === qKey) || (!vi && a.some((x) => plain(x) === qPlain)))) add(i, 65, "Hán Việt");
      }
      // nghĩa tiếng Việt
      if (q.length >= 2) {
        const gl = r[4].split("/");
        for (const g0 of gl) {
          const g = g0.replace(/\([^)]*\)/g, "").trim().toLowerCase();
          const parts = g.split(/[;,]\s*/);
          if (parts.includes(q)) { add(i, 85, "nghĩa"); break; }
          if (parts.some((p) => p.startsWith(q + " "))) { add(i, 45, "nghĩa"); break; }
          if (vi && q.length >= 3 && wordIn(g, q)) { add(i, 25, "nghĩa"); break; }
        }
      }
    });
  }
  return [...score.entries()]
    .sort((a, b) => b[1].sc - a[1].sc)
    .slice(0, limit)
    .map(([i, { by }]) => {
      const r = rows[i];
      return { s: r[0], t: r[1] || undefined, py: toMarks(r[2]), hv: r[3], vi: r[4].split("/").slice(0, 6), hsk: r[2][0] <= "Z" ? 0 : r[5], by };
    });
}

let EXACT: Map<string, number> | null = null;
/** Từ dài nhất trong từ điển chứa chữ thứ i của chuỗi chữ Hán `run` (để chạm vào chữ trong bài là ra cả từ). */
export function wordAt(run: string, i: number): (HanHit & { start: number; end: number }) | null {
  const { rows } = db();
  if (!EXACT) {
    EXACT = new Map();
    rows.forEach((r, k) => {
      for (const w of [r[0], r[1]]) {
        if (!w) continue;
        const cur = EXACT!.get(w);
        const proper = (x: Row) => (x[2][0] <= "Z" ? 1 : 0); // tên riêng (pinyin viết hoa) xếp sau
        if (cur === undefined || proper(rows[cur]) > proper(r) || (proper(rows[cur]) === proper(r) && (rows[cur][6] ?? 1e9) > (r[6] ?? 1e9))) EXACT!.set(w, k); // cùng chữ: lấy nghĩa phổ biến hơn
      }
    });
  }
  const chars = [...run].slice(0, 40);
  for (let len = Math.min(6, chars.length); len >= 1; len--) {
    for (let s = Math.max(0, i - len + 1); s <= i && s + len <= chars.length; s++) {
      const w = chars.slice(s, s + len).join("");
      const k = EXACT.get(w);
      if (k !== undefined) {
        const r = rows[k];
        return { s: r[0], t: r[1] !== r[0] ? r[1] : undefined, py: toMarks(r[2]), hv: r[3], vi: r[4].split("/").map((x) => x.trim()).filter(Boolean), hsk: r[5], by: "chữ Hán", start: s, end: s + len };
      }
    }
  }
  return null;
}
