import { requireAdmin } from "@/lib/auth";
import { SKINS, skinOf } from "@/lib/site-config";
import { readSiteConfigRaw } from "@/lib/site-config-server";
import { saveSkin } from "./actions";

export const metadata = { title: "Giao diện" };

export default async function GiaoDien({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireAdmin();
  const { saved, error } = await searchParams;
  const current = skinOf(await readSiteConfigRaw());
  const name = SKINS.find((k) => k.key === saved)?.name;
  return (
    <div className="wrap">
      <h1>Giao diện</h1>
      <p className="muted">Chọn một giao diện cho cả trang: màu chủ đạo, nền, độ bo góc và phông chữ. Màu riêng của từng mảng và từng khoá vẫn giữ nguyên. Bấm là áp dụng ngay, đổi lại lúc nào cũng được.</p>
      {name && <div className="alert ok">Đã đổi sang giao diện “{name}”.</div>}
      {error && <div className="alert">Chưa lưu được, anh thử lại sau ít phút.</div>}
      <form action={saveSkin} className="skin-grid">
        {SKINS.map((k) => (
          <button key={k.key} name="skin" value={k.key} className={`skin-card${k.key === current ? " on" : ""}`} aria-pressed={k.key === current}>
            <span className="sw" style={{ background: k.bg, border: "1px solid rgba(0,0,0,.08)" }}>
              <i style={{ background: k.color }}>Nút</i>
              <i style={{ background: "transparent", color: k.color, border: `1px solid ${k.color}` }}>Thẻ</i>
            </span>
            <b>{k.name}</b>{k.key === current && " · đang dùng"}
            <div className="muted small">{k.note}</div>
          </button>
        ))}
      </form>
    </div>
  );
}
