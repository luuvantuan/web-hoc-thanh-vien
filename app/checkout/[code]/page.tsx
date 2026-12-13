import { notFound, redirect } from "next/navigation";
import OrderStatus from "@/components/OrderStatus";
import { requireUser } from "@/lib/auth";
import { SITE, vnd } from "@/lib/site";

export default async function Checkout({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { supabase } = await requireUser(`/checkout/${code}`);
  const { data: order } = await supabase
    .from("orders")
    .select("code, amount, status, plans(*)")
    .eq("code", code)
    .single();
  if (!order) notFound();
  const plan = order.plans as unknown as { name: string; gems?: number } | null;
  if (order.status === "paid") redirect(plan?.gems ? "/vuon" : "/account?paid=1");

  const { bin, name: bankName, account, holder } = SITE.bank;
  const qr =
    `https://img.vietqr.io/image/${bin}-${account}-compact2.png` +
    `?amount=${order.amount}&addInfo=${order.code}&accountName=${encodeURIComponent(holder)}`;

  return (
    <div className="wrap narrow">
      <h1>Thanh toán {plan?.name?.toLowerCase()}</h1>
      <p className="muted">Mở app ngân hàng, quét mã QR. Số tiền và nội dung đã điền sẵn — đừng sửa nội dung.</p>
      <div className="grid card" style={{ alignItems: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt="Mã QR chuyển khoản" className="qr" />
        <div className="kv">
          <span className="muted">Ngân hàng</span><b>{bankName}</b>
          <span className="muted">Số tài khoản</span><b>{account}</b>
          <span className="muted">Chủ tài khoản</span><b>{holder}</b>
          <span className="muted">Số tiền</span><b>{vnd(order.amount)}</b>
          <span className="muted">Nội dung</span><b style={{ color: "var(--brand)" }}>{order.code}</b>
        </div>
      </div>
      <OrderStatus code={order.code} done={plan?.gems ? "/vuon" : undefined} />
    </div>
  );
}
