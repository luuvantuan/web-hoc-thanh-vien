"use client";
// Hiển thị một mục từ Anh – Anh: phát âm AHD, nghe, nghĩa theo từ loại, ví dụ, từ đồng nghĩa.
import { useEffect, useState } from "react";
import { AHD_URL, lookup, type Entry } from "@/lib/en-dict";
import { playOrSpeak, speak } from "@/lib/speak";
import { viLookup, type ViEntry } from "@/lib/en-vi";

export function Ahd({ text }: { text: string }) {
  // "~′" = trọng âm phụ (tô nhạt)
  const parts = text.split(/(~′|′)/);
  return (
    <span className="ahd">
      {parts.map((p, i) => (p === "~′" ? <span key={i} className="ahd-2">′</span> : p === "′" ? <b key={i}>′</b> : p))}
    </span>
  );
}

export default function EnEntry({ word, onAdd }: { word: string; onAdd?: (e: Entry) => void }) {
  const [e, setE] = useState<Entry | null | undefined>(undefined);
  const [vi, setVi] = useState<ViEntry | null>(null);
  useEffect(() => { setE(undefined); setVi(null); lookup(word).then(setE); viLookup(word).then(setVi); }, [word]);
  if (e === undefined) return <p className="muted">Đang tra “{word}”…</p>;
  if (e === null)
    return (
      <p className="muted">
        Chưa tìm thấy “{word}”. Kiểm tra lại chính tả, hoặc <a href={AHD_URL(word)} target="_blank" rel="noopener noreferrer">tra trên AHD ↗</a>.
      </p>
    );
  const play = () => playOrSpeak(e.audio, e.word, "en-US");
  return (
    <div className="en-entry">
      <div className="en-head">
        <b className="en-word" lang="en">{e.word}</b>
        {e.ahd && <span className="en-pron" title="Phát âm kiểu AHD (giọng Mỹ)">({e.ahd.split(", ").map((a, i) => <span key={i}>{i > 0 && ", "}<Ahd text={a} /></span>)})</span>}
        <button type="button" className="btn ghost small" onClick={play} aria-label="Nghe phát âm">🔊 Nghe</button>
      </div>
      {e.ipa && <div className="small muted">IPA: {e.ipa}</div>}
      {vi && (
        <div className="en-vi">
          <b>🇻🇳 Nghĩa tiếng Việt</b>{vi.base && <span className="small muted"> (dạng của <i lang="en">{vi.base}</i>)</span>}
          {vi.groups.slice(0, 3).map(([pos, senses], i) => (
            <div key={i}>{pos && <i className="wt-pos">{pos}</i>}{senses.join("; ")}</div>
          ))}
        </div>
      )}
      {e.meanings.map((m) => (
        <div key={m.pos} className="en-pos" lang="en">
          <i className="en-pos-name">{m.pos}</i>
          <ol>
            {m.senses.map((s, i) => (
              <li key={i}>
                {s.definition}
                {s.example && (
                  <div className="en-ex">
                    “{s.example}”
                    <button type="button" className="ex-say" onClick={() => speak(s.example!, "en-US")} aria-label="Nghe câu ví dụ" title="Nghe câu ví dụ">🔊</button>
                  </div>
                )}
              </li>
            ))}
          </ol>
          {m.synonyms.length > 0 && <div className="small muted">Synonyms: {m.synonyms.join(", ")}</div>}
        </div>
      ))}
      {!e.meanings.length && <p className="small muted">Chưa có định nghĩa cho từ này.</p>}
      <div className="md-inline en-actions">
        <a className="btn ghost small" href={AHD_URL(e.word)} target="_blank" rel="noopener noreferrer">Xem trên AHD ↗</a>
        <a className="btn ghost small" href={`https://dictionary.cambridge.org/vi/dictionary/english-vietnamese/${encodeURIComponent(e.word)}`} target="_blank" rel="noopener noreferrer">Cambridge Anh – Việt ↗</a>
        <a className="btn ghost small" href={`https://www.oxfordlearnersdictionaries.com/definition/english/${encodeURIComponent(e.word)}`} target="_blank" rel="noopener noreferrer">Oxford Learner's ↗</a>
        {onAdd && <button type="button" className="btn small" onClick={() => onAdd(e)}>+ Thêm vào bộ thẻ</button>}
      </div>
    </div>
  );
}
