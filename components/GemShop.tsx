// Quầy bán kim cương trong Vườn. Chỉ hiện khi đã có gói kim cương trong bảng plans.
import { createOrder } from "@/app/checkout/actions";
import { createClient } from "@/lib/supabase/server";
import { GEM_SALES_OPEN, vnd } from "@/lib/site";

export default async function GemShop() {
  if (!GEM_SALES_OPEN) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("plans").select("*").eq("active", true).order("sort");
  const packs = (data ?? []).filter((p) => p.gems > 0);
  if (!packs.length) return null;
  return (
    <section id="mua-kim-cuong">
      <h2>💎 Mua kim cương</h2>
      <p className="muted small">Chuyển khoản bằng mã QR. Kim cương tự cộng vào vườn của tài khoản sau khi ngân hàng báo nhận tiền. Kim cương chỉ dùng để mua đồ trang trí trong Vườn, không đổi lại thành tiền.</p>
      <div className="grid">
        {packs.map((p) => (
          <form key={p.id} action={createOrder} className="card plan">
            <h3 style={{ margin: 0 }}>💎 {p.gems}</h3>
            <div className="price">{vnd(p.price)}</div>
            <p className="muted small">{p.description}</p>
            <input type="hidden" name="plan" value={p.id} />
            <button className="btn" style={{ width: "100%" }}>Mua {p.name}</button>
          </form>
        ))}
      </div>
    </section>
  );
}
