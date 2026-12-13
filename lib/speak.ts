// Đọc to bằng giọng có sẵn của trình duyệt (dùng khi không có file âm thanh, hoặc file không phát được).
export function speak(text: string, lang: "en-US" | "zh-CN" | "es-ES"): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = lang === "zh-CN" ? 0.8 : 0.9;
  const pick = () => {
    const vs = synth.getVoices();
    const v = vs.find((x) => x.lang === lang) ?? vs.find((x) => x.lang.replace("_", "-").startsWith(lang.slice(0, 2)));
    if (v) u.voice = v;
  };
  pick();
  if (!u.voice && synth.getVoices().length === 0) synth.addEventListener("voiceschanged", pick, { once: true });
  synth.speak(u);
  return true;
}

/** Phát file âm thanh; lỗi (hoặc không có file) thì đọc bằng giọng máy. */
export function playOrSpeak(url: string | undefined, text: string, lang: "en-US" | "zh-CN") {
  if (!url) { speak(text, lang); return; }
  let done = false;
  const fallback = () => { if (!done) { done = true; speak(text, lang); } };
  const a = new Audio(url);
  a.addEventListener("error", fallback, { once: true });
  a.play().then(() => { done = true; }).catch(fallback);
}
