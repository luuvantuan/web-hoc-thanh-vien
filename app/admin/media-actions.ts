"use server";
// Xoá ảnh trong Thư viện. Xoá hẳn khỏi kho nên trước đó kiểm xem ảnh còn được dùng ở đâu.
import { requireAdmin } from "@/lib/auth";
import { fetchAll } from "@/lib/fetch-all";
import { createAdminClient } from "@/lib/supabase/admin";

export async function deleteImage(url: string, force: boolean): Promise<{ used: string[] }> {
  await requireAdmin();
  const path = decodeURIComponent(String(url).split("/object/public/lesson-images/")[1] ?? "").split("?")[0];
  if (!path || path.includes("..")) throw new Error("Đường dẫn ảnh không hợp lệ");
  const name = path.split("/").pop()!;
  const admin = createAdminClient();

  if (!force) {
    const used: string[] = [];
    const posts = await fetchAll<{ title: string; content: string }>(admin, "posts", "title, content");
    used.push(...posts.filter((p) => p.content?.includes(name)).map((p) => `bài “${p.title}”`));
    const blog = await fetchAll<{ title: string; content: string; image: string | null; ml: unknown }>(admin, "blog_posts", "title, content, image, ml");
    used.push(...blog.filter((b) => JSON.stringify(b).includes(name)).map((b) => `blog “${b.title}”`));
    for (const [file, label] of [["layout.json", "bìa hoặc giới thiệu khoá"], ["edits.json", "phần sửa trên trang"]]) {
      const { data, error } = await admin.storage.from("site-edits").download(file);
      if (data) { if ((await data.text()).includes(name)) used.push(label); }
      // Không đọc được (khác với chưa có file) thì không dám xoá.
      else if (!/not.?found|404|400/i.test(`${error?.message} ${(error as { originalError?: { status?: number } } | null)?.originalError?.status ?? ""}`)) throw new Error("Chưa kiểm được ảnh đang dùng ở đâu, thử lại sau");
    }
    if (used.length) return { used: used.length > 5 ? [...used.slice(0, 5), `và ${used.length - 5} chỗ khác`] : used };
  }
  const { error } = await admin.storage.from("lesson-images").remove([path]);
  if (error) throw new Error(error.message);
  return { used: [] };
}
