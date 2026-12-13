"use client";
// Ngôn ngữ đang chọn bằng nút chuyển ngữ đa ngôn ngữ (MlSwitch đặt :root[data-ml]). Không có nút → null.
import { useSyncExternalStore } from "react";
import type { MlLang } from "@/lib/ml";

function subscribe(cb: () => void) {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-ml"] });
  return () => o.disconnect();
}
const get = () => (document.documentElement.dataset.ml as MlLang | undefined) ?? null;

export function useMlLang(): MlLang | null {
  return useSyncExternalStore(subscribe, get, () => null);
}
