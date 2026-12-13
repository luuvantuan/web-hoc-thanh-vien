import type { Metadata } from "next";
import Link from "next/link";
import BlogFollow from "@/components/BlogFollow";
import { mailReady } from "@/lib/mailer";
import { notFound } from "next/navigation";
import ShareBar from "@/components/ShareBar";
import MlSwitch from "@/components/MlSwitch";
import { M, MlBoot } from "@/components/Ml";
import { BLOG_LANGS, BLOG_NOTE, BLOG_UI, blogDate, blogTx, getBlogPost } from "@/lib/blog";
import { toHant } from "@/lib/ml";
import { lessonHtml } from "@/lib/video";
import { SITE } from "@/lib/site";
import { freeModeNow } from "@/lib/free-mode";
import { getSession } from "@/lib/auth";
import type { BlogPost } from "@/lib/blog";
import { followStats, sendState } from "@/lib/blog-follow";
import { saveBlogPost } from "@/app/admin/actions";
import BlockEditor from "@/components/BlockEditor";
import ImageField from "@/components/ImageField";
import BlogPublishBox from "@/components/admin/BlogPublishBox";
import BlogSeoBox from "@/components/admin/BlogSeoBox";
import { markBlocks, splitBlocks } from "@/lib/blocks";
import { OWNER } from "@/lib/owner";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getBlogPost(slug);
  if (!p) return {};
  const description = p.seo_desc || p.excerpt || `Bài viết trên blog ${SITE.name}.`;
  const title = p.seo_title || p.title;
  return {
    title,
    description,
    keywords: p.focus_kw ? [p.focus_kw] : undefined,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      siteName: SITE.name, locale: "vi_VN", type: "article", title, description, url: `/blog/${slug}`,
      publishedTime: p.published_at ?? undefined, modifiedTime: p.updated_at,
    },
  };
}

const SAVED: Record<string, string> = {
  draft: "Đã lưu nháp. Bài chưa hiện cho người đọc.",
  published: "Đã đăng bài.",
  scheduled: "Đã lên lịch: bài tự hiện trên blog khi tới giờ.",
};

export default async function BlogPostPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string>> }) {
  const freeNow = await freeModeNow();
  const { slug } = await params;
  const { saved, error, moi } = await searchParams;
  // Admin viết và sửa bài ngay tại đây (cả bản nháp, bài hẹn giờ): sửa theo từng khối, cài đặt và SEO trong khung gọn ở đầu bài.
  const { supabase, profile } = await getSession();
  const isAdmin = !!profile?.is_admin;
  const p = isAdmin
    ? ((await supabase.from("blog_posts").select("*").eq("slug", slug).maybeSingle()).data as BlogPost | null)
    : await getBlogPost(slug);
  if (!p) notFound();
  const live = p.published && (!p.published_at || Date.parse(p.published_at) <= Date.now());
  const [stats, send] = isAdmin ? await Promise.all([followStats(), sendState(p.id)]) : [null, null];

  const zh = p.ml?.zh?.content ? lessonHtml(p.ml.zh.content) : "";
  const tr = {
    en: p.ml?.en?.content ? lessonHtml(p.ml.en.content) : "",
    zh,
    hant: zh ? toHant(zh) : "",
    es: p.ml?.es?.content ? lessonHtml(p.ml.es.content) : "",
  };
  const missing = (["en", "zh", "hant", "es"] as const).filter((l) => !tr[l]);
  const title = blogTx(p, "title", p.title);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: p.title,
    description: p.seo_desc || p.excerpt || undefined,
    keywords: p.focus_kw || undefined,
    image: p.image || `${SITE.url}/blog/${slug}/opengraph-image`,
    datePublished: p.published_at ?? undefined,
    dateModified: p.updated_at,
    inLanguage: ["vi", ...BLOG_LANGS.filter((l) => p.ml?.[l]?.content)],
    mainEntityOfPage: `${SITE.url}/blog/${slug}`,
    author: { "@id": `${SITE.url}/#person` },
    publisher: { "@id": `${SITE.url}/#org` },
  };
  // Đường dẫn dạng Trang chủ › Blog › Bài: Google hiện thay cho địa chỉ trần trong kết quả tìm kiếm.
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE.name, item: SITE.url },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE.url}/blog` },
      { "@type": "ListItem", position: 3, name: p.title, item: `${SITE.url}/blog/${slug}` },
    ],
  };

  return (
    <div className="wrap narrow blog-post">
      <MlBoot />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }} />
      <div className="crumb-line muted"><Link href="/blog"><M f={BLOG_UI.back} /></Link></div>
      {isAdmin && (
        <div className="blog-admin" data-site-editor="">
          {error && <div className="alert">{error}</div>}
          {saved && SAVED[saved] && <div className="alert ok">{SAVED[saved]}</div>}
          {moi && <div className="alert ok">Bài nháp mới đã tạo. Mở “Cài đặt &amp; SEO” để đặt tiêu đề, rồi bấm “＋ Viết nội dung đầu tiên” ở dưới.</div>}
          <details id="cai-dat" className="card blog-admin-box" open={!!moi || !!error}>
            <summary>
              <span className={`badge ${live ? "free" : "pending"}`}>{live ? "Đã đăng" : p.published ? "Hẹn giờ" : "Nháp"}</span>
              <b>⚙ Cài đặt &amp; SEO</b>
              <span className="muted small">tiêu đề, đường dẫn, ảnh, mô tả, SEO, đăng bài</span>
            </summary>
            <form action={saveBlogPost} className="blog-admin-form">
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="from" value="blog" />
              <input type="hidden" name="meta_only" value="1" />
              <input type="hidden" name="old_slug" value={p.slug} />
              <input type="hidden" name="content" value={p.content} />
              <div className="stack">
                <label>Tiêu đề<input name="title" required defaultValue={p.title} /></label>
                <label className="small">Đường dẫn: <span className="muted">/blog/</span><input name="slug" defaultValue={p.slug} />
                  {live && <span className="muted"> Đổi đường dẫn bài đã đăng sẽ làm hỏng link đã chia sẻ.</span>}
                </label>
                <label>Mô tả ngắn <span className="muted small">(120–160 ký tự, hiện trên Google và Facebook)</span>
                  <textarea name="excerpt" rows={2} defaultValue={p.excerpt} />
                </label>
                <ImageField name="image" defaultValue={p.image ?? ""} label="Ảnh đại diện" />
              </div>
              <div className="stack">
                <BlogPublishBox init={{ published: p.published, publishedAt: p.published_at ?? null, isNew: false, slug: p.slug }} follow={{ ...stats!, send }} />
                <BlogSeoBox site={SITE.url} init={{ focus: p.focus_kw ?? "", title: p.seo_title ?? "", desc: p.seo_desc ?? "" }} />
              </div>
            </form>
          </details>
        </div>
      )}
      <article>
        <h1><M f={title} /></h1>
        <p className="muted small"><M f={blogDate(p.published_at)} /> · {OWNER.name}</p>
        <MlSwitch />
        {p.image && <img className="blog-cover" src={p.image} alt="" />}
        {missing.map((l) => <p key={l} className="alert ml-note" data-mlb={l}>{BLOG_NOTE[l]}</p>)}
        {/* Nội dung do admin viết nên được tin cậy. */}
        <div className="prose" data-mlb={["vi", ...missing].join(" ")} dangerouslySetInnerHTML={{ __html: lessonHtml(isAdmin ? markBlocks(p.content) : p.content) }} />
        {isAdmin && <BlockEditor kind="blog" slug={p.slug} blocks={splitBlocks(p.content).map((b) => b.text)} canTranslate={BLOG_LANGS.some((l) => p.ml?.[l]?.content)} />}
        {(["en", "zh", "hant", "es"] as const).map((l) => tr[l] && (
          <div key={l} className="prose" data-mlb={l} lang={l === "zh" ? "zh-Hans" : l === "hant" ? "zh-Hant" : l} dangerouslySetInnerHTML={{ __html: tr[l] }} />
        ))}
      </article>
      {freeNow && (
        <div className="alert ok" style={{ marginTop: 24 }}>
          <M f={BLOG_UI.cta} /> <Link href="/#chon-mang"><b><M f={BLOG_UI.courses} /></b></Link>
        </div>
      )}
      {mailReady() && <BlogFollow />}
      <ShareBar
        path={`/blog/${slug}`}
        mlLabel={{ vi: BLOG_UI.share.vi, en: BLOG_UI.share.en, zh: BLOG_UI.share.zh, hant: toHant(BLOG_UI.share.zh), es: BLOG_UI.share.es }}
      />
    </div>
  );
}
