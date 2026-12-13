"use client";
// Chạy ngầm: khi đã đăng nhập, đồng bộ các bài "đã học xong" với tài khoản (mở trang, quay lại tab, vài giây sau mỗi thay đổi).
import { useEffect } from "react";
import { DONE_CHANGED, cleanDone, loadDone, mergeDone, writeDone } from "@/lib/da-hoc";

let busy = false, again = false;

async function sync() {
  if (!/sb-[^=]*-auth-token/.test(document.cookie)) return;
  if (busy) { again = true; return; }
  busy = true;
  try {
    const sent = loadDone();
    const r = await fetch("/api/da-hoc", { method: "POST", body: JSON.stringify(sent), headers: { "content-type": "application/json" } });
    if (r.ok) {
      const merged = mergeDone(loadDone(), cleanDone(await r.json()));
      if (JSON.stringify(merged) !== JSON.stringify(loadDone())) writeDone(merged);
    }
  } catch { /* mất mạng: lần sau */ }
  busy = false;
  if (again) { again = false; setTimeout(sync, 1500); }
}

export default function DoneSync() {
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    // Chỉ đồng bộ khi chính người học đổi dấu (writeDone từ đồng bộ cũng phát sự kiện, nhưng gửi lại bản đã gộp là vô hại).
    const later = () => { clearTimeout(t); t = setTimeout(sync, 2500); };
    const vis = () => { if (document.visibilityState === "visible") sync(); };
    sync();
    window.addEventListener(DONE_CHANGED, later);
    window.addEventListener("online", sync);
    document.addEventListener("visibilitychange", vis);
    return () => {
      clearTimeout(t);
      window.removeEventListener(DONE_CHANGED, later);
      window.removeEventListener("online", sync);
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);
  return null;
}
