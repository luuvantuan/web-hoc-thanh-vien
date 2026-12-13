"use client";
// Ghi lại bài vừa mở, để trang chủ hiện "Đọc tiếp".
import { useEffect } from "react";
import { addVisit } from "@/lib/hoc-gan-day";

export default function LessonVisit({ slug }: { slug: string }) {
  useEffect(() => { addVisit(slug); }, [slug]);
  return null;
}
