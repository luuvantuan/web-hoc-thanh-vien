"use client";
// Thanh chia sẻ: đăng link lên Facebook, sao chép link (dán vào Zalo, Messenger…), theo dõi các trang trong SITE.social.
import { useState } from "react";
import { SITE } from "@/lib/site";
import SocialLinks from "@/components/SocialLinks";
import { useOptionalCourseLanguage, type CourseView } from "@/components/CourseLanguage";
import { useMlLang } from "@/lib/use-ml-lang";
import type { MlLang } from "@/lib/ml";

export default function ShareBar({
  path,
  label = "Chia sẻ",
  localizedLabel,
  mlLabel,
}: {
  path: string;
  label?: string;
  localizedLabel?: Partial<Record<CourseView, string>>;
  /** Trang đa ngôn ngữ (MlSwitch): nhãn theo từng ngôn ngữ. */
  mlLabel?: Record<MlLang, string>;
}) {
  const url = SITE.url + path;
  const [copied, setCopied] = useState(false);
  const language = useOptionalCourseLanguage();
  const ml = useMlLang();
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  };
  const locale = mlLabel ? ml ?? "vi"
    : language?.medium === "es" && language.view === "main" ? "es"
    : language?.medium === "zh" && language.view === "main" ? "zh"
    : language?.medium === "zh" && language.view === "hant" ? "hant"
    : language?.view === "vi" ? "vi"
    : language?.medium ? "en" : "vi";
  const labels = {
    es: { copy: "Copiar enlace", copied: "Copiado", follow: "Síguenos:" },
    en: { copy: "Copy link", copied: "Copied", follow: "Follow:" },
    zh: { copy: "复制链接", copied: "已复制", follow: "关注：" },
    hant: { copy: "複製連結", copied: "已複製", follow: "關注：" },
    vi: { copy: "Sao chép liên kết", copied: "Đã chép", follow: "Theo dõi:" },
  }[locale];
  const displayLabel = mlLabel ? mlLabel[ml ?? "vi"] : localizedLabel?.[language?.view ?? "main"] ?? label;
  return (
    <div className="share-bar" data-no-wordtap>
      <span className="small muted">{displayLabel.endsWith(":") || displayLabel.endsWith("：") ? displayLabel : `${displayLabel}:`}</span>
      <a className="btn small ghost" target="_blank" rel="noopener noreferrer"
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}>📘 Facebook</a>
      <button type="button" className="btn small ghost" onClick={copy}>{copied ? `✅ ${labels.copied}` : `🔗 ${labels.copy}`}</button>
      <SocialLinks label={labels.follow} size={30} />
    </div>
  );
}
