"use client";
import { viLookup } from "@/lib/en-vi";
import { useEffect, useState } from "react";
import EnEntry from "@/components/en-dict/EnEntry";
import ViEnView from "@/components/en-dict/ViEnView";
import { hasViMarks, normVi, viEnLookup } from "@/lib/vi-en";
import { norm, type Entry } from "@/lib/en-dict";
import { addCards, createDeck, loadDecks, type MyDeck } from "@/lib/my-decks";

const SAMPLES = ["hello", "beautiful", "comfortable", "thought", "con mèo", "học", "cảm ơn"];
const DEFAULT_DECK = "Từ vựng tiếng Anh";

export default function Search() {
  const [q, setQ] = useState("");
  const [word, setWord] = useState("");
  const [decks, setDecks] = useState<MyDeck[]>([]);
  const [deckId, setDeckId] = useState("");
  const [note, setNote] = useState("");
  const [vq, setVq] = useState(""); // đang tra tiếng Việt
  const [viHint, setViHint] = useState<string[]>([]); // gõ không dấu: gợi ý từ tiếng Việt

  useEffect(() => {
    const p = new URLSearchParams(location.search).get("tu");
    if (p) { setQ(p); go(p); }
    const d = loadDecks();
    setDecks(d);
    setDeckId(localStorage.getItem("tu-dien-anh:deck") ?? d.find((x) => x.name === DEFAULT_DECK)?.id ?? "");
  }, []);

  function go(raw: string) {
    // Bộ gõ "Unicode tổ hợp" (dấu tách rời chữ) → gộp lại thành chữ có dấu chuẩn.
    const s = raw.normalize("NFC");
    const u = new URL(location.href);
    setNote(""); setViHint([]);
    // Có dấu tiếng Việt (hoặc chữ ngoài a–z) → tra Việt – Anh.
    if (hasViMarks(s) || (/[^a-z0-9 '-]/.test(s) && !norm(s))) {
      const v = normVi(s);
      if (!v) return;
      setVq(v); setWord("");
      u.searchParams.set("tu", v); history.replaceState(null, "", u);
      return;
    }
    const w = norm(s);
    if (!w) return;
    setWord(w); setVq("");
    u.searchParams.set("tu", w);
    history.replaceState(null, "", u);
    // Gõ không dấu (vd "meo"): gợi ý thêm từ tiếng Việt trùng chữ.
    // Gõ không dấu (vd "meo", "xe dap"): không phải từ tiếng Anh thì tra luôn tiếng Việt; là từ tiếng Anh thì gợi ý thêm.
    Promise.all([viLookup(w), viEnLookup(w)]).then(([en, r]) => {
      const cands = [...(r.word ? [r.word] : []), ...r.similar].filter((x) => hasViMarks(x) || x.includes(" "));
      if (!en && cands.length) { setWord(""); setVq(cands[0]); setViHint(cands.slice(1, 9)); }
      else setViHint(cands.slice(0, 8));
    });
  }

  async function add(e: Entry) {
    let d = decks.find((x) => x.id === deckId);
    if (!d) { d = createDeck(DEFAULT_DECK); setDecks(loadDecks()); setDeckId(d.id); }
    localStorage.setItem("tu-dien-anh:deck", d.id);
    const lines = [e.ahd ? `(${e.ahd.split(", ")[0].replace(/~′/g, "′")})` : ""];
    const vi = await viLookup(e.word);
    if (vi) lines.push(vi.groups.slice(0, 2).map(([pos, ss]) => (pos ? `${pos}: ` : "") + ss.slice(0, 2).join("; ")).join(" · "));
    for (const m of e.meanings.slice(0, 2)) lines.push(`${m.pos}: ${m.senses[0]?.definition ?? ""}`);
    const ex = e.meanings[0]?.senses.find((s) => s.example)?.example;
    if (ex) lines.push(`e.g. ${ex}`);
    addCards(d, [[e.word, lines.filter(Boolean).join("\n")]]);
    setNote(`Đã thêm “${e.word}” vào bộ “${d.name}”. Thẻ sẽ hiện trong Ôn tập hôm nay.`);
  }

  return (
    <>
      <form className="card md-inline hz-search" onSubmit={(e) => { e.preventDefault(); go(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Gõ tiếng Anh hoặc tiếng Việt: comfortable, con mèo…" aria-label="Từ cần tra (Anh hoặc Việt)" maxLength={60} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        <button className="btn" type="submit" disabled={!q.trim()}>Tra từ</button>
      </form>
      <div className="hz-samples">
        <span className="muted small">Thử:</span>
        {SAMPLES.map((s) => <button key={s} type="button" className="hz-chip en-chip" lang="en" onClick={() => { setQ(s); go(s); }}>{s}</button>)}
      </div>
      {vq && <ViEnView q={vq} onEnglish={(w) => { setQ(w); go(w); }} onVi={(w) => { setQ(w); go(w); }} />}
      {viHint.length > 0 && (
        <div className="hz-samples">
          <span className="muted small">Tra tiếng Việt?</span>
          {viHint.map((s) => <button key={s} type="button" className="hz-chip" onClick={() => { setQ(s); go(s); }}>{s}</button>)}
        </div>
      )}
      {word && (
        <div className="card">
          <EnEntry word={word} onAdd={add} />
          <div className="md-inline small en-deck">
            <label htmlFor="en-deck" className="muted">Thêm vào bộ:</label>
            <select id="en-deck" value={deckId} onChange={(e) => { setDeckId(e.target.value); localStorage.setItem("tu-dien-anh:deck", e.target.value); }}>
              {!decks.some((d) => d.name === DEFAULT_DECK) && <option value="">{DEFAULT_DECK} (tạo mới)</option>}
              {decks.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          {note && <p className="small">✓ {note}</p>}
        </div>
      )}
    </>
  );
}
