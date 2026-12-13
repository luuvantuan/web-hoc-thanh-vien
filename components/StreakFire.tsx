"use client";
// 🔥 trên thanh đầu trang: số ngày học liên tiếp. Bấm vào → các mốc chuỗi (3, 7, 10, 30, 100…) và nhận thưởng.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  claimFire, curStreak, EARNED, FIRE, fireClaimed, fireReached, fireReady, GARDEN_CHANGED, GARDEN_SYNCED,
  loadGarden, rewardOf, saveGarden, studiedToday, type Garden,
} from "@/lib/garden";

export default function StreakFire() {
  const [g, setG] = useState<Garden | null>(null);
  const [open, setOpen] = useState(false);
  const [got, setGot] = useState("");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = () => setG(loadGarden());
    load();
    const evs = [EARNED, GARDEN_SYNCED, GARDEN_CHANGED, "storage"];
    evs.forEach((e) => window.addEventListener(e, load));
    const t = setInterval(load, 60_000);
    return () => { evs.forEach((e) => window.removeEventListener(e, load)); clearInterval(t); };
  }, []);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("click", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  if (!g) return null;

  const n = curStreak(g), lit = studiedToday(g), ready = fireReady(g);
  const next = FIRE.find((x) => !fireReached(g, x.d));

  function take(d: number) {
    const cur = loadGarden();
    const nx = claimFire(cur, d);
    if (nx === cur) return;
    saveGarden(nx); setG(nx);
    setGot(`Đã nhận thưởng mốc ${d} ngày: ${rewardOf(FIRE.find((x) => x.d === d)!.r)}`);
  }

  return (
    <div className="sf" ref={box}>
      <button type="button" className={`sf-btn${lit ? " lit" : ""}`} onClick={() => { setOpen(!open); setGot(""); }}
        aria-label={`Chuỗi ${n} ngày học liên tiếp`} aria-expanded={open} title={lit ? "Hôm nay đã học" : "Học hôm nay để giữ lửa"}>
        <span className="sf-fire">🔥</span><b>{n}</b>
        {ready > 0 && <span className="sf-dot" aria-label={`${ready} phần thưởng chờ nhận`}>{ready}</span>}
      </button>
      {open && (
        <div className="sf-pop card" role="dialog" aria-label="Chuỗi ngày học">
          <div className="sf-head">
            <span className={`sf-big${lit ? " lit" : ""}`}>🔥</span>
            <div>
              <b>{n} ngày học liên tiếp</b>
              <div className="small muted">
                {lit ? "Hôm nay em đã học rồi — giỏi lắm!" : n > 0 ? "Hôm nay chưa học: ôn vài thẻ hoặc làm một câu để giữ lửa nhé!" : "Ôn thẻ hoặc làm bài tập hôm nay để bắt đầu chuỗi."}
                {(g.streak.best ?? 0) > 0 && <> · Kỉ lục: {g.streak.best} ngày</>}
              </div>
            </div>
          </div>
          {next && (
            <div className="sf-next small">
              Mốc tiếp theo: <b>{next.d} ngày</b> — còn {next.d - n} ngày
              <div className="vg-track"><i style={{ width: `${Math.min(100, (n / next.d) * 100)}%` }} /></div>
            </div>
          )}
          {got && <p className="sf-got small">🎉 {got}</p>}
          <ol className="sf-list">
            {FIRE.map((x) => {
              const ok = fireReached(g, x.d), done = fireClaimed(g, x.d);
              return (
                <li key={x.d} className={done ? "done" : ok ? "ok" : ""}>
                  <span className="sf-d">🔥 {x.d}</span>
                  <span className="sf-r small">{rewardOf(x.r)}</span>
                  {done ? <span className="vg-ok small">✓ Đã nhận</span>
                    : ok ? <button type="button" className="btn small" onClick={() => take(x.d)}>Nhận</button>
                    : <span className="small muted">🔒</span>}
                </li>
              );
            })}
          </ol>
          <p className="small muted">Ngày nào ôn thẻ nhớ hoặc làm bài tập là được tính. Phần thưởng cộng vào <Link href="/vuon" onClick={() => setOpen(false)}>🌳 Vườn</Link>.</p>
        </div>
      )}
    </div>
  );
}
