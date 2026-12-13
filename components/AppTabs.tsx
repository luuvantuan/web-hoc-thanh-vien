"use client";
// Thanh menu dưới màn hình điện thoại (kiểu app). Chỉ hiện trên màn hình hẹp; máy tính vẫn dùng thanh trên.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { M } from "@/components/Ml";
import type { Tx } from "@/lib/ml";

const TABS: { href: string; icon: string; label: Tx; match: (p: string) => boolean }[] = [
  { href: "/", icon: "🏠", label: { vi: "Trang chủ", en: "Home", zh: "首页", es: "Inicio" }, match: (p) => p === "/" },
  { href: "/posts", icon: "📚", label: { vi: "Khoá học", en: "Courses", zh: "课程", es: "Cursos" }, match: (p) => /^\/(posts|khoa|mang)(\/|$)/.test(p) },
  { href: "/bai-tap", icon: "✍️", label: { vi: "Bài tập", en: "Practice", zh: "练习", es: "Práctica" }, match: (p) => p.startsWith("/bai-tap") },
  { href: "/on-tap", icon: "🃏", label: { vi: "Ôn tập", en: "Review", zh: "复习", es: "Repaso" }, match: (p) => p.startsWith("/on-tap") },
  { href: "/vuon", icon: "🌳", label: { vi: "Vườn", en: "Garden", zh: "花园", es: "Jardín" }, match: (p) => p.startsWith("/vuon") },
];

export default function AppTabs() {
  const path = usePathname() ?? "/";
  if (path.startsWith("/admin")) return null;
  return (
    <nav className="app-tabs" aria-label="Menu chính">
      {TABS.map((t) => {
        const on = t.match(path);
        return (
          <Link key={t.href} href={t.href} className={on ? "on" : undefined} aria-current={on ? "page" : undefined}>
            <span className="tab-ic" aria-hidden>{t.icon}</span>
            <span className="tab-lb"><M f={t.label} /></span>
          </Link>
        );
      })}
    </nav>
  );
}
