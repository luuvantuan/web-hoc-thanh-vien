// Hình minh hoạ cho thẻ nhớ: tự chọn emoji theo từ tiếng Anh hoặc từ khoá tiếng Việt trên thẻ.
// Thẻ có hình riêng (<img> hoặc .fc-art do người soạn đặt) thì giữ hình riêng.
import { candidates } from "@/lib/en-vi";

type Maps = { en: Record<string, string>; vi: Record<string, string> };
let maps: Promise<Maps> | null = null;
const load = () => (maps ??= fetch("/tu-dien/emoji.json").then((r) => (r.ok ? r.json() : { en: {}, vi: {} })).catch(() => ({ en: {}, vi: {} })));

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
const VI = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;

const RULE = /[?→=+<>%/|()\d]|…|___/; // thẻ ngữ pháp, công thức: không gắn hình

function enArt(t: string, en: Record<string, string>) {
  if (RULE.test(t)) return;
  const s = t.toLowerCase().replace(/^(a|an|the|to)\s+/, "").replace(/[^a-z' -]/g, " ").replace(/\s+/g, " ").trim();
  if (s.length < 3) return;
  const ws = s.split(" ");
  if (ws.length > 3) return;
  if (en[s]) return en[s];
  if (ws.length === 1) for (const c of candidates(s)) if (en[c]) return en[c];
}

const CLASSIFIER = /^(con|quả|trái|cái|chiếc|bông|củ|tờ|quyển|cuốn|ngôi|toà|tòa|chú|cô|bác|người|những|các)\s+/;

function viArt(t: string, vi: Record<string, string>) {
  if (RULE.test(t)) return;
  let s = t.toLowerCase().replace(/[^\p{L}\p{N} ,;]/gu, " ").replace(/\s+/g, " ").trim();
  s = s.split(/[,;]/)[0].trim(); // "quả táo, trái táo" → nghĩa đầu
  const bare = s.replace(CLASSIFIER, "");
  if (vi[s]) return vi[s];
  if (vi[bare]) return vi[bare];
  // Cụm từ khoá ≥ 2 tiếng (cụ thể, ít nhầm) nằm ở đầu thuật ngữ: "phản ứng toả nhiệt" → "toả nhiệt"? không — chỉ lấy khi khớp đầu.
  let best: string | undefined, len = 0;
  for (const [k, e] of Object.entries(vi)) {
    if (!k.includes(" ") || k.length <= len) continue;
    if (bare === k || bare.startsWith(k + " ") || bare.endsWith(" " + k)) { best = e; len = k.length; }
  }
  return best;
}

// Tranh vẽ riêng (public/minh-hoa/tu-vung/*.svg) — ưu tiên hơn emoji.
const DRAWN: Record<string, string> = {};
for (const line of `cat|mèo|con mèo
dog|chó|con chó
fish|cá|con cá
bird|chim|con chim
rabbit|thỏ|con thỏ
elephant|voi|con voi
monkey|khỉ|con khỉ
cow|bò|con bò
pig|lợn|heo|con lợn|con heo
duck|vịt|con vịt
tiger|hổ|cọp|con hổ
chicken|gà|con gà|hen
apple|táo|quả táo|trái táo
banana|chuối|quả chuối|trái chuối
orange|cam|quả cam|trái cam
grapes|grape|nho|quả nho|chùm nho
watermelon|dưa hấu|quả dưa hấu
bread|bánh mì
egg|trứng|quả trứng
milk|sữa
rice|cơm|gạo|bát cơm
cake|bánh ngọt|bánh kem|bánh sinh nhật
ice-cream|ice cream|kem
carrot|cà rốt|củ cà rốt
book|sách|quyển sách|cuốn sách
pen|bút|bút bi|cái bút
pencil|bút chì|cái bút chì
ruler|thước|thước kẻ|cái thước
bag|schoolbag|school bag|cặp|cặp sách|ba lô|cái cặp
eraser|rubber|tẩy|cục tẩy|cái tẩy
desk|bàn|bàn học|cái bàn
chair|ghế|cái ghế
board|blackboard|bảng|bảng đen|cái bảng
notebook|vở|quyển vở|cuốn vở
scissors|kéo|cái kéo
clock|đồng hồ|cái đồng hồ`.split(/\n/)) {
  const [file, ...keys] = line.split("|");
  for (const k of [file, ...keys]) DRAWN[k] = `/minh-hoa/tu-vung/${file}.svg`;
}

function drawnFor(t: string) {
  const s = t.toLowerCase().replace(/<[^>]+>/g, " ").replace(/^(a|an|the)\s+/, "").split(/[,;(]/)[0].replace(/[^\p{L} -]/gu, " ").replace(/\s+/g, " ").trim();
  if (DRAWN[s]) return DRAWN[s];
  if (s.endsWith("s") && DRAWN[s.slice(0, -1)]) return DRAWN[s.slice(0, -1)];
  const bare = s.replace(CLASSIFIER, "");
  return DRAWN[bare];
}

export function hasOwnArt(html: string) {
  return /<img\b|class="fc-art"/.test(html);
}

/** Tranh vẽ (đường dẫn "/…svg") hoặc emoji minh hoạ cho thẻ, hoặc undefined nếu không tìm được hình hợp. */
export async function artFor(front: string, back: string): Promise<string | undefined> {
  if (hasOwnArt(front) || hasOwnArt(back)) return;
  const f = text(front), b = text(back);
  const d = drawnFor(f) ?? (/^[a-z' -]+$/i.test(f) || /\p{Script=Han}/u.test(f) ? drawnFor(b.split(/[–—:]/).pop() ?? b) : undefined);
  if (d) return d;
  const { en, vi } = await load();
  const isEn = (s: string) => /[a-z]/i.test(s) && !VI.test(s) && !/\p{Script=Han}/u.test(s);
  if (isEn(f)) return enArt(f, en) ?? (VI.test(b) && /^[a-z' -]+$/i.test(f) ? viArt(b, vi) : undefined); // thẻ từ vựng Anh → Việt
  if (/\p{Script=Han}/u.test(f)) return viArt(b.split(/[–—:]/).pop() ?? b, vi); // thẻ chữ Hán: nghĩa ở mặt sau
  return viArt(f, vi);
}
