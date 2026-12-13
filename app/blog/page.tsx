import type { Metadata } from "next";
import Link from "next/link";
import MlSwitch from "@/components/MlSwitch";
import { M, MlBoot } from "@/components/Ml";
import { BLOG_UI, blogDate, blogTx, listBlogPosts } from "@/lib/blog";
import { SITE } from "@/lib/site";
import { after } from "next/server";
import BlogFollow from "@/components/BlogFollow";
import { mailReady } from "@/lib/mailer";
import { processDueSends } from "@/lib/blog-follow";
import { getSession } from "@/lib/auth";
import { createBlogDraft } from "@/app/admin/actions";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Blog",
  description: BLOG_UI.sub.vi,
  alternates: { canonical: "/blog" },
  openGraph: { siteName: SITE.name, locale: "vi_VN", type: "website", title: `Blog · ${SITE.name}`, description: BLOG_UI.sub.vi, url: "/blog" },
};

export default async function Blog({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const posts = await listBlogPosts();
  const { error } = await searchParams;
  // Admin: nút viết bài mới ngay trên blog và danh sách bài nháp, bài hẹn giờ (người đọc không thấy).
  const { supabase, profile } = await getSession();
  const isAdmin = !!profile?.is_admin;
  const hidden = isAdmin
    ? ((await supabase.from("blog_posts").select("id, slug, title, published, published_at, updated_at")
        .or(`published.eq.false,published_at.gt.${new Date().toISOString()}`).order("updated_at", { ascending: false }).limit(30)).data ?? [])
    : [];
  // Trang dựng lại (tối đa 5 phút/lần) thì gửi luôn email cho bài hẹn giờ vừa tới giờ.
  after(() => processDueSends().catch((e) => console.error("blog-follow", e)));

  return (
    <div className="wrap blog-page">
      <MlBoot />
      <h1><M f={BLOG_UI.title} /></h1>
      <p className="muted"><M f={BLOG_UI.sub} /></p>
      <MlSwitch />
      {isAdmin && (
        <div className="card blog-admin-list" data-site-editor="">
          {error && <div className="alert">{error}</div>}
          <div className="row" style={{ justifyContent: "space-between", gap: 12 }}>
            <form action={createBlogDraft}><button className="btn">＋ Viết bài mới</button></form>
            <Link href="/admin/blog" className="small muted">Quản lý tất cả bài →</Link>
          </div>
          {hidden.length > 0 && (
            <ul className="blog-drafts">
              {hidden.map((d) => (
                <li key={d.id}>
                  <span className="badge pending">{d.published ? "Hẹn giờ" : "Nháp"}</span>{" "}
                  <Link href={`/blog/${d.slug}`}>{d.title || "(chưa có tiêu đề)"}</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {mailReady() && <BlogFollow />}
      {posts.length ? (
        <div className="blog-list">
          {posts.map((p) => (
            <Link key={p.id} href={`/blog/${p.slug}`} className="card blog-card">
              {p.image && <img src={p.image} alt="" loading="lazy" />}
              <div>
                <small className="muted"><M f={blogDate(p.published_at)} /></small>
                <h2><M f={blogTx(p, "title", p.title)} /></h2>
                {p.excerpt && <p className="muted"><M f={blogTx(p, "excerpt", p.excerpt)} /></p>}
                <span className="btn ghost small"><M f={BLOG_UI.read} /></span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="card" style={{ marginTop: 16 }}>
          <p><M f={BLOG_UI.empty} /></p>
          <Link href="/#chon-mang" className="btn"><M f={BLOG_UI.courses} /></Link>
        </div>
      )}
    </div>
  );
}
