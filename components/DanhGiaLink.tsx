"use client";
// Nút vào trang tự đánh giá. Nếu đã làm, nhắc số bài còn cần học theo lộ trình (đọc từ máy người học).
import Link from "next/link";
import { useEffect, useState } from "react";

export default function DanhGiaLink({ course, className = "btn ghost" }: { course: string; className?: string }) {
  const [todo, setTodo] = useState<number | null>(null);
  useEffect(() => {
    try {
      const r = JSON.parse(localStorage.getItem(`danh-gia:v1:${course}`) ?? "null");
      if (r?.plan) setTodo(r.plan.filter((p: { status: string }) => p.status !== "vung").length);
    } catch {}
  }, [course]);
  return (
    <Link href={`/danh-gia/${course}`} className={className}>
      {todo === null ? "🧭 Tự đánh giá đầu vào" : todo === 0 ? "🗺️ Lộ trình: đã vững hết" : `🗺️ Lộ trình của bạn: còn ${todo} bài`}
    </Link>
  );
}
