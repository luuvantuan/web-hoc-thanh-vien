"use client";
import { artFor } from "@/lib/card-art";
import { earn } from "@/lib/garden";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Card } from "@/lib/practice";
import { HanziChips } from "@/components/hanzi/HanziTap";
import EnChips from "@/components/en-dict/EnChips";
import WordTap, { type TapLang } from "@/components/en-dict/WordTap";
import { speak } from "@/lib/speak";
import { usePxText } from "./px-text";

/** Ngôn ngữ đọc được của mặt thẻ: chữ Hán -> tiếng Trung; chữ Latin không dấu tiếng Việt -> tiếng Anh. */
function cardLang(html: string): { text: string; lang: "zh-CN" | "en-US" } | null {
  const text = html.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, " ").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim();
  const han = text.match(/[\p{Script=Han}]+/gu);
  if (han) return { text: han.join(""), lang: "zh-CN" };
  if (/^[A-Za-z][A-Za-z' ,.?!-]{0,80}$/.test(text)) return { text, lang: "en-US" };
  return null;
}
import { loadCards, newCard, preview, saveCards, schedule, type Rating, type SrsCard } from "@/lib/srs";

const RATINGS: { r: Rating; label: string; cls: string }[] = [
  { r: 1, label: "Quên", cls: "r1" }, { r: 2, label: "Khó", cls: "r2" }, { r: 3, label: "Nhớ", cls: "r3" }, { r: 4, label: "Dễ", cls: "r4" },
];

/** Một phiên ôn: lật thẻ, tự đánh giá, thẻ "Quên"/"Khó" (lúc đang học) quay lại cuối hàng. */
/** Ngôn ngữ để chạm-tra trên mặt trước thẻ: Trung nếu có chữ Hán; Tây Ban Nha theo tên bộ/bài; còn lại tiếng Anh nếu chỉ có chữ Latin không dấu Việt. */
function tapLangOf(c: SrsCard): TapLang | undefined {
  const text = c.front.replace(/<[^>]*>/g, " ");
  if (/\p{Script=Han}/u.test(text)) return "zh";
  if (/tây ban nha|español/i.test(c.deck) || /\/tbn-/.test(c.href ?? "")) return "es";
  if (/[a-z]/i.test(text) && !/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(text) && (/tiếng anh|english/i.test(c.deck) || /\/(tieng-anh|pt-lop-\d+-tieng-anh)/.test(c.href ?? ""))) return "en";
  return undefined;
}

export function Review({ queue: initial, onDone }: { queue: SrsCard[]; onDone?: () => void }) {
  const tx = usePxText();
  const [queue, setQueue] = useState(initial);
  const [flip, setFlip] = useState(false);
  const [count, setCount] = useState(0);
  const [history, setHistory] = useState<{ prev: SrsCard | undefined; queue: SrsCard[] }[]>([]);
  const card = queue[0];

  function rate(r: Rating) {
    const all = loadCards();
    const snap = { prev: all[card.id] ? { ...all[card.id] } : undefined, queue }; // chụp trước khi thẻ bị đổi
    setHistory((h) => [...h.slice(-19), snap]);
    const next = schedule(all[card.id] ?? card, r);
    all[card.id] = next;
    saveCards(all);
    earn(1, 0, { kind: "card" }); // vườn học tập: mỗi thẻ ôn = 1 giọt nước
    // Thẻ hẹn lại trong vòng 1 giờ (Quên / Khó khi đang học) quay lại cuối hàng của phiên này.
    setQueue(next.due - Date.now() < 3_600_000 ? [...queue.slice(1), next] : queue.slice(1));
    setFlip(false);
    setCount((c) => c + 1);
  }

  /** Hoàn tác lần chấm vừa rồi (như Ctrl+Z trong Anki). */
  function undo() {
    const last = history[history.length - 1];
    if (!last) return;
    const all = loadCards();
    const id = last.queue[0].id;
    if (last.prev) all[id] = last.prev; else delete all[id];
    saveCards(all);
    setQueue(last.queue);
    setHistory((h) => h.slice(0, -1));
    setCount((c) => Math.max(0, c - 1));
    setFlip(true);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT" || (e.target as HTMLElement).tagName === "TEXTAREA") return;
      if (e.key === " " && card) { e.preventDefault(); setFlip((f) => !f); }
      if (flip && ["1", "2", "3", "4"].includes(e.key)) rate(Number(e.key) as Rating);
      if (e.key === "z" && (e.ctrlKey || e.metaKey || !e.altKey)) { e.preventDefault(); undo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!card)
    return (
      <div className="fc-done card">
        {tx.done(count)}
        {history.length > 0 && <button type="button" className="btn ghost small" onClick={undo}>{tx.undoLast}</button>}
        {onDone && <button type="button" className="btn ghost small" onClick={onDone}>{tx.close}</button>}
      </div>
    );

  return (
    <div className="fc-review">
      <div className="fc-top muted small">
        <span>{tx.left(queue.length)} · {card.deck}</span>
        <span className="fc-tools">
          {cardLang(card.front) && (
            <button type="button" className="btn ghost small" onClick={() => { const l = cardLang(card.front)!; speak(l.text, l.lang); }} aria-label={tx.read}>🔊</button>
          )}
          <button type="button" className="btn ghost small" disabled={!history.length} onClick={undo} title={tx.undoTitle}>{tx.undo}</button>
        </span>
      </div>
      <button type="button" className={`fc-card${flip ? " flip" : ""}`} onClick={() => setFlip(!flip)}>
        {flip && <CardArt front={card.front} back={card.back} big />}
        <span className="fc-face" data-tapcard={flip ? undefined : tapLangOf(card)} dangerouslySetInnerHTML={{ __html: flip ? card.back : card.front }} />
        <span className="fc-hint">{flip ? tx.back : tx.flip}</span>
      </button>
      {!flip && tapLangOf(card) && <p className="small muted fc-taphint">{tx.tapHint}</p>}
      <WordTap cards />
      <HanziChips html={flip ? card.back : card.front} />
      {flip && <EnChips html={card.front} />}
      {flip && (
        <div className="fc-rate">
          {RATINGS.map(({ r, cls }, k) => (
            <button key={r} type="button" className={`fc-btn ${cls}`} onClick={() => rate(r)}>
              {tx.ratings[k]}<small>{preview(card, r)}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Bộ thẻ nhớ cuối bài học. */
export default function Flashcards({ cards, deck, href }: { cards: Card[]; deck: string; href: string }) {
  const tx = usePxText();
  const [mode, setMode] = useState<"list" | "review">("list");
  const [queue, setQueue] = useState<SrsCard[]>([]);
  const [added, setAdded] = useState(0);

  useEffect(() => {
    const all = loadCards();
    setAdded(cards.filter((c) => all[c.id]).length);
  }, [cards, mode]);

  function start() {
    const all = loadCards();
    for (const c of cards) if (!all[c.id]) all[c.id] = newCard({ ...c, deck, href });
    saveCards(all);
    const now = Date.now();
    const due = cards.map((c) => all[c.id]).filter((c) => c.due <= now);
    setQueue(due.length ? due : cards.map((c) => all[c.id]));
    setMode("review");
  }

  return (
    <section className="fc" id="the-nho">
      <h2>{tx.fcTitle}</h2>
      <p className="muted">
        {tx.fcIntro(cards.length)} {added > 0 && <>{tx.fcAdded(added)} <Link href="/on-tap">{tx.fcToday}</Link>.</>}
      </p>
      {mode === "list" ? (
        <>
          <div className="fc-grid">
            {cards.map((c) => <MiniCard key={c.id} c={c} />)}
          </div>
          <button type="button" className="btn" onClick={start}>{tx.fcStart}</button>
        </>
      ) : (
        <Review queue={queue} onDone={() => setMode("list")} />
      )}
    </section>
  );
}

function MiniCard({ c }: { c: Card }) {
  const [f, setF] = useState(false);
  return (
    <button type="button" className={`fc-mini${f ? " flip" : ""}`} onClick={() => setF(!f)}>
      <CardArt front={c.front} back={c.back} />
      <span dangerouslySetInnerHTML={{ __html: f ? c.back : c.front }} />
    </button>
  );
}

/** Hình minh hoạ tự chọn cho thẻ (emoji) — giúp nhớ nhanh hơn. */
export function CardArt({ front, back, big }: { front: string; back: string; big?: boolean }) {
  const [art, setArt] = useState<string | undefined>();
  useEffect(() => {
    let live = true;
    setArt(undefined);
    artFor(front, back).then((a) => live && setArt(a));
    return () => { live = false; };
  }, [front, back]);
  if (!art) return null;
  const cls = big ? "fc-art-auto big" : "fc-art-auto";
  // eslint-disable-next-line @next/next/no-img-element
  return art.startsWith("/") ? <img className={`${cls} pic`} src={art} alt="" aria-hidden="true" /> : <span className={cls} aria-hidden="true">{art}</span>;
}
