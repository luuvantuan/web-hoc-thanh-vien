"use client";
// Chạy ngầm trên mọi trang: khi đã đăng nhập, đồng bộ thẻ nhớ với tài khoản
// lúc mở trang, lúc quay lại tab và vài giây sau mỗi lần thay đổi.
import { useEffect } from "react";
import { CHANGED, SYNCED, loadCards, loadTombs, writeSynced } from "@/lib/srs";
import { loadDecks, writeSyncedDecks } from "@/lib/my-decks";

export const SYNC_NOW = "the-nho:sync-now";
export const SYNC_STATE = "the-nho:sync-state";
export type SyncState = { at: number; ok: boolean; msg: string };

let busy = false, again = false;

export async function syncNow(): Promise<SyncState> {
  if (busy) { again = true; return readState(); }
  // Chưa đăng nhập (không có cookie phiên Supabase) thì khỏi gọi server.
  if (!/sb-[^=]*-auth-token/.test(document.cookie)) {
    const st = { at: 0, ok: false, msg: "Đăng nhập để đồng bộ giữa các máy" };
    localStorage.setItem(SYNC_STATE, JSON.stringify(st));
    window.dispatchEvent(new Event(SYNC_STATE));
    return st;
  }
  busy = true;
  let st: SyncState;
  try {
    const snap = { v: 2, decks: loadDecks(), cards: loadCards(), del: loadTombs() };
    const r = await fetch("/api/the-nho", { method: "POST", body: JSON.stringify(snap), headers: { "content-type": "application/json" } });
    if (r.status === 401) st = { at: Date.now(), ok: false, msg: "Đăng nhập để đồng bộ giữa các máy" };
    else if (!r.ok) st = { at: Date.now(), ok: false, msg: (await r.json().catch(() => ({}))).error ?? "Lỗi đồng bộ" };
    else {
      const m = await r.json();
      // Nếu trong lúc chờ máy này vừa sửa thêm thì giữ lại, lần sau đồng bộ tiếp.
      if (JSON.stringify({ c: loadCards(), d: loadDecks() }) === JSON.stringify({ c: snap.cards, d: snap.decks })) {
        writeSynced(m.cards, m.del);
        writeSyncedDecks(m.decks);
        window.dispatchEvent(new Event(SYNCED));
      } else again = true;
      st = { at: Date.now(), ok: true, msg: "Đã đồng bộ" };
    }
  } catch {
    st = { at: Date.now(), ok: false, msg: "Mất mạng – sẽ đồng bộ khi có mạng" };
  }
  busy = false;
  localStorage.setItem(SYNC_STATE, JSON.stringify(st));
  window.dispatchEvent(new Event(SYNC_STATE));
  if (again) { again = false; setTimeout(syncNow, 1500); }
  return st;
}

export function readState(): SyncState {
  try { return JSON.parse(localStorage.getItem(SYNC_STATE) ?? "null") ?? { at: 0, ok: false, msg: "" }; }
  catch { return { at: 0, ok: false, msg: "" }; }
}

export default function DeckSync() {
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const later = () => { clearTimeout(t); t = setTimeout(syncNow, 3000); };
    const vis = () => { if (document.visibilityState === "visible") syncNow(); };
    const now = () => syncNow();
    syncNow();
    window.addEventListener(CHANGED, later);
    window.addEventListener(SYNC_NOW, now);
    window.addEventListener("online", now);
    document.addEventListener("visibilitychange", vis);
    return () => {
      clearTimeout(t);
      window.removeEventListener(CHANGED, later);
      window.removeEventListener(SYNC_NOW, now);
      window.removeEventListener("online", now);
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);
  return null;
}
