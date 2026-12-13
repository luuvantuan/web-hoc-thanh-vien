// Thư viện ảnh: mọi ảnh đã tải lên (bucket lesson-images, xếp theo năm/tháng). Tải thêm và chép link để chèn vào bài.
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import MediaLibrary from "@/components/admin/MediaLibrary";

export const metadata: Metadata = { title: "Thư viện ảnh" };

const MAX = 300;

export default async function ThuVien() {
  await requireAdmin();
  const storage = createAdminClient().storage.from("lesson-images");
  const files: { url: string; name: string; at: string }[] = [];
  let failed = false;
  // Thư mục không có id; tệp thì có. Đi từ mới tới cũ.
  async function walk(dir: string, depth: number) {
    const { data, error } = await storage.list(dir, { limit: 1000, sortBy: { column: "name", order: "desc" } });
    if (error) { failed = true; return; }
    for (const f of data ?? []) {
      if (files.length >= MAX) return;
      const path = dir ? `${dir}/${f.name}` : f.name;
      if (!f.id) { if (depth < 3) await walk(path, depth + 1); }
      else if (/\.(png|jpe?g|webp|gif)$/i.test(f.name)) files.push({ url: storage.getPublicUrl(path).data.publicUrl, name: f.name, at: f.created_at ?? "" });
    }
  }
  await walk("", 0);
  files.sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div className="wrap">
      <h1>Thư viện ảnh</h1>
      {failed && <p className="alert">Chưa đọc được hết kho ảnh, tải lại trang sau ít phút.</p>}
      <MediaLibrary files={files} />
    </div>
  );
}
