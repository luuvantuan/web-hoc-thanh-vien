import type { Metadata } from "next";
import Lookup from "./Lookup";

export const metadata: Metadata = {
  title: "Tra chữ Hán – nghĩa, Hán Việt, pinyin, thứ tự nét",
  description: "Tra chữ Hán bằng chữ Hán, pinyin, âm Hán Việt hoặc nghĩa tiếng Việt; xem thứ tự nét và tập viết.",
};

export default function VietChuPage() {
  return (
    <div className="wrap narrow">
      <h1>✍ Tra chữ Hán</h1>
      <p className="muted">
        Gõ <b>chữ Hán</b> (学习), <b>pinyin</b> có hoặc không dấu (xuexi, xué xí), <b>âm Hán Việt</b> (học tập) hoặc
        <b> nghĩa tiếng Việt</b> (cảm ơn) để tìm từ. Bấm vào chữ để xem <b>thứ tự nét chạy tự động</b>, rồi bấm <b>Tập viết</b> để tự viết
        bằng chuột hoặc ngón tay. Bấm <b>+ Bộ thẻ</b> để đưa từ vào Ôn tập.
      </p>
      <Lookup />
      <h2>7 quy tắc viết chữ Hán</h2>
      <ol>
        <li><b>Ngang trước, sổ sau:</b> 十 – nét ngang rồi nét sổ.</li>
        <li><b>Phẩy trước, mác sau:</b> 人 – nét phẩy bên trái rồi nét mác bên phải.</li>
        <li><b>Trên trước, dưới sau:</b> 三 – từ nét trên cùng xuống.</li>
        <li><b>Trái trước, phải sau:</b> 你 – bộ nhân đứng (亻) rồi đến phần bên phải.</li>
        <li><b>Ngoài trước, trong sau:</b> 月 – khung ngoài rồi nét bên trong.</li>
        <li><b>Vào nhà trước, đóng cửa sau:</b> 国 – khung, phần trong, nét đáy đóng lại cuối cùng.</li>
        <li><b>Giữa trước, hai bên sau:</b> 小 – nét sổ giữa rồi hai chấm hai bên.</li>
      </ol>
      <p className="small muted">
        Dữ liệu nét chữ: Make Me a Hanzi (Arphic Public License); hoạt hình: Hanzi Writer. Từ điển Trung – Việt: CVDICT của Phong Phan
        (CC BY-SA 4.0, dịch từ CC-CEDICT, có thể còn lỗi dịch); âm Hán Việt theo pinyin: hanviet-pinyin-words (MIT); cấp HSK:
        complete-hsk-vocabulary (MIT). Giọng đọc: giọng có sẵn trên máy của bạn.
      </p>
    </div>
  );
}
