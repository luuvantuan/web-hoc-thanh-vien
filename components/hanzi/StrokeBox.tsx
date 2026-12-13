"use client";
// Hoạt hình thứ tự nét chữ Hán (như hvdic, zdic) + chế độ tập viết, dùng thư viện Hanzi Writer (MIT).
// Dữ liệu nét lấy từ hanzi-writer-data (Make Me a Hanzi) qua CDN, tải theo từng chữ khi cần.
import { useEffect, useRef, useState } from "react";
import type HanziWriterType from "hanzi-writer";

export const HAN = /\p{Script=Han}/u;
export const hanChars = (s: string) => [...new Set([...s].filter((c) => HAN.test(c)))];

type Mode = "anim" | "quiz";

function OneChar({ ch, size, mode, replay }: { ch: string; size: number; mode: Mode; replay: number }) {
  const host = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriterType | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "missing">("loading");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let alive = true;
    const el = host.current;
    if (!el) return;
    el.innerHTML = "";
    setState("loading");
    import("hanzi-writer").then(({ default: HanziWriter }) => {
      if (!alive) return;
      const w = HanziWriter.create(el, ch, {
        width: size, height: size, padding: 6,
        showOutline: true, strokeAnimationSpeed: 1, delayBetweenStrokes: 250, delayBetweenLoops: 1500,
        strokeColor: "#1d1b16", radicalColor: "#e2531b", outlineColor: "#ddd6c8", drawingColor: "#e2531b",
        highlightColor: "#f6a57f", showHintAfterMisses: 2,
        onLoadCharDataSuccess: () => alive && setState("ok"),
        onLoadCharDataError: () => alive && setState("missing"),
      });
      writer.current = w;
    });
    return () => { alive = false; writer.current?.cancelQuiz?.(); writer.current = null; };
  }, [ch, size]);

  useEffect(() => {
    const w = writer.current;
    if (!w || state !== "ok") return;
    setMsg("");
    if (mode === "anim") {
      w.cancelQuiz();
      w.showCharacter();
      w.loopCharacterAnimation();
    } else {
      w.hideCharacter();
      w.quiz({
        onMistake: (d) => setMsg(d.mistakesOnStroke >= 2 ? `Nét ${d.strokeNum + 1}: xem gợi ý nhấp nháy` : `Nét ${d.strokeNum + 1} chưa đúng, thử lại`),
        onCorrectStroke: (d) => setMsg(`Đúng nét ${d.strokeNum + 1}/${d.strokeNum + 1 + d.strokesRemaining}`),
        onComplete: (d) => setMsg(d.totalMistakes === 0 ? "Tuyệt vời! Viết đúng hết các nét 🎉" : `Xong! Sai ${d.totalMistakes} lần – viết lại cho nhớ nhé`),
      });
    }
  }, [mode, replay, state]);

  return (
    <figure className="hz-char">
      <div ref={host} className="hz-canvas" style={{ width: size, height: size }} />
      {state === "missing" && <span className="hz-miss">Chưa có dữ liệu nét cho chữ {ch}</span>}
      <figcaption>
        <span className="hz-big">{ch}</span>
        <a href={`https://hvdic.thivien.net/whv/${encodeURIComponent(ch)}`} target="_blank" rel="noopener noreferrer">Hán Việt</a>
        <a href={`https://www.zdic.net/hans/${encodeURIComponent(ch)}`} target="_blank" rel="noopener noreferrer">zdic</a>
      </figcaption>
      {mode === "quiz" && <div className="hz-msg">{msg || "Dùng chuột hoặc ngón tay viết từng nét theo đúng thứ tự"}</div>}
    </figure>
  );
}

/** Ô viết chữ: mỗi chữ Hán một khung chạy nét tự động; nút chuyển sang tập viết. */
export default function StrokeBox({ text, size = 150 }: { text: string; size?: number }) {
  const chars = hanChars(text).slice(0, 12);
  const [mode, setMode] = useState<Mode>("anim");
  const [replay, setReplay] = useState(0);
  if (!chars.length) return null;
  return (
    <div className="hz-box">
      <div className="hz-row">
        {chars.map((c) => <OneChar key={c} ch={c} size={size} mode={mode} replay={replay} />)}
      </div>
      <div className="hz-tools">
        <button type="button" className={`btn small${mode === "anim" ? "" : " ghost"}`} onClick={() => { setMode("anim"); setReplay((r) => r + 1); }}>▶ Xem thứ tự nét</button>
        <button type="button" className={`btn small${mode === "quiz" ? "" : " ghost"}`} onClick={() => { setMode("quiz"); setReplay((r) => r + 1); }}>✍ Tập viết</button>
      </div>
    </div>
  );
}
