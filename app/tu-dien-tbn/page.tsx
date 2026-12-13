import type { Metadata } from "next";
import EsSearch from "./EsSearch";

export const metadata: Metadata = {
  title: "Từ điển Tây Ban Nha – Việt – Anh",
  description: "Tra từ tiếng Tây Ban Nha: phát âm, giống của danh từ, nghĩa tiếng Anh, gợi ý nghĩa tiếng Việt, ví dụ, động từ đã chia dẫn về nguyên mẫu.",
};

export default function TuDienTbnPage() {
  return (
    <div className="wrap narrow">
      <h1>🇪🇸 Từ điển Tây Ban Nha</h1>
      <p className="muted">
        Gõ một từ tiếng Tây Ban Nha — <b>không cần gõ dấu</b> (esta → está). Động từ đã chia (hablo, comí, fui) và số nhiều
        (gatos) tự dẫn về từ gốc. Có nghe đọc, giống đực/cái, nghĩa tiếng Anh và gợi ý nghĩa tiếng Việt.
      </p>
      <EsSearch />
      <p className="small muted">
        Dữ liệu: Wiktionary (bản trích kaikki.org, giấy phép CC BY-SA 4.0), chọn khoảng 16 500 từ gốc thông dụng theo danh sách tần suất
        FrequencyWords (OpenSubtitles, CC BY-SA 4.0) — <a href="/tu-dien/LICENSE-wiktionary-es.txt">xem giấy phép</a>. Nghĩa tiếng Việt được gợi ý tự động qua nghĩa tiếng Anh (từ điển Anh – Việt OVDP, GPL v2),
        chỉ để tham khảo — hãy đọc thêm nghĩa tiếng Anh. Phát âm bằng giọng đọc có sẵn của trình duyệt.
      </p>
    </div>
  );
}
