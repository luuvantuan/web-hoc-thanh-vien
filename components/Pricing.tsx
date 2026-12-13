import { createOrder } from "@/app/checkout/actions";
import { vnd } from "@/lib/site";

export type Plan = { id: string; name: string; price: number; days: number; description: string | null };

const per = (days: number) =>
  days === 365 ? "năm" : days === 30 ? "tháng" : days % 30 === 0 && days < 365 ? `${days / 30} tháng` : `${days} ngày`;

export default function Pricing({ plans }: { plans: Plan[] }) {
  return (
    <div className="grid">
      {plans.map((p, i) => (
        <div key={p.id} className={`card plan ${i === plans.length - 1 ? "featured" : ""}`}>
          <h3 style={{ margin: 0 }}>{p.name}</h3>
          <div className="price">
            {vnd(p.price)} <small>/ {per(p.days)}</small>
          </div>
          <p className="muted">{p.description}</p>
          <form action={createOrder}>
            <input type="hidden" name="plan" value={p.id} />
            <button className="btn" style={{ width: "100%" }}>Chọn {p.name.toLowerCase()}</button>
          </form>
        </div>
      ))}
    </div>
  );
}
