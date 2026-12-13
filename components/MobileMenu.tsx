"use client";
// Trên điện thoại: gom các liên kết đầu trang vào nút ☰; trên máy tính hiện thành hàng ngang như cũ.
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export default function MobileMenu({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("click", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="menu" ref={ref}>
      <button type="button" className="menu-btn" aria-expanded={open} aria-controls="site-nav" aria-label={open ? "Đóng menu" : "Mở menu"}
        onClick={() => setOpen((o) => !o)}>
        {open ? "✕" : "☰"}
      </button>
      <nav id="site-nav" className={open ? "open" : undefined}
        onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }}>
        {children}
      </nav>
    </div>
  );
}
