// Thông tin trang của bạn: tên, tên miền, mảng học, khoá học, mạng xã hội, tài khoản nhận tiền.
// Sau khi cài, bạn còn sửa được mảng, khoá, bài, màu và ảnh bìa ngay trong trang Quản trị (không cần sửa file này).

// Các mảng học. Mỗi khoá trong SITE.courses gắn với 1 mảng qua trường area.
// Quản trị → Bố cục cho phép đổi tên, ẩn, sắp xếp và thêm mảng mới.
type AreaText = { name: string; desc: string; who: string; points: readonly string[] };
/** main: bản tiếng Anh của phần giới thiệu mảng (không bắt buộc). */
type AreaDef = AreaText & { key: string; main?: AreaText };
export const AREAS: readonly AreaDef[] = [
  {
    key: "ky-nang",
    name: "Kỹ năng",
    desc: "Các khoá kỹ năng ngắn, học từng bước từ con số 0.",
    who: "Người mới bắt đầu, muốn học mỗi ngày một chút.",
    points: [
      "Mỗi khoá chia thành bài ngắn, đọc trong 10 phút",
      "Có bài tập và thẻ nhớ để ôn",
      "Học trên điện thoại hay máy tính đều được",
    ],
  },
  {
    key: "ngoai-ngu",
    name: "Ngoại ngữ",
    desc: "Tự học ngoại ngữ từ câu chào đầu tiên.",
    who: "Người mất gốc, muốn nói được những câu đơn giản.",
    points: [
      "Mẫu câu dùng được ngay",
      "Có phát âm và bài tập nói",
    ],
  },
  {
    key: "suc-khoe",
    name: "Sức khoẻ",
    desc: "Thói quen sống khoẻ: vận động, ăn uống, nghỉ ngơi.",
    who: "Người ngồi nhiều, muốn có thói quen khoẻ mạnh.",
    points: [
      "Bài tập ngắn làm tại nhà",
      "Không thay thế lời khuyên của bác sĩ",
    ],
  },
];
/** Khoá mảng là chuỗi để mảng thêm trong trang Quản trị dùng được ở mọi nơi. */
export type AreaKey = string;

// Các ngôn ngữ trong mảng Ngoại ngữ (trang /mang/ngoai-ngu/<key>).
export const LANGS = [
  { key: "tieng-anh", name: "Tiếng Anh", desc: "Nói tiếng Anh từ câu đầu tiên." },
  { key: "tieng-trung", name: "Tiếng Trung", desc: "Pinyin, thanh điệu và mẫu câu hằng ngày." },
  { key: "tieng-tay-ban-nha", name: "Tiếng Tây Ban Nha", desc: "Phát âm, mẫu câu du lịch và ngữ pháp tối thiểu." },
] as const;
export type LangKey = (typeof LANGS)[number]["key"];

/** Bán kim cương (vườn học tập) bằng tiền thật. Để false cho tới khi bạn sẵn sàng thu tiền. */
export const GEM_SALES_OPEN: boolean = false;

export const SITE = {
  name: "Học cùng A",
  // Địa chỉ web của bạn. Đặt biến NEXT_PUBLIC_SITE_URL trên Vercel (vd. https://hoc.tenban.com).
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  // Fanpage Facebook (nút chia sẻ, chân trang). Để trống "" nếu chưa có.
  fanpage: "",
  // Logo mạng xã hội ở trang chủ và chân trang. Xoá dòng nào bạn không dùng.
  // key có sẵn: home, facebook, youtube, tiktok, instagram, threads, x, linkedin, shopee, zalo.
  social: [
    { key: "facebook", name: "Facebook", url: "https://www.facebook.com/", handle: "@trang-cua-ban" },
    { key: "youtube", name: "YouTube", url: "https://www.youtube.com/", handle: "@kenh-cua-ban" },
  ],
  // true: mọi bài miễn phí (chỉ cần đăng ký). false: bài "chỉ thành viên" cần mua gói.
  freeMode: true,
  tagline: "Mỗi ngày học một chút, cùng nhau tiến bộ",
  // SEO: tiêu đề và mô tả trang chủ trên Google.
  seoTitle: "Học cùng A | Khoá học online bằng tiếng Việt",
  seoDescription: "Học cùng A: các khoá học ngắn bằng tiếng Việt, có bài tập và thẻ nhớ. Miễn phí.",
  // Các ngôn ngữ học trên trang (hiện ở trang chủ và khai báo cho Google).
  learnLangs: [
    { code: "vi", label: "Tiếng Việt" },
  ],
  intro: "Mình là A. Mình chia sẻ những gì mình đang học, từng bước một.",
  benefits: [
    "Khoá học đi từng bước từ con số 0",
    "Mỗi bài có bài tập làm ngay",
    "Một gói thành viên mở khoá toàn bộ khoá học",
  ],
  faq: [
    ["Mình mất gốc có học được không?", "Được. Mọi khoá đều bắt đầu từ bước đầu tiên."],
    ["Thanh toán thế nào?", "Quét mã QR ngân hàng. Tiền vào là tài khoản tự mở khoá sau vài giây."],
    ["Hết hạn thì sao?", "Bạn gia hạn bất cứ lúc nào, thời gian được cộng dồn."],
  ] as [string, string][],
  // Nơi học viên liên hệ (trang Facebook, Zalo, email dạng mailto:...).
  contact: "",
  // Giới thiệu từng khoá (trang khoá học). Khoá tạo trong trang Quản trị không cần có ở đây.
  // Tên khoá trong tiêu đề bài là "Khoá N · Tên khoá · Bài M: ...", đường dẫn khoá = tên khoá không dấu: "Khoá mẫu" -> "khoa-mau".
  courses: {
    "khoa-mau": {
      subtitle: "Khoá mẫu để bạn xem trang khoá học trông thế nào. Xoá hoặc đổi tên trong Quản trị → Bố cục.",
      area: "ky-nang",
      level: "Mới bắt đầu",
      order: 1,
      learn: [
        "Biết cách trang học hoạt động",
        "Thử nút đánh dấu đã học, bài tập và thẻ nhớ",
      ],
    },
  } as Record<string, { area: AreaKey; lang?: LangKey; medium?: Medium; grade?: number; order?: number; nameEn?: string; levelEn?: string; newSince?: string; subtitle: string; subtitleZh?: string; subtitleVi?: string; subtitleEs?: string; subtitleEn?: string; level: string; learn: string[]; learnZh?: string[]; learnEn?: string[] }>,
  // Tài khoản nhận tiền (trang thanh toán + mã QR). Chỉ cần khi freeMode = false.
  // bin: mã ngân hàng VietQR — MB 970422, Vietcombank 970436, Techcombank 970407, Agribank 970405, ACB 970416.
  bank: {
    bin: "970422",
    name: "Tên ngân hàng",
    account: "0000000000",
    holder: "NGUYEN VAN A", // viết HOA, không dấu, đúng tên chủ tài khoản
  },
};

/** Thứ tự khoá trong mảng: theo `order` nếu có, không thì theo số khoá. */
export const courseRank = (c: { slug: string; courseNo: number | null }) => SITE.courses[c.slug]?.order ?? c.courseNo ?? 9999;
export const byCourseRank = (a: { slug: string; courseNo: number | null }, b: { slug: string; courseNo: number | null }) => courseRank(a) - courseRank(b);

export const vnd = (n: number) => n.toLocaleString("vi-VN") + "đ";

export const fmtDate = (d: string | Date) =>
  new Date(d).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });

/** Ngôn ngữ học của khoá (khác tiếng Việt): bài mở bằng ngôn ngữ này, có nút xem bản tiếng Việt. */
export type Medium = "en" | "zh" | "es" | "vi";
export const MEDIUM_NAME: Record<Medium, string> = { en: "tiếng Anh", zh: "tiếng Trung", es: "tiếng Tây Ban Nha", vi: "tiếng Việt" };

/** Khoá trường học (mảng Phổ thông) mới nói chuyện thi cử. */
export const isSchoolCourse = (slug: string) => SITE.courses[slug]?.area === "pho-thong";
