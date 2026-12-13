// Khung quản trị kiểu WordPress: menu bên trái, nội dung bên phải. Mỗi trang vẫn tự kiểm quyền admin.
import { requireAdmin } from "@/lib/auth";
import AdminMenu from "@/components/admin/AdminMenu";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="wp">
      <AdminMenu />
      <div className="wp-main">{children}</div>
    </div>
  );
}
