"use client";
import { useEffect, useState } from "react";
import { esFromEnglish, esLookup, normEs, type EsEntry, type EsResult } from "@/lib/es-dict";
import { hasViMarks, viEnLookup } from "@/lib/vi-en";
import { speak } from "@/lib/speak";
import { addCards, createDeck, loadDecks } from "@/lib/my-decks";

const SAMPLES = ["hola", "hablar", "fui", "gatos", "con mèo", "cảm ơn", "đẹp", "trường học"];
const DECK = "Từ vựng Tây Ban Nha";

function Entry({ word, e, onAdd }: { word: string; e: EsEntry; onAdd: () => void }) {
  return (
    <div className="es-entry">
      <div className="es-head">
        <h2 lang="es">{word}</h2>
        {e.i && <span className="muted">{e.i}</span>}
        <button type="button" className="ex-say" aria-label="Nghe đọc" onClick={() => speak(word, "es-ES")}>🔊</button>
        <button type="button" className="btn small" onClick={onAdd}>+ Thêm vào bộ thẻ</button>
      </div>
      {e.v && <div className="en-vi"><b>🇻🇳 Nghĩa tiếng Việt (gợi ý)</b><div>{e.v.join("; ")}</div></div>}
      {e.m!.map(([pos, g, ss], i) => (
        <div key={i} className="vien-g">
          <i className="wt-pos">{pos}{g && ` · giống ${g} (${g === "đực" ? "el" : "la"})`}</i>
          <ol lang="en">{ss.map((s, j) => <li key={j}>{s}</li>)}</ol>
        </div>
      ))}
      <p className="small dict-links">Tra thêm ở từ điển chính thống:{" "}
        <a href={`https://dle.rae.es/${encodeURIComponent(word)}`} target="_blank" rel="noopener noreferrer">RAE ↗</a> ·{" "}
        <a href={`https://www.wordreference.com/es/en/translation.asp?spen=${encodeURIComponent(word)}`} target="_blank" rel="noopener noreferrer">WordReference ↗</a> ·{" "}
        <a href={`https://www.spanishdict.com/translate/${encodeURIComponent(word)}`} target="_blank" rel="noopener noreferrer">SpanishDict ↗</a></p>
      {e.x && (
        <ul className="vien-ex">
          {e.x.map(([es, en], i) => (
            <li key={i}><i lang="es">{es}</i> <button type="button" className="ex-say" aria-label="Nghe câu" onClick={() => speak(es, "es-ES")}>🔊</button><br /><span className="small muted" lang="en">{en}</span></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function EsSearch() {
  const [q, setQ] = useState("");
  const [r, setR] = useState<EsResult | null | undefined>(undefined);
  const [note, setNote] = useState("");
  const [via, setVia] = useState<{ from: string; en: string[]; es: string[] } | null>(null);

  // Tiếng Việt (hoặc tiếng Anh) → các từ Tây Ban Nha, qua nghĩa tiếng Anh.
  async function fromVi(q: string) {
    const r = await viEnLookup(q);
    const ens: string[] = [];
    for (const [, ss] of r.entry?.m ?? []) for (const s of ss) for (const x of s.split(/[;,]/)) {
      const t = x.replace(/\(.*?\)/g, "").trim().toLowerCase().replace(/^(to|a|an|the)\s+/, "");
      if (t && !ens.includes(t) && ens.length < 6) ens.push(t);
    }
    return { word: r.word, ens };
  }
  async function esList(ens: string[]) {
    const out: string[] = [];
    for (const e of ens) for (const w of (await esFromEnglish(e)).slice(0, 3)) if (!out.includes(w)) out.push(w);
    return out.slice(0, 8);
  }

  async function go(raw: string) {
    const s = raw.normalize("NFC");
    const w = normEs(s);
    if (!w) return;
    setNote(""); setR(undefined); setVia(null);
    const u = new URL(location.href); u.searchParams.set("tu", w); history.replaceState(null, "", u);
    if (hasViMarks(s)) {
      const { word, ens } = await fromVi(w);
      const es = await esList(ens);
      setVia({ from: word ?? w, en: ens, es });
      setR(es[0] ? await esLookup(es[0]) : { word: w, forms: [], similar: [] });
      return;
    }
    const r = await esLookup(w);
    if (r && !r.entry && !r.forms.length) {
      // Không có trong từ điển TBN: thử coi là tiếng Anh, rồi tiếng Việt gõ không dấu.
      let es = await esList([w]);
      let from = w, ens = [w];
      if (!es.length) { const v = await fromVi(w); if (v.word) { from = v.word; ens = v.ens; es = await esList(v.ens); } }
      if (es.length) { setVia({ from, en: ens, es }); setR(await esLookup(es[0])); return; }
    }
    setR(r);
  }
  useEffect(() => { const p = new URLSearchParams(location.search).get("tu"); if (p) { setQ(p); go(p); } }, []);

  function add(word: string, e: EsEntry) {
    let d = loadDecks().find((x) => x.name === DECK);
    if (!d) d = createDeck(DECK);
    const back = [e.v?.join("; "), e.m?.[0] && `${e.m[0][0]}${e.m[0][1] ? ` (${e.m[0][1] === "đực" ? "el" : "la"})` : ""}: ${e.m[0][2].slice(0, 2).join("; ")}`].filter(Boolean).join("\n");
    addCards(d, [[word, back]]);
    setNote(`Đã thêm “${word}” vào bộ “${DECK}”. Thẻ sẽ hiện trong Ôn tập hôm nay.`);
  }

  return (
    <>
      <form className="card md-inline hz-search" onSubmit={(e) => { e.preventDefault(); go(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Gõ tiếng Tây Ban Nha, tiếng Việt hoặc tiếng Anh" aria-label="Từ cần tra" maxLength={40} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        <button className="btn" type="submit" disabled={!q.trim()}>Tra từ</button>
      </form>
      <div className="hz-samples">
        <span className="muted small">Thử:</span>
        {SAMPLES.map((s) => <button key={s} type="button" className="hz-chip" lang="es" onClick={() => { setQ(s); go(s); }}>{s}</button>)}
      </div>
      {r === null && <p className="muted">Gõ một từ để tra.</p>}
      {via && (
        <div className="card es-via">
          {via.es.length ? (
            <>
              <div><b>{via.from}</b> <span className="muted small">→ tiếng Anh: <i lang="en">{via.en.slice(0, 4).join(", ")}</i></span></div>
              <div className="hz-samples"><span className="muted small">Tiếng Tây Ban Nha:</span>
                {via.es.map((x) => <button key={x} type="button" className={`hz-chip${r?.word === x ? " on" : ""}`} lang="es" onClick={async () => setR(await esLookup(x))}>{x}</button>)}</div>
            </>
          ) : <p className="muted">Chưa tìm được từ Tây Ban Nha cho “{via.from}”.</p>}
        </div>
      )}
      {r && (
        <div className="card">
          {!r.entry && r.forms.map((f, i) => (
            <p key={i} className="es-form">
              <b lang="es">{r.word}</b> là dạng <b>{f.desc}</b> của{" "}
              <button type="button" className="vien-en" lang="es" onClick={() => { setQ(f.lemma); go(f.lemma); }}>{f.lemma}</button>
            </p>
          ))}
          {r.entry && <Entry word={r.word} e={r.entry} onAdd={() => add(r.word, r.entry!)} />}
          {r.entry && r.forms.length > 0 && (
            <p className="small muted">Cũng là dạng {r.forms.map((f, i) => <span key={i}>{i > 0 && ", "}<b>{f.desc}</b> của{" "}
              <button type="button" className="vien-en" lang="es" onClick={() => { setQ(f.lemma); go(f.lemma); }}>{f.lemma}</button></span>)}</p>
          )}
          {!r.entry && r.forms[0]?.entry && <Entry word={r.forms[0].lemma} e={r.forms[0].entry} onAdd={() => add(r.forms[0].lemma, r.forms[0].entry!)} />}
          {!r.entry && !r.forms.length && (
            <p className="muted">Chưa có “{r.word}” trong từ điển (mới có các từ thông dụng). <a href={`https://en.wiktionary.org/wiki/${encodeURIComponent(r.word)}#Spanish`} target="_blank" rel="noopener noreferrer">Tra trên Wiktionary ↗</a></p>
          )}
          {note && <p className="small">✓ {note}</p>}
          {r.similar.length > 0 && (
            <div className="hz-samples"><span className="muted small">Từ gần giống:</span>
              {r.similar.map((s) => <button key={s} type="button" className="hz-chip" lang="es" onClick={() => { setQ(s); go(s); }}>{s}</button>)}</div>
          )}
        </div>
      )}
    </>
  );
}
