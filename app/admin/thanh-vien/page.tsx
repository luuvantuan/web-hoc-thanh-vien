import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Thành viên" };

const fmt = (s?: string | null) => (s ? new Date(s).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" }) : "—");

// Danh sách mọi tài khoản đã đăng ký (chỉ admin xem được). Lần đăng nhập gần nhất lấy từ auth.users.
export default async function ThanhVien({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireAdmin();
  const { q = "", loc = "" } = await searchParams;
  const admin = createAdminClient();
  const users: { id: string; email?: string; created_at: string; last_sign_in_at?: string | null; user_metadata?: Record<string, unknown> }[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    users.push(...data.users);
    if (data.users.length < 1000) break;
  }
  const { data: profiles } = await admin.from("profiles").select("id, full_name, is_admin, member_until");
  const pf = new Map((profiles ?? []).map((p) => [p.id, p]));
  const now = Date.now(), DAY = 864e5;
  const rows = users
    .map((u) => {
      const p = pf.get(u.id);
      const until = p?.member_until ? new Date(p.member_until).getTime() : 0;
      return { ...u, name: p?.full_name ?? (u.user_metadata?.full_name as string | undefined) ?? "", isAdmin: !!p?.is_admin, until: p?.member_until, paid: until > now };
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const s = q.trim().toLowerCase();
  const shown = rows.filter((r) =>
    (!s || (r.email ?? "").toLowerCase().includes(s) || r.name.toLowerCase().includes(s)) &&
    (loc !== "con-han" || r.paid) && (loc !== "7-ngay" || now - new Date(r.created_at).getTime() < 7 * DAY));
  const week = rows.filter((r) => now - new Date(r.created_at).getTime() < 7 * DAY).length;
  const active = rows.filter((r) => r.last_sign_in_at && now - new Date(r.last_sign_in_at).getTime() < 7 * DAY).length;

  return (
    <div className="wrap">
      <div className="crumb-line muted"><Link href="/admin">Quản trị</Link> › Thành viên</div>
      <h1>👥 Thành viên đã đăng ký</h1>
      <div className="stats">
        <div className="card"><div className="muted">Tổng tài khoản</div><div className="num">{rows.length}</div></div>
        <div className="card"><div className="muted">Đăng ký 7 ngày qua</div><div className="num">{week}</div></div>
        <div className="card"><div className="muted">Đăng nhập 7 ngày qua</div><div className="num">{active}</div></div>
        <div className="card"><div className="muted">Thành viên còn hạn</div><div className="num">{rows.filter((r) => r.paid).length}</div></div>
      </div>
      <form className="row" style={{ gap: 8, margin: "12px 0", flexWrap: "wrap" }}>
        <input name="q" defaultValue={q} placeholder="Tìm email hoặc tên" />
        <select name="loc" defaultValue={loc}>
          <option value="">Tất cả</option>
          <option value="con-han">Thành viên còn hạn</option>
          <option value="7-ngay">Đăng ký 7 ngày qua</option>
        </select>
        <button className="btn small">Lọc</button>
        <span className="muted small">Hiện {shown.length}/{rows.length}</span>
      </form>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead><tr><th>#</th><th>Email</th><th>Tên</th><th>Ngày đăng ký</th><th>Đăng nhập gần nhất</th><th>Hạn thành viên</th></tr></thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={r.id}>
                <td>{i + 1}</td>
                <td>{r.email}{r.isAdmin && <b> · admin</b>}</td>
                <td>{r.name || "—"}</td>
                <td>{fmt(r.created_at)}</td>
                <td>{fmt(r.last_sign_in_at)}</td>
                <td>{r.until ? <span style={{ color: r.paid ? "green" : undefined }}>{fmt(r.until)}</span> : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
