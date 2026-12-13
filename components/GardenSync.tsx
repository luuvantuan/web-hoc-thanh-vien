"use client";
// Chạy ngầm: khi đã đăng nhập, đồng bộ Vườn học tập với tài khoản (mở trang, quay lại tab, vài giây sau mỗi thay đổi).
import { useEffect } from "react";
import { GARDEN_CHANGED, creditPaid, loadGarden, saveGarden, rawGarden, writeSyncedGarden, validGarden } from "@/lib/garden";

let busy = false, again = false;
const DONE = "vuon:synced-once";

// Kim cương đã mua: cộng vào vườn sau khi đồng bộ xong.
async function credit() {
  const r = await fetch("/api/kim-cuong", { cache: "no-store" });
  if (!r.ok) return;
  const { uid, total } = await r.json();
  const g = loadGarden();
  const next = creditPaid(g, uid, total);
  if (next !== g) saveGarden(next);
}

async function sync() {
  if (!/sb-[^=]*-auth-token/.test(document.cookie)) return;
  if (busy) { again = true; return; }
  busy = true;
  try {
    const sent = rawGarden();
    const first = !localStorage.getItem(DONE);
    const r = await fetch(`/api/vuon${first ? "?first=1" : ""}`, { method: "POST", body: sent ?? "null", headers: { "content-type": "application/json" } });
    if (r.ok) {
      const g = await r.json();
      localStorage.setItem(DONE, "1"); // máy chủ đã gộp xong lần đầu — các lần sau không gộp lại nữa
      // Chỉ nhận về khi trong lúc chờ máy này không sửa gì thêm; nếu có sửa thì đồng bộ lại.
      if (rawGarden() !== sent) again = true;
      else {
        if (validGarden(g) && JSON.stringify(g) !== sent) writeSyncedGarden(g);
        await credit();
      }
    }
  } catch { /* mất mạng: lần sau */ }
  busy = false;
  if (again) { again = false; setTimeout(sync, 1500); }
}

export default function GardenSync() {
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const later = () => { clearTimeout(t); t = setTimeout(sync, 4000); };
    const vis = () => { if (document.visibilityState === "visible") sync(); };
    sync();
    window.addEventListener(GARDEN_CHANGED, later);
    window.addEventListener("online", sync);
    document.addEventListener("visibilitychange", vis);
    return () => {
      clearTimeout(t);
      window.removeEventListener(GARDEN_CHANGED, later);
      window.removeEventListener("online", sync);
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);
  return null;
}
