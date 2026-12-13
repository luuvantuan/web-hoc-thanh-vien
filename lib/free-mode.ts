// "Miễn phí toàn bộ" thật sự hay không: SITE.freeMode trong code chỉ là ý định; chữ trên trang theo dữ liệu.
// Còn bài đã đăng nào để "Chỉ thành viên" (admin bật ở /admin/bo-cuc) thì trang hiện chữ và bảng giá cho thành viên.
// Từng khoá, từng bài tự tính riêng (app/khoa, app/posts) theo is_free của bài.
import "server-only";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { SITE } from "@/lib/site";

const memberOnlyCount = unstable_cache(
  async () => {
    const { count, error } = await createAdminClient().from("posts").select("id", { count: "exact", head: true }).eq("published", true).eq("is_free", false);
    if (error) throw new Error(error.message);
    return count ?? 0;
  },
  ["member-only-count-v1"],
  { revalidate: 600, tags: ["posts"] },
);

/** true khi code để miễn phí và không còn bài đã đăng nào chỉ dành cho thành viên. Lỗi đọc thì theo code. */
export async function freeModeNow(): Promise<boolean> {
  if (!SITE.freeMode) return false;
  try { return (await memberOnlyCount()) === 0; } catch { return SITE.freeMode; }
}
