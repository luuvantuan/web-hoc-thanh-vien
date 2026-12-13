"use client";
// Bảng ký hiệu phát âm AHD, mỗi ô có nút nghe từ ví dụ.
import { useEffect, useState } from "react";
import { lookup } from "@/lib/en-dict";
import { playOrSpeak } from "@/lib/speak";

const KEY: [string, string][] = [
  ["ă", "pat"], ["ā", "pay"], ["âr", "care"], ["ä", "father"],
  ["ĕ", "pet"], ["ē", "bee"], ["ĭ", "pit"], ["ī", "pie"],
  ["îr", "pier"], ["ŏ", "pot"], ["ō", "toe"], ["ô", "paw"],
  ["oi", "boy"], ["ou", "out"], ["o͝o", "took"], ["o͞o", "boot"],
  ["ŭ", "cut"], ["ûr", "urge"], ["ə", "about"], ["th", "thin"],
  ["t͟h", "this"], ["zh", "vision"], ["ng", "thing"], ["ch", "church"],
];

function Cell({ sym, word }: { sym: string; word: string }) {
  const [busy, setBusy] = useState(false);
  const play = async () => {
    setBusy(true);
    const e = await lookup(word).catch(() => null);
    playOrSpeak(e?.audio, word, "en-US");
    setTimeout(() => setBusy(false), 600);
  };
  return (
    <td>
      <button type="button" className="ahd-cell" onClick={play} aria-label={`Nghe ${word}`} title={`Nghe “${word}”`}>
        <b>{sym}</b> <span lang="en">{word}</span> <span className="ahd-play">{busy ? "…" : "🔊"}</span>
      </button>
    </td>
  );
}

export default function AhdKey() {
  const [cols, setCols] = useState(4);
  useEffect(() => {
    const f = () => setCols(window.innerWidth < 520 ? 2 : 4);
    f(); window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  const rows: [string, string][][] = [];
  for (let i = 0; i < KEY.length; i += cols) rows.push(KEY.slice(i, i + cols));
  return (
    <>
      <table className="fc-decks ahd-key">
        <tbody>
          {rows.map((r, i) => <tr key={i}>{r.map(([s, w]) => <Cell key={w} sym={s} word={w} />)}</tr>)}
        </tbody>
      </table>
      <p className="small muted">
        Dấu <b>′</b> đậm: âm tiết nhấn chính · dấu <span className="ahd-2">′</span> nhạt: nhấn phụ. Bấm từng ô để nghe từ ví dụ — chú ý âm
        được in đậm nằm ở đâu trong từ.
      </p>
    </>
  );
}
