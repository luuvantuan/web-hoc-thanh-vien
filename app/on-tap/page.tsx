import type { Metadata } from "next";
import DueReview from "./DueReview";

export const metadata: Metadata = { title: "Ôn tập hôm nay" };

export default function OnTapPage() {
  return (
    <div className="wrap narrow">
      <h1>🃏 Ôn tập hôm nay</h1>
      <p className="muted">
        Các thẻ nhớ bạn đã học ở cuối mỗi bài sẽ quay lại đây đúng lúc bạn sắp quên. Mỗi ngày ôn khoảng 10 phút là đủ.
        Dữ liệu lưu trên máy này và tự đồng bộ sang các máy khác khi bạn đăng nhập.
      </p>
      <p className="md-links">
        <a href="/on-tap/bo-the" className="btn ghost small">✎ Bộ thẻ của tôi – tự tạo thẻ như Anki</a>
        <a href="/tu-dien-anh" className="btn ghost small">📖 Từ điển Anh – Việt, Anh – Anh (AHD)</a>
        <a href="/viet-chu" className="btn ghost small">✍ Tra chữ Hán (Hán Việt, pinyin, nghĩa)</a>
        <a href="/tu-dien-tbn" className="btn ghost small">🇪🇸 Từ điển Tây Ban Nha</a>
        <a href="/vuon" className="btn ghost small">🌳 Vườn học tập – trồng cây, nuôi thú</a>
      </p>
      <DueReview />
    </div>
  );
}
