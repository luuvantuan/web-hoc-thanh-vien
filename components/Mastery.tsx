"use client";
// Chấm mức thành thạo cạnh từng bài trong mục lục, và thanh tổng kết của cả khoá.
import Link from "next/link";
import { useEffect, useState } from "react";
import { LEVELS, MASTERY_CHANGED, readMastery, type Lv } from "@/lib/mastery";
import { useOptionalCourseLanguage } from "@/components/CourseLanguage";
import { useMlLang } from "@/lib/use-ml-lang";

const MASTERY_TEXT = {
  vi: {
    names: LEVELS.map((level) => level.name),
    tips: LEVELS.map((level) => level.tip),
    summary: "Mức thành thạo của bạn",
    local: "chỉ lưu trên máy này",
    mastered: "Bạn đã thành thạo mọi bài!",
    certificate: "Nhận giấy khen",
  },
  en: {
    names: ["Not started", "Tried", "Familiar", "Proficient", "Mastered"],
    tips: ["No practice yet", "Below 50% — review the lesson", "50–79% — keep practising", "80% or higher — review tomorrow to master it", "Proficient and still correct after at least one day"],
    summary: "Your mastery",
    local: "stored only on this device",
    mastered: "You have mastered every lesson!",
    certificate: "Get your certificate",
  },
  es: {
    names: ["Sin empezar", "Intentado", "Familiar", "Dominado", "Experto"],
    tips: ["Aún no has practicado", "Menos del 50 % — repasa la lección", "50–79 % — sigue practicando", "80 % o más — repasa mañana para dominarla", "Dominado y correcto después de al menos un día"],
    summary: "Tu dominio",
    local: "solo se guarda en este dispositivo",
    mastered: "¡Has dominado todas las lecciones!",
    certificate: "Obtener certificado",
  },
  zh: {
    names: ["尚未开始", "已尝试", "熟悉", "熟练", "掌握"],
    tips: ["还没有练习", "低于 50% — 请复习课程", "50–79% — 继续练习", "达到 80% — 明天复习以掌握", "已熟练，且至少一天后复习仍正确"],
    summary: "掌握程度",
    local: "仅保存在此设备",
    mastered: "🎉 你已掌握所有课程！",
    certificate: "领取证书",
  },
  hant: {
    names: ["尚未開始", "已嘗試", "熟悉", "熟練", "掌握"],
    tips: ["還沒有練習", "低於 50% — 請複習課程", "50–79% — 繼續練習", "達到 80% — 明天複習以掌握", "已熟練，且至少一天後複習仍正確"],
    summary: "掌握程度",
    local: "僅保存在此裝置",
    mastered: "🎉 你已掌握所有課程！",
    certificate: "領取證書",
  },
} as const;

function useMasteryText() {
  const language = useOptionalCourseLanguage();
  const ml = useMlLang();
  const locale = !language?.medium && ml ? ml
    : language?.medium === "es" && language.view === "main" ? "es"
    : language?.medium === "zh" && language.view === "main" ? "zh"
    : language?.medium === "zh" && language.view === "hant" ? "hant"
    : language?.view === "vi" ? "vi"
    : language?.medium ? "en" : "vi";
  return MASTERY_TEXT[locale];
}

function useMastery() {
  const [m, setM] = useState<Record<string, Lv> | null>(null);
  useEffect(() => {
    const load = () => setM(readMastery());
    load();
    window.addEventListener(MASTERY_CHANGED, load);
    window.addEventListener("storage", load);
    return () => { window.removeEventListener(MASTERY_CHANGED, load); window.removeEventListener("storage", load); };
  }, []);
  return m;
}

export function MasteryDot({ slug }: { slug: string }) {
  const m = useMastery();
  const text = useMasteryText();
  if (!m) return null;
  const lv = m[slug] ?? 0;
  return <span className={`mdot m${lv}`} title={`${text.names[lv]}: ${text.tips[lv]}`} aria-label={text.names[lv]} />;
}

export function MasterySummary({ slugs, course }: { slugs: string[]; course?: string }) {
  const m = useMastery();
  const text = useMasteryText();
  if (!m) return null;
  const n = [0, 0, 0, 0, 0];
  for (const s of slugs) n[m[s] ?? 0]++;
  if (n[0] === slugs.length) return null;
  const pts = slugs.reduce((a, s) => a + (m[s] ?? 0), 0);
  const pct = Math.round((pts / (slugs.length * 4)) * 100);
  return (
    <div className="card msum">
      <div className="msum-top"><b>{text.summary}: {pct}%</b><span className="muted small">{text.local}</span></div>
      <div className="msum-bar">
        {[4, 3, 2, 1].map((lv) => n[lv] > 0 && <span key={lv} className={`m${lv}`} style={{ width: `${(n[lv] / slugs.length) * 100}%` }} />)}
      </div>
      {course && n[3] + n[4] === slugs.length && (
        <p style={{ margin: "0 0 8px" }}>{text.mastered} <Link href={`/giay-khen/${course}`}><b>🏅 {text.certificate}</b></Link></p>
      )}
      <div className="msum-legend small">
        {[4, 3, 2, 1, 0].map((lv) => (
          <span key={lv} title={text.tips[lv]}><span className={`mdot m${lv}`} /> {text.names[lv]}: <b>{n[lv]}</b></span>
        ))}
      </div>
    </div>
  );
}
