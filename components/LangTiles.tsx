import Link from "next/link";
import { LANGS, SITE } from "@/lib/site";
import type { CourseGroup } from "@/lib/course";
import { LANG_ML, UI, coursesN, join, lessonsN } from "@/lib/ml";
import { M } from "@/components/Ml";
import { courseLang } from "@/lib/site-config";
import { loadSiteConfig } from "@/lib/site-config-server";

// Thẻ chọn ngôn ngữ của mảng Ngoại ngữ: bấm vào mới hiện các khoá của ngôn ngữ đó.
export default async function LangTiles({ courses }: { courses: CourseGroup<unknown>[] }) {
  const cfg = await loadSiteConfig();
  return (
    <div className="lang-grid">
      {LANGS.map((l) => {
        const list = courses.filter((c) => courseLang(c.slug, cfg) === l.key);
        const lessons = list.reduce((n, c) => n + c.lessons.length, 0);
        const lm = LANG_ML[l.key];
        return (
          <Link key={l.key} href={`/mang/ngoai-ngu/${l.key}`} className={`lang-tile lang-${l.key}`}>
            <span className="lang-flag" aria-hidden="true">{lm?.flag ?? (l.key === "tieng-anh" ? "EN" : l.key === "tieng-trung" ? "中" : "ES")}</span>
            <b>{lm ? <M f={lm.name} /> : l.name}</b>
            <span className="lang-desc">{lm ? <M f={lm.desc} /> : l.desc}</span>
            <small><M f={join([coursesN(list.length), lessonsN(lessons)])} /></small>
            <span className="lang-go"><M f={lm ? join([UI.choose, lm.name], " ") : { vi: `Chọn ${l.name}` }} /> →</span>
          </Link>
        );
      })}
    </div>
  );
}
