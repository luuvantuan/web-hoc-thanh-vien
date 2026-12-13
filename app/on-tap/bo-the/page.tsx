import type { Metadata } from "next";
import MyDecks from "./MyDecks";

export const metadata: Metadata = { title: "Bộ thẻ của tôi" };

export default function MyDecksPage() {
  return (
    <div className="wrap narrow">
      <h1>✎ Bộ thẻ của tôi</h1>
      <p className="muted">
        Tự tạo thẻ nhớ cho bất cứ điều gì bạn muốn thuộc: từ vựng, công thức, mốc lịch sử, chữ Hán… Thẻ được ôn theo
        lặp lại ngắt quãng như Anki và hiện chung trong <a href="/on-tap">Ôn tập hôm nay</a>. Thẻ có chữ Hán sẽ có nút xem cách viết.
      </p>
      <MyDecks />
    </div>
  );
}
