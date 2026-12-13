import Link from "next/link";
import { bulkBlogPosts, duplicateBlogPost } from "../actions";
import BlogBulkBar, { SelectAll } from "@/components/admin/BlogBulkBar";
import { requireAdmin } from "@/lib/auth";
import { fetchAll } from "@/lib/fetch-all";
import type { BlogPost } from "@/lib/blog";
import { after } from "next/server";
import { followStats, processDueSends } from "@/lib/blog-follow";

// Trang quản lý blog kiểu WordPress: lọc theo trạng thái, tìm kiếm, thao tác hàng loạt, nhân bản.
type Row = Omit<BlogPost, "content"> & { created_at: string };
type Status = "all" | "published" | "scheduled" | "draft";
const PER_PAGE = 20;
const TABS: [Status, string][] = [["all", "Tất cả"], ["published", "Đã đăng"], ["scheduled", "Lên lịch"], ["draft", "Nháp"]];
const DONE: Record<string, string> = { publish: "Đã đăng", draft: "Đã chuyển về nháp", delete: "Đã xoá", deleted: "Đã xoá bài." };

const statusOf = (p: Row, now: number): Exclude<Status, "all"> =>
  !p.published ? "draft" : p.published_at && Date.parse(p.published_at) > now ? "scheduled" : "published";
const fmtTime = (d: string) =>
  new Date(d).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();

export default async function BlogAdmin({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const status = (TABS.some(([k]) => k === sp.status) ? sp.status : "all") as Status;
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, Number(sp.page) || 1);
  const { supabase } = await requireAdmin();

  let rows: Row[] = [];
  let loadError = "";
  try {
    rows = await fetchAll<Row>(supabase, "blog_posts", "id, slug, title, excerpt, ml, image, published, published_at, updated_at, created_at", { column: "created_at", ascending: false });
  } catch (e) {
    loadError = e instanceof Error ? e.message : String(e);
  }
  const now = Date.now();
  const count = { all: rows.length, published: 0, scheduled: 0, draft: 0 };
  for (const r of rows) count[statusOf(r, now)]++;
  const filtered = rows
    .filter((r) => status === "all" || statusOf(r, now) === status)
    .filter((r) => !q || fold(`${r.title} ${r.slug} ${r.excerpt}`).includes(fold(q)));
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const shown = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const href = (o: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    const all = { status: status === "all" ? undefined : status, q: q || undefined, ...o };
    for (const [k, v] of Object.entries(all)) if (v !== undefined && v !== "" && !(k === "page" && String(v) === "1")) p.set(k, String(v));
    const s = p.toString();
    return `/admin/blog${s ? `?${s}` : ""}`;
  };
  const back = href({ page });
  const follow = await followStats();
  // Mở trang này cũng gửi luôn email cho bài hẹn giờ vừa tới giờ (nếu có).
  after(() => processDueSends().catch((e) => console.error("blog-follow", e)));

  return (
    <div className="wrap">
      <Link href="/admin" className="muted">← Quản trị</Link>
      <div className="row" style={{ justifyContent: "space-between", marginTop: 12 }}>
        <h1 style={{ margin: 0 }}>Bài viết blog</h1>
        <Link href="/admin/blog/new" className="btn">+ Viết bài mới</Link>
      </div>
      <p className="muted small" style={{ margin: "6px 0 0" }}>
        {follow.tables
          ? `${follow.followers} người theo dõi blog qua email${follow.ready ? "" : " · chưa cài SMTP nên chưa gửi được"}`
          : "Theo dõi blog qua email chưa bật (cần chạy supabase/blog-follow.sql một lần)"}
      </p>
      {sp.error && <div className="alert">{sp.error}</div>}
      {sp.done && DONE[sp.done] && <div className="alert ok">{DONE[sp.done]}{sp.n ? ` ${sp.n} bài.` : ""}</div>}
      {loadError && <div className="alert">Chưa đọc được bảng blog_posts: {loadError}</div>}

      <nav className="blog-tabs">
        {TABS.map(([k, label]) => (
          <Link key={k} href={href({ status: k === "all" ? undefined : k, page: undefined })} className={k === status ? "on" : ""}>
            {label} <span className="muted">({count[k]})</span>
          </Link>
        ))}
      </nav>

      <div className="row blog-tools">
        <BlogBulkBar back={back} />
        <form className="row" action="/admin/blog" style={{ gap: 6 }}>
          {status !== "all" && <input type="hidden" name="status" value={status} />}
          <input type="search" name="q" defaultValue={q} placeholder="Tìm theo tiêu đề, đường dẫn…" aria-label="Tìm bài" />
          <button className="btn small ghost">Tìm</button>
        </form>
      </div>

      <form id="blog-bulk" action={bulkBlogPosts} />
      {shown.length ? (
        <table className="blog-table">
          <thead>
            <tr>
              <th style={{ width: 28 }}><SelectAll /></th>
              <th>Tiêu đề</th>
              <th>Bản dịch</th>
              <th>Ngày</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const st = statusOf(r, now);
              const langs = (["en", "zh", "es"] as const).filter((l) => r.ml?.[l]?.content?.trim());
              return (
                <tr key={r.id}>
                  <td><input type="checkbox" name="ids" value={r.id} form="blog-bulk" aria-label={`Chọn ${r.title}`} /></td>
                  <td>
                    <div className="blog-title-cell">
                      {r.image ? <img src={r.image} alt="" className="blog-thumb" loading="lazy" /> : <span className="blog-thumb empty" />}
                      <div>
                        <Link href={`/admin/blog/${r.id}`}><b>{r.title}</b></Link>
                        {st === "draft" && <span className="badge pending">Nháp</span>}
                        {st === "scheduled" && <span className="badge">Lên lịch</span>}
                        <div className="blog-row-actions muted">
                          <Link href={`/admin/blog/${r.id}`}>Sửa</Link>
                          {st === "published" && <Link href={`/blog/${r.slug}`} target="_blank">Xem ↗</Link>}
                          <form action={duplicateBlogPost} style={{ display: "inline" }}>
                            <input type="hidden" name="id" value={r.id} />
                            <button className="linkish">Nhân bản</button>
                          </form>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="small">
                    {langs.length ? langs.map((l) => <span key={l} className="lang-chip">{l === "zh" ? "中" : l.toUpperCase()}</span>) : <span className="muted">Chỉ tiếng Việt</span>}
                  </td>
                  <td className="small">
                    <div>{st === "draft" ? "Sửa lần cuối" : st === "scheduled" ? "Sẽ đăng" : "Đã đăng"}</div>
                    <div className="muted">{fmtTime(st === "draft" ? r.updated_at : r.published_at ?? r.updated_at)}</div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <p className="muted" style={{ marginTop: 16 }}>{q ? `Không có bài nào khớp "${q}".` : rows.length ? "Không có bài nào ở mục này." : "Chưa có bài blog nào. Bấm “Viết bài mới” để bắt đầu."}</p>
      )}

      {pages > 1 && (
        <div className="row blog-pager">
          {page > 1 && <Link href={href({ page: page - 1 })} className="btn small ghost">← Trước</Link>}
          <span className="muted">Trang {page}/{pages} · {filtered.length} bài</span>
          {page < pages && <Link href={href({ page: page + 1 })} className="btn small ghost">Sau →</Link>}
        </div>
      )}
    </div>
  );
}
