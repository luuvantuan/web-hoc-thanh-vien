import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { byCourseOrder, courseArea, orderedAreas } from "@/lib/site-config";
import { readSiteConfigRaw } from "@/lib/site-config-server";
import { groupByCourse } from "@/lib/course";
import { fetchAll } from "@/lib/fetch-all";

export const metadata: Metadata = { title: "Bài học" };

export default async function BaiHoc() {
  const { supabase } = await requireAdmin();
  const posts = await fetchAll(supabase, "posts", "id, title, slug, is_free, published, created_at", { column: "created_at", ascending: false });
  const grouped = groupByCourse(posts);
  const cfg = (await readSiteConfigRaw().catch(() => null)) ?? {};
  const areaList = orderedAreas(cfg, true);
  const areaKeys = new Set(areaList.map((a) => a.key));
  const adminSections = [
    ...areaList.map((a) => ({ key: a.key, name: a.hidden ? `${a.name} (đang ẩn)` : a.name, list: grouped.filter((c) => courseArea(c.slug, cfg) === a.key).sort(byCourseOrder(cfg)) })),
    { key: "khac", name: "Khác", list: grouped.filter((c) => { const k = courseArea(c.slug, cfg); return !k || !areaKeys.has(k); }) },
  ].filter((x) => x.list.length);

  return (
    <div className="wrap">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1>Bài học</h1>
        <span className="row" style={{ gap: 8 }}>
          <Link href="/admin/bo-cuc" className="btn ghost small">Bố cục: kéo thả, miễn phí, ẩn hiện</Link>
          <Link href="/admin/posts/new" className="btn small">+ Bài mới</Link>
        </span>
      </div>
      <p className="muted" style={{ marginTop: -8 }}>Bấm tên khoá để mở/đóng danh sách bài.</p>
      <div className="row" style={{ gap: 8, marginTop: -4, marginBottom: 8 }}>
        {adminSections.map((s) => (
          <a key={s.key} href={`#qt-${s.key}`} className={`btn ghost small area-chip area-${s.key}`}>
            {s.name} · {s.list.length} khoá
          </a>
        ))}
      </div>
      {adminSections.map((s) => (
        <section key={s.key} id={`qt-${s.key}`} className={`admin-area area-${s.key}`}>
          <div className="row admin-area-head" style={{ justifyContent: "space-between" }}>
            <h3>
              {s.name} <span className="muted" style={{ fontWeight: 500, fontSize: 15 }}>— {s.list.length} khoá · {s.list.reduce((n, c) => n + c.lessons.length, 0)} bài</span>
            </h3>
          </div>
          {s.key === "khac" && (
            <p className="muted" style={{ marginTop: -6 }}>Khoá mới tạo hoặc bài lẻ chưa gắn vào mảng nào. Vào <Link href="/admin/bo-cuc">Bố cục</Link> để xếp khoá vào mảng.</p>
          )}
        <div className="list">
          {s.list.map((c) => (
            <details key={c.slug} className="card admin-course">
              <summary>
                <b>{c.courseNo !== null ? `Khoá ${c.courseNo} · ${c.name}` : c.name}</b>
                <span className="muted"> — {c.lessons.length} bài{c.lessons.some((l) => !l.published) ? `, ${c.lessons.filter((l) => !l.published).length} nháp` : ""}</span>
              </summary>
              <table>
                <tbody>
                  {c.lessons.map((p) => (
                    <tr key={p.id}>
                      <td style={{ width: 60 }} className="muted">{p.lessonNo !== null ? `Bài ${p.lessonNo}` : ""}</td>
                      <td><Link href={`/admin/posts/${p.id}`}>{p.shortTitle}</Link></td>
                      <td>{p.is_free ? <span className="badge free">Miễn phí</span> : <span className="badge">Thành viên</span>}</td>
                      <td>{p.published ? "Đã đăng" : <span className="badge pending">Nháp</span>}</td>
                      <td className="row" style={{ gap: 12 }}>
                        <Link href={`/admin/posts/${p.id}`}>Sửa</Link>
                        <Link href={`/posts/${p.slug}`} className="muted">Xem</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {c.courseNo !== null && (
                <Link href={`/admin/posts/new?course=${c.courseNo}`} className="btn ghost small" style={{ marginTop: 10 }}>+ Thêm bài vào khoá này</Link>
              )}
            </details>
          ))}
        </div>
        </section>
      ))}

    </div>
  );
}
