"use client";
// Chạm vào một từ ngoại ngữ (Anh / Tây Ban Nha / Trung) trong vùng có data-wordtap → hiện nghĩa tiếng Việt ngay cạnh từ,
// ưu tiên nghĩa của CẢ CỤM (như Duolingo). Không sửa DOM: lấy chữ dưới ngón tay bằng caretRangeFromPoint / caretPositionFromPoint.
// Thứ tự tra: cụm có trong bài học (thẻ nhớ do bài soạn) → cụm từ điển (Anh) → từ đơn.
import { addCards, createDeck, loadDecks } from "@/lib/my-decks";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { EnModal } from "./EnChips";
import { Ahd } from "./EnEntry";
import { ahdOf } from "@/lib/en-dict";
import { phraseAt, viLookup } from "@/lib/en-vi";
import { esLookup } from "@/lib/es-dict";
import { speak } from "@/lib/speak";

export type TapLang = "en" | "es" | "zh";
const CH: Record<TapLang, string> = { en: "A-Za-z'’\\-", es: "A-Za-zÁÉÍÓÚÜÑáéíóúüñ'’\\-", zh: "\\u3400-\\u9fff\\uf900-\\ufaff" };
const VOICE = { en: "en-US", es: "es-ES", zh: "zh-CN" } as const;
const DECK = { en: "Từ vựng tiếng Anh", es: "Từ vựng Tây Ban Nha", zh: "Từ vựng tiếng Trung" };
const SKIP = "a, button, input, textarea, select, label, summary, .qz-opt, .qz-pill, .hz-modal, .hz-tap, .wt-pop, .fc, option, [data-no-wordtap]";
const BLOCK = "p, li, td, th, h1, h2, h3, h4, blockquote, figcaption, .qz-q, .qz-explain, .qz-fill, div";

type Tok = { w: string; node: Text; a: number; b: number };

/** Các từ ngoại ngữ liền mạch quanh chỗ chạm (dấu câu / chữ tiếng Việt làm đứt cụm), và vị trí từ được chạm. */
type Hit = { toks: Tok[]; i: number; before: string; after: string };
function tokensAt(x: number, y: number, lang: TapLang): Hit | null {
  type CP = { offsetNode: Node; offset: number };
  const d = document as Document & { caretPositionFromPoint?: (x: number, y: number) => CP | null; caretRangeFromPoint?: (x: number, y: number) => Range | null };
  let node: Node | null = null, off = 0;
  if (d.caretPositionFromPoint) { const p = d.caretPositionFromPoint(x, y); if (p) { node = p.offsetNode; off = p.offset; } }
  else if (d.caretRangeFromPoint) { const r = d.caretRangeFromPoint(x, y); if (r) { node = r.startContainer; off = r.startOffset; } }
  if (!node || node.nodeType !== Node.TEXT_NODE) return null;
  const one = new RegExp(`[${CH[lang]}]`);
  const t = node.textContent ?? "";
  if (!one.test(t[off] ?? "") && !one.test(t[off - 1] ?? "")) return null;
  const block = (node.parentElement?.closest(BLOCK) ?? node.parentElement) as HTMLElement;
  const toks: (Tok | null)[] = [];
  const gaps = new Map<number, string>();
  let hit = -1;
  const walk = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const re = lang === "zh" ? new RegExp(`[${CH.zh}]|[^${CH.zh}]+`, "g") : new RegExp(`[${CH[lang]}]+|[^\\s${CH[lang]}]+`, "g");
  for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
    const s = n.data;
    re.lastIndex = 0;
    for (let m = re.exec(s); m; m = re.exec(s)) {
      const a = m.index, b = a + m[0].length;
      let isWord = one.test(m[0][0]);
      // Từ Latin dính liền chữ khác (vd chữ tiếng Việt có dấu) thì không tính là từ ngoại ngữ.
      if (isWord && lang !== "zh") isWord = !(a > 0 && /\p{L}/u.test(s[a - 1])) && !(b < s.length && /\p{L}/u.test(s[b]));
      if (!isWord) { if (lang !== "zh" || /\S/.test(m[0])) { gaps.set(toks.length, m[0]); toks.push(null); } continue; }
      let aa = a, bb = b;
      while (aa < bb && /['’-]/.test(s[aa])) aa++;
      while (bb > aa && /['’-]/.test(s[bb - 1])) bb--;
      if (aa === bb) { toks.push(null); continue; }
      if (n === node && off >= a && off <= b && (lang !== "zh" || off < b || hit < 0)) hit = toks.length;
      toks.push({ w: s.slice(aa, bb).replace(/’/g, "'"), node: n, a: aa, b: bb });
    }
  }
  if (hit < 0 || !toks[hit]) return null;
  let s0 = hit, e0 = hit;
  while (s0 > 0 && toks[s0 - 1]) s0--;
  while (e0 < toks.length - 1 && toks[e0 + 1]) e0++;
  const seg = toks.slice(s0, e0 + 1) as Tok[];
  const w = seg[hit - s0].w;
  if (lang !== "zh" && w.length < 2 && !["I", "a", "y", "o", "e"].includes(w)) return null;
  return { toks: seg, i: hit - s0, before: gaps.get(s0 - 1) ?? "", after: gaps.get(e0 + 1) ?? "" };
}

/** Chữ dưới con trỏ (để biết đó là chữ Hán hay chữ Latin trước khi tách từ). */
function charAt(x: number, y: number): string {
  type CP = { offsetNode: Node; offset: number };
  const d = document as Document & { caretPositionFromPoint?: (x: number, y: number) => CP | null; caretRangeFromPoint?: (x: number, y: number) => Range | null };
  let node: Node | null = null, off = 0;
  if (d.caretPositionFromPoint) { const p = d.caretPositionFromPoint(x, y); if (p) { node = p.offsetNode; off = p.offset; } }
  else if (d.caretRangeFromPoint) { const r = d.caretRangeFromPoint(x, y); if (r) { node = r.startContainer; off = r.startOffset; } }
  if (!node || node.nodeType !== Node.TEXT_NODE) return "";
  const t = node.textContent ?? "";
  return (t[off] ?? "") + (t[off - 1] ?? "");
}

const VI_ANY = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
/** Có thể là một tiếng Việt viết không dấu (con, ba, anh, cho…). */
const VI_SYL = /^(ngh|ng|nh|ch|tr|th|kh|ph|gh|gi|qu|[bcdghklmnprstvx])?[aeiouy]{1,3}(ng|nh|ch|[cmnpt])?$/;

function rangeOf(toks: Tok[], s: number, e: number) {
  const r = document.createRange();
  r.setStart(toks[s].node, toks[s].a); r.setEnd(toks[e - 1].node, toks[e - 1].b);
  return r;
}

// ---------- Cụm từ có trong bài học ----------
let course: Promise<Record<TapLang, Record<string, string>>> | null = null;
const loadCourse = () => (course ??= fetch("/tu-dien/cum-khoa-hoc.json").then((r) => r.json()).catch(() => ({ en: {}, es: {}, zh: {} })));
const keyOf = (s: string, lang: TapLang) => {
  const t = s.normalize("NFC").toLowerCase().replace(/[¿?¡!.,;:"“”…]/g, " ").replace(/’/g, "'").replace(/\s+/g, " ").trim();
  return lang === "zh" ? t.replace(/\s/g, "") : t;
};
/** Cụm dài nhất (≥ 2 từ, hoặc ≥ 2 chữ Hán) trong bài học chứa từ được chạm. */
async function coursePhrase(words: string[], i: number, lang: TapLang) {
  const d = (await loadCourse())[lang] ?? {};
  const sep = lang === "zh" ? "" : " ";
  for (let len = Math.min(8, words.length); len >= 2; len--)
    for (let s = Math.max(0, i - len + 1); s <= i && s + len <= words.length; s++) {
      const k = keyOf(words.slice(s, s + len).join(sep), lang);
      if (d[k]) return { start: s, end: s + len, text: words.slice(s, s + len).join(sep), meanings: [d[k]] };
    }
  return null;
}

// ---------- Nội dung popup ----------
type Info = { head: string; pron?: string; ahd?: boolean; note?: string; lines: { pos?: string; text: string }[]; save?: [string, string]; more?: string };
type Pop = { lang: TapLang; head: string; info?: Info | null; rects: DOMRect[]; x: number; y: number; below: boolean };

async function wordInfo(lang: TapLang, w: string, toks: string[], i: number): Promise<{ info: Info | null; span?: [number, number] }> {
  const crs = (await loadCourse())[lang] ?? {};
  if (lang === "en") {
    const [vi, ahd] = await Promise.all([viLookup(w), ahdOf(w.toLowerCase())]);
    const lines = vi ? vi.groups.slice(0, 2).map(([pos, ss]) => ({ pos, text: ss.slice(0, 3).join("; ") })) : [];
    const c = crs[keyOf(w, "en")];
    if (c) lines.unshift({ pos: "trong bài", text: c });
    if (!lines.length) return { info: null };
    const pron = ahd?.split(", ")[0];
    return { info: { head: w, pron, ahd: true, note: vi?.base ? `dạng của ${vi.base}` : undefined, lines, more: w.toLowerCase(),
      save: [vi?.base ?? w.toLowerCase(), [pron ? `(${pron})` : "", lines.map((l) => l.text).slice(0, 2).join(" · ")].filter(Boolean).join(" ")] } };
  }
  if (lang === "es") {
    const r = await esLookup(w);
    const lemma = r?.entry ? r.word : r?.forms[0]?.lemma;
    const e = r?.entry ?? r?.forms[0]?.entry;
    const lines: Info["lines"] = [];
    const c = crs[keyOf(w, "es")];
    if (c) lines.push({ pos: "trong bài", text: c });
    if (e?.v) lines.push({ text: e.v.join("; ") });
    else if (e?.m) {
      // Chưa có gợi ý tiếng Việt: dịch qua nghĩa tiếng Anh ngắn (vd me → me → tôi).
      const short = e.m.flatMap(([, , gl]) => gl).flatMap((g) => g.replace(/\(.*?\)/g, "").split(/[;,]/)).map((x) => x.trim().toLowerCase().replace(/^(to|a|an|the)\s+/, "")).filter((x) => x && x.split(" ").length <= 2);
      for (const g of short.slice(0, 6)) {
        const vv = await viLookup(g);
        if (vv?.groups[0]) { lines.push({ text: `≈ ${vv.groups[0][1].slice(0, 3).join("; ")} (qua tiếng Anh “${g}”)` }); break; }
      }
    }
    if (e?.m) lines.push({ pos: e.m[0][0], text: e.m[0][2].slice(0, 2).join("; ") + " (tiếng Anh)" });
    if (!lines.length) return { info: null };
    const note = !r?.entry && r?.forms[0] ? `${r.forms[0].desc} của ${r.forms[0].lemma}` : undefined;
    return { info: { head: w, pron: e?.i, note, lines, save: [lemma ?? w, lines.map((l) => l.text).slice(0, 2).join(" · ")], more: `/tu-dien-tbn?tu=${encodeURIComponent(lemma ?? w)}` } };
  }
  // zh: hỏi máy chủ từ dài nhất chứa chữ được chạm
  const run = toks.join("");
  const res = await fetch(`/api/tra-han?seg=${encodeURIComponent(run)}&i=${i}`).then((x) => x.json()).catch(() => ({ hit: null }));
  const h = res.hit as { s: string; py: string; hv: string; vi: string[]; start: number; end: number } | null;
  if (!h) return { info: null };
  const c = crs[keyOf(h.s, "zh")];
  const lines = [...(c ? [{ pos: "trong bài", text: c }] : []), { text: h.vi.slice(0, 4).join("; ") }];
  return { info: { head: h.s, pron: `${h.py} · Hán Việt: ${h.hv}`, lines, save: [h.s, `${h.py} – ${h.vi.slice(0, 2).join("; ")}`], more: `/viet-chu?chu=${encodeURIComponent(h.s)}` }, span: [h.start, h.end] };
}

function Popover({ pop, onClose, onMore }: { pop: Pop; onClose: () => void; onMore: (w: string) => void }) {
  const [saved, setSaved] = useState("");
  useEffect(() => setSaved(""), [pop.head]);
  const width = Math.min(320, window.innerWidth - 16);
  const left = Math.max(8, Math.min(pop.x - width / 2, window.innerWidth - width - 8));
  const style = pop.below ? { left, width, top: pop.y + 6 } : { left, width, bottom: window.innerHeight - pop.y + 6 };
  const info = pop.info;
  function save() {
    if (!info?.save) return;
    let d = loadDecks().find((x) => x.name === DECK[pop.lang]);
    if (!d) d = createDeck(DECK[pop.lang]);
    addCards(d, [info.save]);
    setSaved(info.save[0]);
  }
  return createPortal(
    <>
      {pop.rects.map((r, i) => <div key={i} className="wt-mark" style={{ left: r.left - 2, top: r.top - 1, width: r.width + 4, height: r.height + 2 }} />)}
      <div className="wt-pop card" style={style} role="dialog" aria-label={`Nghĩa của ${pop.head}`}>
        <div className="wt-head">
          <b lang={pop.lang}>{info?.head ?? pop.head}</b>
          {info?.pron && <span className="muted">({info.ahd ? <Ahd text={info.pron} /> : info.pron})</span>}
          <button type="button" className="wt-say" onClick={() => speak(info?.head ?? pop.head, VOICE[pop.lang])} aria-label="Nghe">🔊</button>
          <button type="button" className="wt-x" onClick={onClose} aria-label="Đóng">✕</button>
        </div>
        {info === undefined ? <p className="small muted">Đang tra…</p>
          : info === null ? <p className="small muted">Chưa có nghĩa tiếng Việt cho từ này.</p>
          : (
            <>
              {info.note && <div className="small muted">{info.note}</div>}
              {info.lines.map((l, i) => <div key={i} className="wt-g">{l.pos && <i className="wt-pos">{l.pos}</i>}<span>{l.text}</span></div>)}
            </>
          )}
        {info && (
          <div className="wt-actions">
            {saved ? <span className="small">✓ Đã lưu “{saved}” vào thẻ nhớ</span>
              : info.save && <button type="button" className="btn small" onClick={save}>+ Lưu vào thẻ nhớ</button>}
            {info.more && <button type="button" className="linkbtn small" onClick={() => onMore(info.more!)}>Xem chi tiết →</button>}
          </div>
        )}
      </div>
    </>,
    document.body,
  );
}

// Trang thi: không gợi nghĩa (tránh lộ đáp án). Ô đáp án trắc nghiệm cũng bỏ qua ở mọi trang.
const NO_PAGES = /^\/(thi-thu|luyen-thi|admin)(\/|$)/;
const HOVER_SKIP = "input, textarea, select, option, .wt-pop, .hz-modal, .qz-opt, .qz-pill, .qz-fill, code, pre, header, nav, [data-no-wordtap], [contenteditable]";
const asLang = (v?: string | null): TapLang | undefined => { const l = (v ?? "").slice(0, 2).toLowerCase(); return l === "en" || l === "es" || l === "zh" ? (l as TapLang) : undefined; };

/**
 * Tra nghĩa tiếng Việt cho MỌI từ / cụm ngoại ngữ trên trang:
 *  - máy tính: rê chuột vào từ là hiện nghĩa (như Duolingo);
 *  - điện thoại: chạm vào từ.
 * Ngôn ngữ: chữ Hán → Trung; vùng có data-wordtap / data-tapcard / lang="…" → theo đó; còn lại thử tiếng Anh rồi Tây Ban Nha.
 * cards = true: bản riêng cho thẻ nhớ — chạm trúng từ thì tra nghĩa và KHÔNG lật thẻ.
 */
export default function WordTap({ cards = false }: { cards?: boolean; lang?: TapLang }) {
  const [pop, setPop] = useState<Pop | null>(null);
  const [more, setMore] = useState<string | null>(null);
  useEffect(() => {
    let seq = 0;
    let cur = ""; // từ đang hiện (để rê chuột trong cùng một từ không tra lại)

    /** Tra và hiện nghĩa của từ ở (x, y). Trả về false nếu chỗ đó không có từ ngoại ngữ tra được. */
    function lookAt(el: HTMLElement, x: number, y: number, how: "hover" | "click" | "card"): boolean {
      const c = charAt(x, y);
      if (!c.trim()) return false;
      const card = el.closest<HTMLElement>("[data-tapcard]");
      let hint: TapLang | undefined = card ? asLang(card.dataset.tapcard) : undefined;
      let strong = !!hint; // ngôn ngữ chắc chắn (thẻ nhớ / lang="…") thì không cần lọc chữ Việt không dấu
      if (!hint) { const l = asLang(el.closest<HTMLElement>("[lang]:not(html)")?.getAttribute("lang")); if (l) { hint = l; strong = true; } }
      if (!hint) hint = asLang(el.closest<HTMLElement>("[data-wordtap]")?.dataset.wordtap);
      if (/[\u3400-\u9fff\uf900-\ufaff]/.test(c)) hint = "zh";
      else if (hint === "zh") hint = undefined;
      const tokLang: TapLang = hint ?? "en";
      const hit = tokensAt(x, y, tokLang);
      if (!hit) return false;
      const words = hit.toks.map((t) => t.w);
      const lower = words.map((w) => w.toLowerCase());
      // Một tiếng lẻ nằm giữa chữ tiếng Việt và trông như tiếng Việt không dấu ("con mèo", "ba mẹ") thì bỏ qua,
      // trừ khi nó được in đậm / nghiêng riêng (cách bài học hay đánh dấu từ ngoại ngữ).
      const t0 = hit.toks[0], dd = t0.node.data;
      const nb = (dd.slice(0, t0.a).trimEnd().split(/\s+/).pop() ?? "") + " " + (dd.slice(t0.b).trimStart().split(/\s+/)[0] ?? "");
      if (tokLang !== "zh" && !strong && words.length === 1 && VI_SYL.test(lower[0]) && (VI_ANY.test(hit.before) || VI_ANY.test(hit.after) || VI_ANY.test(nb))) {
        const pe = hit.toks[0].node.parentElement;
        if (!(pe && /^(B|STRONG|EM|I|MARK|U)$/.test(pe.tagName) && pe.textContent?.trim() === words[0])) return false;
      }
      const key = `${words.join(" ")}@${hit.i}@${Math.round(hit.toks[hit.i].node.parentElement?.getBoundingClientRect().top ?? 0)}`;
      if (how === "hover" && key === cur) return true;
      cur = key;
      const my = ++seq;
      const show = (lang: TapLang, s: number, en: number, info?: Info | null) => {
        if (my !== seq) return;
        const r = rangeOf(hit.toks, s, en);
        const box = r.getBoundingClientRect();
        const below = box.bottom < window.innerHeight * 0.55;
        const head = words.slice(s, en).join(lang === "zh" ? "" : " ");
        setPop({ lang, head, info, rects: [...r.getClientRects()], x: box.left + box.width / 2, y: below ? box.bottom : box.top, below });
      };
      if (how !== "hover") show(tokLang, hit.i, hit.i + 1); // chạm: hiện ngay khung "đang tra"
      const order: TapLang[] = hint ? [hint] : ["en", "es"];
      (async () => {
        for (const lang of order) {
          const cp = await coursePhrase(lower, hit.i, lang);
          if (cp) return show(lang, cp.start, cp.end, { head: words.slice(cp.start, cp.end).join(lang === "zh" ? "" : " "), lines: cp.meanings.map((text) => ({ text })), save: [cp.text, cp.meanings[0]] });
          if (lang === "en") {
            const p = await phraseAt(lower, hit.i);
            if (p) return show(lang, p.start, p.end, { head: words.slice(p.start, p.end).join(" "), lines: p.meanings.slice(0, 2).map((text) => ({ text })), save: [p.text, p.meanings.slice(0, 2).join("; ")] });
          }
          const { info, span } = await wordInfo(lang, words[hit.i], words, hit.i);
          if (info) return show(lang, span ? span[0] : hit.i, span ? span[1] : hit.i + 1, info);
        }
        // Không tra được: chỉ báo "chưa có nghĩa" khi chắc chắn là từ ngoại ngữ, còn lại đóng cho gọn.
        if (my !== seq) return;
        if (strong && how !== "hover") show(tokLang, hit.i, hit.i + 1, null);
        else { cur = ""; setPop(null); }
      })();
      return true;
    }

    const close = () => { seq++; cur = ""; setPop(null); };
    const blocked = () => NO_PAGES.test(location.pathname);

    const onClick = (e: MouseEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest(".wt-pop")) return;
      if (blocked()) return;
      if (cards) {
        if (!el.closest("[data-tapcard]")) return;
        if (lookAt(el, e.clientX, e.clientY, "card")) { e.stopPropagation(); e.preventDefault(); } // chạm trúng từ: không lật thẻ
        return;
      }
      if (el.closest("[data-tapcard]")) return; // thẻ nhớ có bản riêng
      if (el.closest(SKIP) || window.getSelection()?.toString()) { close(); return; }
      if (!lookAt(el, e.clientX, e.clientY, "click")) close();
    };

    // Rê chuột (chỉ máy có chuột): dừng ~0,25 giây trên một từ thì hiện nghĩa.
    const fine = !cards && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onMove = (e: MouseEvent) => {
      if (e.buttons) return; // đang kéo / bôi đen
      clearTimeout(timer);
      const el = e.target as HTMLElement, x = e.clientX, y = e.clientY;
      timer = setTimeout(() => {
        if (!el.isConnected || el.closest(".wt-pop")) return;
        if (blocked() || el.closest(HOVER_SKIP) || window.getSelection()?.toString()) { if (cur) close(); return; }
        if (!lookAt(el, x, y, "hover") && cur) close();
      }, 250);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("click", onClick, cards); // thẻ nhớ: bắt sớm (capture) để chặn lật thẻ
    if (fine) document.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("scroll", close, { passive: true });
    window.addEventListener("resize", close);
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("click", onClick, cards);
      document.removeEventListener("mousemove", onMove);
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [cards]);
  return (
    <>
      {pop && <Popover pop={pop} onClose={() => { setPop(null); }} onMore={(m) => { setPop(null); if (m.startsWith("/")) window.open(m, "_blank"); else setMore(m); }} />}
      {more && <EnModal word={more} onClose={() => setMore(null)} />}
    </>
  );
}
