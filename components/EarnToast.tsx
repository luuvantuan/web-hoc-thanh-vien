"use client";
import { useEffect, useRef, useState } from "react";
import { EARNED } from "@/lib/garden";

/** Thông báo nhỏ "+1 💧" mỗi khi học được thưởng cho vườn. */
export default function EarnToast() {
  const [msg, setMsg] = useState<{ w: number; f: number; k: number } | null>(null);
  const acc = useRef({ w: 0, f: 0 }), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail as { water: number; food: number };
      acc.current.w += d.water; acc.current.f += d.food;
      setMsg({ ...acc.current, k: Date.now() });
      clearTimeout(timer.current);
      timer.current = setTimeout(() => { acc.current = { w: 0, f: 0 }; setMsg(null); }, 2200);
    };
    window.addEventListener(EARNED, on);
    return () => window.removeEventListener(EARNED, on);
  }, []);
  if (!msg || location.pathname === "/vuon") return null;
  return (
    <a key={msg.k} href="/vuon" className="vg-toast">
      🌳 Vườn +{msg.w ? ` ${msg.w} 💧` : ""}{msg.f ? ` ${msg.f} 🌾` : ""}
    </a>
  );
}
