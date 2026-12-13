import type { Metadata } from "next";
import SocialLinks from "@/components/SocialLinks";
import Link from "next/link";
import Pricing, { type Plan } from "@/components/Pricing";
import { LANGS, SITE } from "@/lib/site";
import { byCourseOrder, courseArea, courseHidden, courseLang, orderedAreas } from "@/lib/site-config";
import { AddTile, MoveButtons } from "@/components/AdminList";
import { DeleteButton } from "@/components/AdminCourse";
import { getSession } from "@/lib/auth";
import { loadSiteConfig } from "@/lib/site-config-server";
import { groupByCourse } from "@/lib/course";
import { LEVELS } from "@/lib/pho-thong";
import { createClient } from "@/lib/supabase/server";
import { fetchPostList } from "@/lib/fetch-all";
import { freeModeNow } from "@/lib/free-mode";
import TierBadge from "@/components/TierBadge";
import { OWNER } from "@/lib/owner";
import AppHome from "@/components/AppHome";
import Tour from "@/components/Tour";

// Mỗi thẻ mảng chỉ liệt kê vài khoá để 4 thẻ cao gần bằng nhau.
const MAX_LIST = 6;

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Dữ liệu có cấu trúc cho Google: tên trang, tổ chức giáo dục, người sáng lập, các ngôn ngữ học.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      url: SITE.url,
      name: SITE.name,
      alternateName: OWNER.siteAltNames,
      description: SITE.seoDescription,
      inLanguage: SITE.learnLangs.map((l) => l.code),
      publisher: { "@id": `${SITE.url}/#org` },
    },
    {
      "@type": "EducationalOrganization",
      "@id": `${SITE.url}/#org`,
      name: SITE.name,
      url: SITE.url,
      logo: `${SITE.url}/opengraph-image`,
      sameAs: SITE.social.filter((s) => s.key !== "home").map((s) => s.url),
      availableLanguage: SITE.learnLangs.map((l) => l.label),
      founder: { "@id": `${SITE.url}/#person` },
    },
    {
      "@type": "Person",
      "@id": `${SITE.url}/#person`,
      name: OWNER.name,
      alternateName: OWNER.personAltNames,
      url: SITE.url,
      sameAs: SITE.social.filter((s) => s.key !== "home").map((s) => s.url),
    },
  ],
};

export default async function Home() {
  const freeNow = await freeModeNow();
  const supabase = await createClient();
  const { user, profile } = await getSession();
  const isAdmin = !!profile?.is_admin;
  // Tên gọi trong lời chào: chữ cuối của họ tên ("Nguyễn Văn An" → "An"), không có thì phần trước @ của email.
  const callName = user ? (profile?.full_name?.trim().split(/\s+/).pop() || (profile?.email ?? user.email ?? "").split("@")[0]) : "";
  const [{ data: plans }, posts, cfg] = await Promise.all([
    supabase.from("plans").select("*").eq("active", true).order("sort"),
    fetchPostList(supabase, "slug,title,is_free,excerpt"),
    loadSiteConfig(),
  ]);
  const courses = groupByCourse(posts ?? []).filter((c) => !courseHidden(c.slug, cfg));

  return (
    <div className="wrap">
      {user ? <AppHome name={callName} /> : (
      <section className="hero">
        <h1>{SITE.tagline}</h1>
        <p>{SITE.intro}</p>
        <p className="muted" lang="vi">
          Học cùng {OWNER.short} bằng{" "}
          {SITE.learnLangs.map((l, i) => (
            <span key={l.code} lang={l.code}>{i > 0 && " · "}<b>{l.label}</b></span>
          ))}
        </p>
        <SocialLinks label={`Theo dõi ${OWNER.short}:`} size={36} />
      </section>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="area-head-row">
        <h2 id="chon-mang">Bạn muốn học gì?</h2>
        <Tour auto={!user} />
      </div>
      <div className="area-grid">
        {orderedAreas(cfg).map((a) => {
          const list = courses.filter((c) => courseArea(c.slug, cfg) === a.key).sort(byCourseOrder(cfg));
          const lessons = list.reduce((n, c) => n + c.lessons.length, 0);
          // Nhãn FREE / PREMIUM theo nút miễn phí của từng bài: khoá FREE khi mọi bài miễn phí.
          const isFree = (c: (typeof list)[number]) => c.lessons.length > 0 && c.lessons.every((l) => l.is_free);
          const nFree = list.filter(isFree).length;
          const card = (
            <Link key={a.key} href={`/mang/${a.key}`} className={`card area-card area-${a.key}`} style={a.hue !== undefined ? ({ "--area-hue": a.hue } as React.CSSProperties) : undefined} data-hue={a.hue !== undefined ? "" : undefined}>
              <div className="area-head">
                <span className="area-label">Mảng</span>
                <b className="area-name">{a.name}</b>
                {list.length > 0 && (
                  <span className="area-tiers">
                    {nFree > 0 && <TierBadge free />}
                    {nFree < list.length && <TierBadge free={false} />}
                  </span>
                )}
                <span className="area-count">
                  {a.key === "pho-thong"
                    ? `12 lớp · ${lessons} bài · Miễn phí`
                    : `${list.length} khoá · ${lessons} bài`}
                </span>
              </div>
              <div className="area-body">
                <p>{a.desc}</p>
                {a.who && <p className="muted"><b>Dành cho:</b> {a.who}</p>}
                <ul className="check">
                  {a.key === "pho-thong"
                    ? LEVELS.map((lv) => (
                        <li key={lv.key}>{lv.name} · {lv.full}: lớp {lv.grades[0]}–{lv.grades[lv.grades.length - 1]}</li>
                      ))
                    : a.key === "ngoai-ngu"
                      ? LANGS.map((l) => {
                          const ofLang = list.filter((c) => courseLang(c.slug, cfg) === l.key);
                          const f = ofLang.filter(isFree).length;
                          return ofLang.length ? (
                            <li key={l.key}>
                              {l.name} · {ofLang.length} khoá{" "}
                              {f > 0 && <TierBadge free />}
                              {f < ofLang.length && <TierBadge free={false} />}
                            </li>
                          ) : null;
                        })
                      : list.slice(0, MAX_LIST).map((c) => (
                          <li key={c.slug}>{c.name} <TierBadge free={isFree(c)} /></li>
                        ))}
                  {a.key !== "pho-thong" && a.key !== "ngoai-ngu" && list.length > MAX_LIST && (
                    <li className="more">… và {list.length - MAX_LIST} khoá nữa</li>
                  )}
                </ul>
                <span className="btn">{a.key === "pho-thong" ? "Chọn lớp →" : "Xem các khoá →"}</span>
              </div>
            </Link>
          );
          return !isAdmin ? card : (
            <div key={a.key} className="card-admin" data-sort={a.key}>
              {card}
              <div className="cover-btn on-card">
                <MoveButtons kind="area" />
                <DeleteButton kind="area" id={a.key} name={a.name} builtIn={!a.custom} />
              </div>
            </div>
          );
        })}
        {isAdmin && <AddTile target={{ kind: "area" }} />}
      </div>

      {freeNow ? (user ? null :
        <div className="alert ok" id="gia" style={{ marginTop: 20 }}>
          🎁 <b>Toàn bộ khoá học đang miễn phí.</b> Mình muốn giúp được nhiều người nhất có thể, nên tạm thời mọi bài học đều mở — không cần trả phí. Bạn chỉ cần <Link href="/register"><b>đăng ký thành viên miễn phí</b></Link> là học được tất cả.
        </div>
      ) : (
        <>
          <p className="muted" style={{ marginTop: 16 }}>
            Một gói thành viên mở khoá <b>tất cả các mảng</b>. Mỗi khoá đều có bài học thử miễn phí, riêng mảng Phổ thông miễn phí toàn bộ.
          </p>
          <h2 id="gia">Chọn gói</h2>
          <Pricing plans={((plans ?? []) as (Plan & { gems?: number })[]).filter((p) => !p.gems)} />
        </>
      )}

      {!user && <>
      <h2>Câu hỏi thường gặp</h2>
      <div className="list">
        {SITE.faq.map(([q, a]) => (
          <div key={q} className="card">
            <b>{q}</b>
            <p className="muted" style={{ margin: "6px 0 0" }}>{a}</p>
          </div>
        ))}
      </div>
      </>}
    </div>
  );
}
