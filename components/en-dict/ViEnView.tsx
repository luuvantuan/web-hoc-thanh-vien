"use client";
import { useEffect, useState } from "react";
import { viEnLookup, type ViEnEntry } from "@/lib/vi-en";
import { speak } from "@/lib/speak";

/** Kết quả tra Việt → Anh. Bấm vào từ tiếng Anh để xem phát âm, nghĩa Anh – Anh. */
export default function ViEnView({ q, onEnglish, onVi }: { q: string; onEnglish: (w: string) => void; onVi: (w: string) => void }) {
  const [r, setR] = useState<{ word?: string; entry?: ViEnEntry; similar: string[] } | null>(null);
  useEffect(() => { setR(null); viEnLookup(q).then(setR); }, [q]);
  if (!r) return <p className="muted">Đang tra…</p>;
  // Tách nghĩa tiếng Anh thành từng cụm bấm được: "to study; to learn" → [to study] [to learn]
  const chips = (s: string) => s.split(/\s*[;,]\s*/).filter(Boolean).map((x, i) => {
    const w = x.replace(/^(to|a|an|the)\s+/i, "").replace(/\(.*?\)/g, "").trim();
    return (
      <span key={i}>{i > 0 && "; "}
        {/^[a-z][a-z' -]*$/i.test(w) && w.split(" ").length <= 3
          ? <button type="button" className="vien-en" lang="en" onClick={() => onEnglish(w.toLowerCase())} title="Xem phát âm, nghĩa Anh – Anh">{x}</button>
          : <span lang="en">{x}</span>}
      </span>
    );
  });
  return (
    <div className="card vien">
      {r.entry ? (
        <>
          <h2 className="vien-word">{r.word}</h2>
          {r.entry.m.map(([pos, ss], i) => (
            <div key={i} className="vien-g">
              {pos && <i className="wt-pos">{pos}</i>}
              <ol>{ss.map((s, j) => <li key={j}>{chips(s)}</li>)}</ol>
            </div>
          ))}
          {r.entry.e && (
            <ul className="vien-ex">
              {r.entry.e.map(([vi, en], i) => (
                <li key={i}><span>{vi}</span> → <i lang="en">{en}</i>
                  <button type="button" className="ex-say" aria-label="Nghe câu tiếng Anh" onClick={() => speak(en, "en-US")}>🔊</button></li>
              ))}
            </ul>
          )}
          <p className="small muted">Bấm vào từ tiếng Anh màu xanh để nghe phát âm và xem nghĩa chi tiết.</p>
          <p className="small dict-links">Tra thêm ở từ điển chính thống:{" "}
            <a href={`https://dictionary.cambridge.org/vi/dictionary/english-vietnamese/`} target="_blank" rel="noopener noreferrer">Cambridge Anh – Việt ↗</a> ·{" "}
            <a href={`https://translate.google.com/?sl=vi&tl=en&text=${encodeURIComponent(r.word ?? q)}`} target="_blank" rel="noopener noreferrer">Google Dịch ↗</a></p>
        </>
      ) : (
        <p className="muted">Chưa tìm thấy “{q}” trong từ điển Việt – Anh{r.similar.length ? " — có thể bạn muốn tra:" : "."}</p>
      )}
      {r.similar.length > 0 && (
        <div className="hz-samples">
          {r.entry && <span className="muted small">Từ gần giống:</span>}
          {r.similar.map((s) => <button key={s} type="button" className="hz-chip" onClick={() => onVi(s)}>{s}</button>)}
        </div>
      )}
    </div>
  );
}
