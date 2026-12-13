import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { fmtDate, vnd } from "@/lib/site";

export default async function Admin({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { saved, blogSaved } = await searchParams;
  const { supabase } = await requireAdmin();
  const now = new Date().toISOString();
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();

  const [members, paidAll, paidMonth, blog] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).gt("member_until", now),
    supabase.from("orders").select("amount").eq("status", "paid"),
    supabase.from("orders").select("amount").eq("status", "paid").gte("paid_at", monthStart),
    supabase.from("blog_posts").select("id, title, slug, published, published_at, ml").order("created_at", { ascending: false }),
  ]);
  const sum = (rows: { amount: number }[] | null) => (rows ?? []).reduce((s, r) => s + r.amount, 0);

  return (
    <div className="wrap">
      <h1>Tổng quan</h1>
      {saved && <div className="alert ok">Đã lưu bài. <Link href={`/posts/${saved}`}><b>Xem bài →</b></Link></div>}

      <div className="stats">
        <Link href="/admin/thanh-vien" className="card"><div className="muted">Thành viên còn hạn · <u>xem danh sách đăng ký →</u></div><div className="num">{members.count ?? 0}</div></Link>
        <div className="card"><div className="muted">Doanh thu tháng này</div><div className="num">{vnd(sum(paidMonth.data))}</div></div>
        <div className="card"><div className="muted">Tổng doanh thu</div><div className="num">{vnd(sum(paidAll.data))}</div></div>
      </div>

      {blogSaved && <div className="alert ok">Đã lưu bài blog. <Link href={`/blog/${blogSaved}`}><b>Xem bài →</b></Link></div>}
      <div className="row" style={{ justifyContent: "space-between" }} id="blog">
        <h2>Blog</h2>
        <span className="row" style={{ gap: 8 }}>
          <Link href="/admin/blog" className="btn small ghost">Quản lý tất cả bài viết</Link>
          <Link href="/admin/blog/new" className="btn small">+ Bài blog mới</Link>
        </span>
      </div>
      {blog.error ? (
        <p className="alert">Chưa đọc được bảng blog_posts: {blog.error.message}</p>
      ) : blog.data?.length ? (
        <table>
          <tbody>
            {blog.data.slice(0, 5).map((b) => (
              <tr key={b.id}>
                <td><Link href={`/admin/blog/${b.id}`}>{b.title}</Link></td>
                <td className="muted small">{["en", "zh", "es"].filter((l) => (b.ml as Record<string, { content?: string }>)?.[l]?.content).join(" · ") || "chỉ tiếng Việt"}</td>
                <td>{b.published ? (b.published_at ? fmtDate(b.published_at) : "Đã đăng") : <span className="badge pending">Nháp</span>}</td>
                <td className="row" style={{ gap: 12 }}>
                  <Link href={`/admin/blog/${b.id}`}>Sửa</Link>
                  {b.published && <Link href={`/blog/${b.slug}`} className="muted">Xem</Link>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="muted">Chưa có bài blog nào.</p>
      )}

      <h2>Việc hay làm</h2>
      <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        <Link href="/admin/posts/new" className="btn small">＋ Bài học mới</Link>
        <Link href="/admin/blog/new" className="btn small">＋ Bài blog mới</Link>
        <Link href="/admin/bo-cuc" className="btn ghost small">Sắp xếp mảng, khoá, bài</Link>
        <Link href="/admin/thu-vien" className="btn ghost small">Tải ảnh lên</Link>
      </div>
    </div>
  );
}
