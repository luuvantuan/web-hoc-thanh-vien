import type { Metadata } from "next";
import { approveOrder } from "../actions";
import { requireAdmin } from "@/lib/auth";
import { fmtDate, vnd } from "@/lib/site";

export const metadata: Metadata = { title: "Đơn hàng" };

export default async function DonHang() {
  const { supabase } = await requireAdmin();
  const orders = await supabase.from("orders").select("code, amount, status, created_at, paid_at, profiles(email, full_name), plans(name)")
    .order("created_at", { ascending: false }).limit(100);

  return (
    <div className="wrap">
      <h1>Đơn hàng</h1>
      <p className="muted">100 đơn mới nhất.</p>
      <div style={{ overflowX: "auto" }}>
      <table>
        <thead><tr><th>Mã</th><th>Khách</th><th>Gói</th><th>Số tiền</th><th>Ngày tạo</th><th>Trạng thái</th></tr></thead>
        <tbody>
          {(orders.data ?? []).map((o) => {
            const u = o.profiles as unknown as { email: string; full_name: string | null } | null;
            const plan = o.plans as unknown as { name: string } | null;
            return (
              <tr key={o.code}>
                <td>{o.code}</td>
                <td>{u?.full_name}<br /><small className="muted">{u?.email}</small></td>
                <td>{plan?.name}</td>
                <td>{vnd(o.amount)}</td>
                <td>{fmtDate(o.created_at)}</td>
                <td>
                  {o.status === "paid" ? (
                    <span className="badge paid">Đã trả {o.paid_at ? fmtDate(o.paid_at) : ""}</span>
                  ) : o.status === "pending" ? (
                    <form action={approveOrder} className="row">
                      <span className="badge pending">Chờ</span>
                      <input type="hidden" name="code" value={o.code} />
                      <button className="btn ghost small" title="Dùng khi khách chuyển khoản sai nội dung">Duyệt tay</button>
                    </form>
                  ) : (
                    <span className="badge">Huỷ</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
    </div>
  );
}
