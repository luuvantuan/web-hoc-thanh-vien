// Ảnh người thật cho các động tác trong khoá Gym & Yoga (khoá 25–28).
// Hiện phía trên hình vẽ minh hoạ (hình vẽ vẫn giữ vì có ghi chú nhịp thở, kỹ thuật).
// Nguồn: Unsplash, giấy phép Unsplash (dùng miễn phí). Chỉ thêm ảnh đã xem tận mắt đúng động tác.
// Phần lớn là bộ ảnh của Margaret Young (@wildsoulmagsyogi), cùng phòng tập, cùng trang phục.
const U = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=75`;

export const EXERCISE_PHOTOS: Record<string, string> = {
  "cau-mong": U("photo-1767611086180-6b1176976371"), // glute bridge, nhìn ngang
  "cho-up": U("photo-1767611115570-92e679b820ed"), // downward dog
  cay: U("photo-1767611133435-0c4bbe3fd06b"), // tree pose
  "ran-ho-mang": U("photo-1767611120006-2a05b0a8704c"), // cobra thấp
  "em-be": U("photo-1767611102585-baf80e9be291"), // child's pose
  nui: U("photo-1767611127093-8ed12ce7789d"), // mountain pose, nhìn ngang
  "ngoi-gap": U("photo-1767611119700-68b1249332c6"), // seated forward fold
  squat: U("photo-1662385930032-d9286e02325f"), // squat sâu không tạ
  "chong-day": U("photo-1758599878868-52cced2f8154"), // push-up, nhìn ngang
};

/** Chèn ảnh người thật ngay trước mỗi hình vẽ động tác có ảnh. */
export function withExercisePhotos(html: string): string {
  if (!html || !html.includes("/minh-hoa/gym/")) return html;
  return html.replace(
    /<img\b[^>]*?src="\/minh-hoa\/gym\/([a-z0-9-]+?)(?:-(?:en|zh|hant|es))?\.svg"[^>]*>/g,
    (tag, name: string) => {
      const src = EXERCISE_PHOTOS[name];
      if (!src) return tag;
      const alt = /alt="([^"]*)"/.exec(tag)?.[1] ?? "";
      return `<span class="ex-photo"><img src="${src}" alt="${alt}" loading="lazy" decoding="async"></span>${tag}`;
    },
  );
}
