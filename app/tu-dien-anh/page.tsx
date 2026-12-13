import type { Metadata } from "next";
import Search from "./Search";
import AhdKey from "@/components/en-dict/AhdKey";

export const metadata: Metadata = {
  title: "Từ điển Anh – Việt – Anh (phát âm kiểu AHD)",
  description: "Tra từ tiếng Anh: phát âm theo ký hiệu American Heritage Dictionary (giọng Mỹ), nghe đọc, định nghĩa tiếng Anh, ví dụ, và thêm vào bộ thẻ để ôn.",
};

export default function TuDienAnhPage() {
  return (
    <div className="wrap narrow">
      <h1>📖 Từ điển Anh – Việt – Anh</h1>
      <p className="muted">
        Gõ <b>tiếng Việt</b> (có dấu, ví dụ “con mèo”) để tìm từ tiếng Anh, hoặc gõ <b>tiếng Anh</b> để xem <b>phát âm theo ký hiệu AHD</b> (giọng Mỹ, dấu <b>′</b> đặt sau âm tiết được nhấn), nghe đọc,
        nghĩa giải thích bằng tiếng Anh và câu ví dụ. Bấm <b>+ Thêm vào bộ thẻ</b> để từ đó quay lại trong Ôn tập hôm nay.
      </p>
      <Search />
      <h2>Bảng ký hiệu phát âm AHD</h2>
      <AhdKey />
      <p className="small muted">
        Phát âm: chuyển tự động từ CMU Pronouncing Dictionary (giọng Mỹ, giấy phép BSD) sang cách ghi kiểu AHD, nên đôi chỗ có thể khác
        bản in — bấm “Xem trên AHD ↗” để đối chiếu với từ điển American Heritage chính thức. Định nghĩa và âm thanh: Wiktionary
        (CC BY-SA) qua Free Dictionary API. Nghĩa tiếng Việt khi chạm vào từ trong bài học: từ điển Anh – Việt của Dự án
        Từ điển Mở OVDP (Hồ Ngọc Đức, giấy phép GPL v2 — <a href="/tu-dien/LICENSE-ovdp-anh-viet.txt">xem giấy phép</a>), bổ sung
        nghĩa hiện đại cho các cụm từ thông dụng. Tra Việt – Anh: Wiktionary tiếng Việt (bản trích kaikki.org, CC BY-SA 4.0) đứng trước, bổ sung bằng từ điển Việt – Anh của OVDP (GPL v2) đã sửa một số cách nói cũ. Mỗi từ có nút mở sang từ điển chính thống (Cambridge, Oxford Learner's) để đối chiếu.
      </p>
    </div>
  );
}
