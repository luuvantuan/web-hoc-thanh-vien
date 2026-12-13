"use client";
// Tra chữ Hán bằng: chữ Hán, pinyin (xuexi / xué xí / xue2 xi2), âm Hán Việt (học tập) hoặc nghĩa tiếng Việt (cảm ơn).
import { useEffect, useRef, useState } from "react";
import StrokeBox, { hanChars } from "@/components/hanzi/StrokeBox";
import { addCards, createDeck, loadDecks } from "@/lib/my-decks";
import { speak } from "@/lib/speak";

type Hit = { s: string; t?: string; py: string; hv: string; vi: string[]; hsk: number; by: string };
const SAMPLES = ["学习", "xièxie", "hoà bình", "cảm ơn", "nǐ hǎo", "mẹ", "永"];
const DECK = "Từ vựng tiếng Trung";

export default function Lookup() {
  const [q, setQ] = useState("");
  const [text, setText] = useState("学习");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const strokeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const p = new URLSearchParams(location.search).get("chu");
    if (p) { setQ(p); go(p, false); }
  }, []);

  async function go(s: string, push = true) {
    s = s.trim();
    if (!s) return;
    setNote("");
    if (push) {
      const u = new URL(location.href);
      u.searchParams.set("chu", s);
      history.replaceState(null, "", u);
    }
    const han = hanChars(s);
    if (han.length) setText(han.slice(0, 12).join(""));
    setBusy(true);
    try {
      const r = await fetch(`/api/tra-han?q=${encodeURIComponent(s)}`);
      const j = await r.json();
      setHits(j.hits ?? []);
      if (!han.length && j.hits?.[0]) setText(j.hits[0].s);
    } catch { setHits([]); }
    setBusy(false);
  }

  function show(h: Hit) {
    setText(h.s);
    strokeRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function add(h: Hit) {
    const d = loadDecks().find((x) => x.name === DECK) ?? createDeck(DECK);
    addCards(d, [[h.s + (h.t ? ` (${h.t})` : ""), `${h.py}${h.hv ? ` · Hán Việt: ${h.hv}` : ""}\n${h.vi.slice(0, 3).join("; ")}`]]);
    setNote(`Đã thêm ${h.s} vào bộ “${DECK}”. Thẻ sẽ hiện trong Ôn tập hôm nay.`);
  }

  return (
    <>
      <form className="card md-inline hz-search" onSubmit={(e) => { e.preventDefault(); go(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chữ Hán, pinyin, Hán Việt hoặc nghĩa tiếng Việt"
          aria-label="Từ cần tra" maxLength={40} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        <button className="btn" type="submit" disabled={!q.trim() || busy}>{busy ? "Đang tra…" : "Tra"}</button>
      </form>
      <div className="hz-samples">
        <span className="muted small">Thử:</span>
        {SAMPLES.map((s) => <button key={s} type="button" className="hz-chip" onClick={() => { setQ(s); go(s); }}>{s}</button>)}
      </div>

      {hits && (
        <div className="hz-results">
          {hits.length === 0 && <p className="muted">Không tìm thấy “{q}”. Thử gõ cách khác: pinyin không dấu (xuexi), âm Hán Việt (học tập) hoặc một nghĩa ngắn (học).</p>}
          {hits.slice(0, 12).map((h, i) => (
            <div key={h.s + h.py + i} className={`card hz-hit${h.s === text ? " on" : ""}`}>
              <button type="button" className="hz-hit-han" lang="zh" onClick={() => show(h)} title="Xem cách viết">
                {h.s}{h.t && <small> {h.t}</small>}
              </button>
              <div className="hz-hit-body">
                <div>
                  <b className="hz-py">{h.py}</b>
                  {h.hv && <span className="hz-hv"> · Hán Việt: <b>{h.hv}</b></span>}
                  {h.hsk > 0 && <span className="badge">HSK {h.hsk}</span>}
                </div>
                <div className="small">{h.vi.slice(0, 4).join(" · ")}</div>
                <div className="md-inline hz-hit-act">
                  <button type="button" className="btn ghost small" onClick={() => show(h)}>✍ Cách viết</button>
                  <button type="button" className="btn ghost small" onClick={() => speak(h.s, "zh-CN")} aria-label={`Nghe ${h.s}`}>🔊 Nghe</button>
                  <button type="button" className="btn ghost small" onClick={() => add(h)}>+ Bộ thẻ</button>
                </div>
              </div>
            </div>
          ))}
          {note && <p className="small">✓ {note}</p>}
        </div>
      )}

      <div className="card" ref={strokeRef}><StrokeBox key={text} text={text} size={180} /></div>
    </>
  );
}
