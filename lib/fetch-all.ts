import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSession } from "@/lib/auth";
// Supabase (PostgREST) trả tối đa 1000 dòng mỗi lần. Từ khi web có hơn 1000 bài,
// một lệnh select thường bị cắt mất phần sau → bài "không tìm thấy", thiếu trong danh sách.
// Hàm này lấy lần lượt từng trang 1000 dòng cho tới hết.
const PAGE = 1000;

type Client = { from: (table: string) => any };

export async function fetchAll<T = any>(
  supabase: Client,
  table: string,
  cols = "*",
  order: { column: string; ascending?: boolean } = { column: "slug" },
): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select(cols)
      .order(order.column, { ascending: order.ascending ?? true })
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`fetchAll ${table}: ${error.message}`);
    out.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGE) return out;
  }
}

/** Danh sách bài (không có nội dung) — đủ mọi bài, không bị cắt ở 1000.
 *  Danh sách giống nhau với mọi người (view post_list chỉ có bài đã đăng) nên được lưu đệm 10 phút
 *  thay vì mỗi lượt xem trang lại tải hơn 1000 dòng từ Supabase. Sửa bài trong trang quản trị sẽ làm mới ngay (tag "posts"). */
const cachedPostList = unstable_cache(
  async () => fetchAll(createAdminClient(), "post_list", "*"),
  ["post-list-v1"],
  { revalidate: 600, tags: ["posts"] },
);
// Trang gọi kèm client của người xem: admin thấy thêm bài nháp (published = false) để dựng khoá rồi mới đăng.
// Gọi không kèm client (sitemap, metadata, fanpage) luôn chỉ có bài đã đăng.
export const fetchPostList = async <T = any>(supabase?: Client, _cols = "*"): Promise<T[]> => {
  if (supabase) {
    const { profile, supabase: mine } = await getSession();
    if (profile?.is_admin) {
      const rows = await fetchAll(mine, "posts", "id, slug, title, excerpt, is_free, created_at, video_url, published");
      return rows.map(({ video_url, ...r }) => ({ ...r, has_video: !!video_url })) as T[];
    }
  }
  return (await cachedPostList()) as T[];
};
