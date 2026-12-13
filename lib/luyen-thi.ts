// Khu Luyện thi: mỗi bộ đề là một "khoá" (bài 1 = hướng dẫn cấu trúc đề, bài 2+ = từng đề có lời giải).
// Nội dung ở content/luyen-thi/*.md, nhập bằng scripts/import-luyen-thi.mjs.
import { slugify } from "./course";

export type ExamKind = "tn" | "dgnl" | "vao10" | "so-tay";

export const EXAM_KINDS: { key: ExamKind; name: string; desc: string; icon: string; short: string }[] = [
  { key: "tn", icon: "🎓", short: "Lớp 12 · 8 môn", name: "Thi tốt nghiệp THPT", desc: "Theo cấu trúc mới từ năm 2025: trắc nghiệm nhiều lựa chọn, đúng/sai, trả lời ngắn." },
  { key: "dgnl", icon: "🧠", short: "HSA · V-ACT · TSA", name: "Đánh giá năng lực, tư duy", desc: "Làm quen dạng câu hỏi của HSA (ĐHQG Hà Nội), V-ACT (ĐHQG TP.HCM), TSA (Bách khoa Hà Nội)." },
  { key: "vao10", icon: "🏫", short: "Lớp 9 · Toán, Văn, Anh", name: "Thi vào lớp 10", desc: "Đề luyện Toán, Ngữ văn, Tiếng Anh theo dạng đề phổ biến của các tỉnh, thành." },
  { key: "so-tay", icon: "🃏", short: "Ôn nhanh bằng thẻ nhớ", name: "Sổ tay công thức (thẻ nhớ)", desc: "Bộ thẻ nhớ ôn nhanh công thức, kiến thức cốt lõi trước kì thi." },
];

export const LUYEN_THI: { no: number; name: string; kind: ExamKind; subject: string; subtitle: string }[] = [
  { no: 3001, kind: "tn", subject: "Toán", name: "Luyện thi tốt nghiệp THPT – Toán", subtitle: "Đề luyện theo cấu trúc mới: 12 câu nhiều lựa chọn, 4 câu đúng/sai, 6 câu trả lời ngắn; lời giải chi tiết, nhiều cách giải." },
  { no: 3002, kind: "tn", subject: "Vật lí", name: "Luyện thi tốt nghiệp THPT – Vật lí", subtitle: "Đề luyện Vật lí theo cấu trúc mới, lời giải từng bước và mẹo làm nhanh." },
  { no: 3003, kind: "tn", subject: "Hoá học", name: "Luyện thi tốt nghiệp THPT – Hoá học", subtitle: "Đề luyện Hoá học theo cấu trúc mới, lời giải chi tiết, cách giải nhanh bằng bảo toàn." },
  { no: 3004, kind: "tn", subject: "Sinh học", name: "Luyện thi tốt nghiệp THPT – Sinh học", subtitle: "Đề luyện Sinh học theo cấu trúc mới, giải thích từng ý đúng/sai." },
  { no: 3005, kind: "tn", subject: "Lịch sử", name: "Luyện thi tốt nghiệp THPT – Lịch sử", subtitle: "Đề luyện Lịch sử: nhiều lựa chọn và đúng/sai, kèm mốc thời gian cần nhớ." },
  { no: 3006, kind: "tn", subject: "Địa lí", name: "Luyện thi tốt nghiệp THPT – Địa lí", subtitle: "Đề luyện Địa lí: kĩ năng bảng số liệu, biểu đồ và kiến thức vùng." },
  { no: 3007, kind: "tn", subject: "Tiếng Anh", name: "Luyện thi tốt nghiệp THPT – Tiếng Anh", subtitle: "Đề luyện Tiếng Anh dạng mới: điền thông báo, sắp xếp câu, đọc hiểu; giải thích đáp án." },
  { no: 3008, kind: "tn", subject: "Ngữ văn", name: "Luyện thi tốt nghiệp THPT – Ngữ văn", subtitle: "Đề tự luận đọc hiểu ngoài sách giáo khoa và viết; dàn ý, bài mẫu, barem tự chấm." },
  { no: 3011, kind: "dgnl", subject: "Toán và tư duy", name: "Luyện thi đánh giá năng lực – Toán và xử lí số liệu", subtitle: "Câu hỏi tư duy toán, xử lí số liệu, bài toán thực tế theo dạng HSA, V-ACT, TSA." },
  { no: 3012, kind: "dgnl", subject: "Ngôn ngữ", name: "Luyện thi đánh giá năng lực – Ngôn ngữ và đọc hiểu", subtitle: "Đọc hiểu, từ ngữ, ngữ pháp tiếng Việt, văn học và tư duy đọc hiểu." },
  { no: 3013, kind: "dgnl", subject: "Khoa học", name: "Luyện thi đánh giá năng lực – Tư duy khoa học", subtitle: "Suy luận logic, phân tích thí nghiệm và số liệu khoa học tự nhiên – xã hội." },
  { no: 3021, kind: "vao10", subject: "Toán", name: "Luyện thi vào lớp 10 – Toán", subtitle: "Đề luyện vào 10: rút gọn căn thức, hệ phương trình, Viète, bài toán thực tế, hình học đường tròn." },
  { no: 3022, kind: "vao10", subject: "Ngữ văn", name: "Luyện thi vào lớp 10 – Ngữ văn", subtitle: "Đọc hiểu ngoài sách giáo khoa, đoạn văn nghị luận xã hội, bài văn nghị luận văn học; gợi ý chi tiết." },
  { no: 3023, kind: "vao10", subject: "Tiếng Anh", name: "Luyện thi vào lớp 10 – Tiếng Anh", subtitle: "Phát âm, trọng âm, ngữ pháp, đọc hiểu, viết lại câu; giải thích từng câu." },
  { no: 3031, kind: "so-tay", subject: "Toán", name: "Sổ tay công thức Toán THPT", subtitle: "Thẻ nhớ công thức Toán 10–12: lượng giác, mũ – logarit, đạo hàm, tích phân, Oxyz, xác suất." },
  { no: 3032, kind: "so-tay", subject: "Vật lí", name: "Sổ tay công thức Vật lí THPT", subtitle: "Thẻ nhớ công thức Vật lí 12: nhiệt học, khí lí tưởng, từ trường, cảm ứng điện từ, vật lí hạt nhân." },
  { no: 3033, kind: "so-tay", subject: "Hoá học", name: "Sổ tay kiến thức Hoá học THPT", subtitle: "Thẻ nhớ Hoá 12: ester – carbohydrate – amine – polymer, điện hoá và kim loại, các phương pháp giải nhanh." },
  { no: 3034, kind: "so-tay", subject: "Sinh học", name: "Sổ tay kiến thức Sinh học THPT", subtitle: "Thẻ nhớ Sinh 12: di truyền phân tử và nhiễm sắc thể, quy luật di truyền, di truyền quần thể, tiến hoá, sinh thái." },
  { no: 3035, kind: "so-tay", subject: "Lịch sử", name: "Sổ tay mốc thời gian Lịch sử", subtitle: "Thẻ nhớ các mốc lịch sử Việt Nam và thế giới hay gặp trong đề thi." },
];

export const ltSlug = (name: string) => slugify(name);
