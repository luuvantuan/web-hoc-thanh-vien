// Thông tin riêng của chủ trang: tên, mã đo lường, nút chat, câu giới thiệu blog.
// Sửa file này và lib/site.ts là có web của bạn. File không import gì để dùng được cả ở trình duyệt.
export const OWNER = {
  /** Họ tên đầy đủ: tác giả bài blog, người sáng lập trong dữ liệu Google. */
  name: "Nguyễn Văn A",
  /** Tên gọi ngắn trong câu: "Người soạn: A", "Chat với A". */
  short: "A",
  /** Tên gọi ngắn không dấu (bản tiếng Anh). */
  shortAscii: "A",
  /** Trang cá nhân của bạn (khác trang học). Để trống "" nếu chưa có. */
  url: "",
  /** Tên khác để Google nhận ra trang và người. */
  siteAltNames: ["Hoc cung A"],
  personAltNames: [] as string[],
  /** Google Tag Manager, dạng GTM-XXXXXXX. Để trống "" thì không gắn. */
  gtmId: "",
  /** Nút chat Messenger nổi góc phải dưới, dạng https://m.me/<trang-cua-ban>. Để trống "" thì ẩn nút. */
  messenger: "",
  keywords: ["Học cùng A", "học online", "khoá học"],
  /** Dòng ký tên và hashtag cuối bài tự đăng fanpage (nếu bật). */
  fbSignature: "— Nguyễn Văn A",
  fbHashtags: "#hoccunga",
  /** Câu dưới tiêu đề trang /blog. */
  blogSub: {
    vi: "Ghi chép về tự học mỗi ngày.",
    en: "Notes on learning every day.",
    zh: "每天自学的笔记。",
    es: "Notas sobre aprender cada día.",
  },
};
