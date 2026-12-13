import type { Metadata } from "next";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: `Miễn trừ trách nhiệm · ${SITE.name}` };

const ITEMS: [string, string][] = [
  [
    "Nội dung Phổ thông là tài liệu ôn tập",
    "Các bài trong mảng Phổ thông tóm tắt kiến thức trọng tâm theo chương trình giáo dục phổ thông 2018 để học sinh và phụ huynh tham khảo. Bài không thay thế sách giáo khoa, bài giảng và hướng dẫn của thầy cô. Nội dung có thể chưa khớp hoàn toàn với bộ sách hay đề thi của từng trường, từng địa phương.",
  ],
  [
    "Mình không phải giáo viên hay chuyên gia",
    "Mình là người đang tự học ngoại ngữ, marketing và Đông y, chia sẻ lại những gì mình học được. Nội dung trên trang là kinh nghiệm cá nhân, không phải giáo trình chính thức và không thay thế cho giáo viên, chuyên gia tư vấn hay chứng chỉ được công nhận.",
  ],
  [
    "Nội dung có thể có sai sót",
    "Mình cố gắng kiểm tra mẫu câu, ngữ pháp và ký hiệu phát âm theo từ điển, nhưng vẫn có thể sai. Nếu bạn thấy lỗi, nhắn mình để mình sửa. Với việc quan trọng (thi cử, hồ sơ, công việc), hãy đối chiếu thêm nguồn chính thống.",
  ],
  [
    "Không cam kết kết quả",
    "Kết quả của mỗi người phụ thuộc vào thời gian luyện tập, nền tảng, sản phẩm, thị trường và cách làm riêng. Mình không cam kết bạn sẽ đạt một trình độ, điểm số, lượng người theo dõi, doanh thu hay kết quả kinh doanh cụ thể nào sau khi học. Bạn tự cân nhắc và chịu trách nhiệm với quyết định kinh doanh, chi tiêu quảng cáo của mình.",
  ],
  [
    "Nội dung sức khoẻ, Đông y, dưỡng sinh không thay thế khám chữa bệnh",
    "Các bài về y học cổ truyền, dưỡng sinh và khí công chỉ nhằm chia sẻ kiến thức phổ thông và kinh nghiệm tập luyện cá nhân, không phải lời khuyên y khoa, không dùng để tự chẩn đoán hay tự điều trị. Hãy hỏi bác sĩ trước khi tập nếu bạn đang mang thai, có bệnh tim mạch, huyết áp, xương khớp, bệnh mạn tính hoặc vừa phẫu thuật. Dừng tập ngay khi thấy đau, choáng hoặc khó thở. Khi có bệnh, hãy đi khám tại cơ sở y tế hoặc thầy thuốc có chứng chỉ hành nghề.",
  ],
  [
    "Công cụ và trang web bên ngoài",
    "Một số bài hướng dẫn dùng công cụ AI, từ điển hoặc ứng dụng của bên thứ ba. Mình không sở hữu, không kiểm soát và không chịu trách nhiệm về nội dung, độ chính xác, chi phí hay cách các công cụ đó xử lý dữ liệu của bạn. Đừng nhập thông tin cá nhân nhạy cảm vào các công cụ này.",
  ],
  [
    "Nền tảng mạng xã hội thay đổi liên tục",
    "Tính năng, thuật toán và chính sách của Facebook, TikTok, YouTube, Zalo, Google… thay đổi thường xuyên. Những gì mình viết đúng ở thời điểm viết và có thể đã khác khi bạn đọc. Hãy tuân thủ chính sách của từng nền tảng và quy định pháp luật về quảng cáo, bán hàng.",
  ],
  [
    "Nội dung có thể thay đổi",
    "Mình có thể sửa, bổ sung, sắp xếp lại hoặc gỡ bài học để nội dung tốt hơn mà không báo trước.",
  ],
  [
    "Bản quyền nội dung",
    "Một số bài có nhúng video YouTube của người khác để tham khảo; bản quyền các video đó thuộc về tác giả. Bài học trên trang dành cho cá nhân bạn học. Vui lòng không sao chép, chia sẻ tài khoản hoặc đăng lại nội dung thành viên ở nơi khác khi chưa được mình đồng ý.",
  ],
];

export default function Disclaimer() {
  return (
    <div className="wrap">
      <h1>Miễn trừ trách nhiệm</h1>
      <p className="muted">
        Khi sử dụng {SITE.name}, bạn hiểu và đồng ý với những điểm dưới đây.
      </p>
      <div className="list">
        {ITEMS.map(([title, body]) => (
          <div key={title} className="card">
            <b>{title}</b>
            <p className="muted" style={{ margin: "6px 0 0" }}>{body}</p>
          </div>
        ))}
      </div>
      <p className="muted" style={{ marginTop: 24 }}>
        Có câu hỏi hay thấy lỗi? <a href={SITE.contact}>Nhắn cho mình</a>.
      </p>
    </div>
  );
}
