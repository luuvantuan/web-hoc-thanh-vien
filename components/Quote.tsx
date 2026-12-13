"use client";
// Một câu trích dẫn truyền động lực, chọn ngẫu nhiên sau khi tải trang (tránh lệch giữa máy chủ và trình duyệt).
import { useEffect, useState } from "react";
import { QUOTES } from "@/lib/quotes";
import { usePageLocale } from "@/lib/use-page-locale";

const MORE = { vi: "Câu khác", en: "Another one", zh: "换一句", hant: "換一句", es: "Otra frase" };

export default function Quote({ className = "" }: { className?: string }) {
  const loc = usePageLocale();
  const [i, setI] = useState<number | null>(null);
  useEffect(() => { setI(Math.floor(Math.random() * QUOTES.length)); }, []);
  if (i === null) return <div className={`quote-card ${className}`} aria-hidden style={{ visibility: "hidden" }}>…</div>;
  const q = QUOTES[i];
  return (
    <figure className={`quote-card ${className}`}>
      <blockquote>“{q.text[loc]}”</blockquote>
      <figcaption>
        <span>— {q.by[loc]}</span>
        <button type="button" className="linkbtn small" onClick={() => setI((i + 1) % QUOTES.length)}>{MORE[loc]} ↻</button>
      </figcaption>
    </figure>
  );
}
