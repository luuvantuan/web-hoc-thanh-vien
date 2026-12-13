"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", icon: "🏠", label: "Tổng quan" },
  { href: "/admin/bo-cuc", icon: "🧩", label: "Khoá học" },
  { href: "/admin/bai-hoc", icon: "📄", label: "Bài học", also: "/admin/posts" },
  { href: "/admin/blog", icon: "✏️", label: "Blog" },
  { href: "/admin/thu-vien", icon: "🖼", label: "Thư viện ảnh" },
  { href: "/admin/giao-dien", icon: "🎨", label: "Giao diện" },
  { href: "/admin/thanh-vien", icon: "👥", label: "Thành viên" },
  { href: "/admin/don-hang", icon: "💳", label: "Đơn hàng" },
];

export default function AdminMenu() {
  const path = usePathname();
  const on = (p: string) => (p === "/admin" ? path === p : path === p || path.startsWith(`${p}/`));
  return (
    <nav className="wp-menu" aria-label="Menu quản trị" data-site-editor="">
      {ITEMS.map((i) => (
        <Link key={i.href} href={i.href} className={on(i.href) || (i.also && on(i.also)) ? "on" : ""}>
          <span aria-hidden="true">{i.icon}</span> {i.label}
        </Link>
      ))}
      <Link href="/" className="wp-view"><span aria-hidden="true">↗</span> Xem trang web</Link>
    </nav>
  );
}
