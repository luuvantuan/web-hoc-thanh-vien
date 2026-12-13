// Ảnh người thật làm bìa mặc định cho khoá học, theo mảng.
// Dùng khi admin chưa chọn ảnh bìa riêng cho khoá ở /admin/bo-cuc (ảnh admin chọn luôn được ưu tiên).
// Nguồn: Unsplash, giấy phép Unsplash License (dùng miễn phí cho mục đích thương mại, không bắt buộc ghi tên).
// Trang gốc của từng ảnh ghi ở trường `page` để tra lại khi cần.
const u = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=70`;

export const AREA_PHOTOS: Record<string, { image: string; page: string; note: string }> = {
  "pho-thong": { image: u("photo-1636202339022-7d67f7447e3a"), page: "https://unsplash.com/photos/hXLkFpvKRys", note: "Lớp học (Mario Heller)" },
  "tu-duy-ky-nang-song": { image: u("photo-1520569495996-b5e1219cb625"), page: "https://unsplash.com/photos/AZvGpBp925o", note: "Bạn trẻ ghi chép bên sách" },
  "ngoai-ngu": { image: u("photo-1522202176988-66273c2fd55f"), page: "https://unsplash.com/photos/g1Kr4Ozfoac", note: "Nhóm bạn học cùng nhau" },
  marketing: { image: u("photo-1764162051296-63c5cddf6ba6"), page: "https://unsplash.com/photos/5MRJkV_la-w", note: "Quay video bằng điện thoại" },
  "duong-sinh": { image: u("photo-1757138100328-c246b5795aa3"), page: "https://unsplash.com/photos/NlpGEsjyu88", note: "Tập thái cực quyền trong công viên" },
  "gym-yoga": { image: u("photo-1575052814086-f385e2e2ad1b"), page: "https://unsplash.com/photos/nqUHQkuVj3c", note: "Tập yoga" },
  "thien-vipassana": { image: u("photo-1697274834392-04ff3b76ef20"), page: "https://unsplash.com/photos/4C3ehiXiOVI", note: "Ngồi thiền" },
};
