"use client";
import { useEffect, useState } from "react";
import {
  adopt, feed, harvest, loadGarden, mood, nextStage, PET_STAGES, petStage, PETS, saveGarden, stageOf, STAGES,
  thirstyTree, tick, waterTree, EARNED, GARDEN_SYNCED, GARDEN_CHANGED, questsOf, progressOf, claim, rewardText, BONUS,
  SHOP, buy, equip, allPets, switchPet, releasePet, inUse, decor, today, curStreak, SEEDS, BGS, TABS, canBuy, ACHS, claimAch, type Garden, type PetKind, type Seed,
} from "@/lib/garden";

function Tree({ xp, fruits, dry, anim, pot: potV = "#D9825B", fence, butterfly, seed = SEEDS["seed-orange"] }: { xp: number; fruits: number; dry: boolean; anim: boolean; pot?: string; fence?: boolean; butterfly?: boolean; seed?: Seed }) {
  const s = stageOf(xp);
  const leaf = dry ? "#B9C26A" : seed.leaf, leaf2 = dry ? "#A3AE55" : seed.leaf2, trunk = seed.trunk ?? "#8B5A2B";
  const pot = potV === "rainbow" ? "url(#vg-pot-rainbow)" : potV === "diamond" ? "url(#vg-pot-diamond)" : potV;
  const h = [0, 14, 30, 48, 64, 70, 72][s];           // chiều cao thân
  const r = [0, 0, 16, 24, 34, 38, 40][s];            // bán kính tán
  const top = 150 - h;
  const fruitPos = [[-22, -6], [18, -14], [-6, 14], [28, 10], [-30, 16], [6, -26], [-14, -24], [24, -30]];
  const flowerPos = [[-20, -10], [14, -20], [0, 12], [26, 6], [-28, 14], [-8, -28]];
  return (
    <svg viewBox="0 0 200 200" className={`vg-tree${anim ? " splash" : ""}${seed.glow ? " glow" : ""}`} aria-label={`Cây: ${STAGES[s].name}`}>
      <defs>
        <linearGradient id="vg-pot-rainbow" x1="0" x2="1"><stop offset="0" stopColor="#FF6B6B" /><stop offset=".25" stopColor="#FFD93D" /><stop offset=".5" stopColor="#6BCB77" /><stop offset=".75" stopColor="#4D96FF" /><stop offset="1" stopColor="#B983FF" /></linearGradient>
        <linearGradient id="vg-pot-diamond" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E0F7FF" /><stop offset=".35" stopColor="#9EE6FF" /><stop offset=".5" stopColor="#FFFFFF" /><stop offset=".7" stopColor="#7FD3F7" /><stop offset="1" stopColor="#C9B6FF" /></linearGradient>
      </defs>
      <ellipse cx="100" cy="178" rx="80" ry="14" fill="#8BC34A" opacity=".35" />
      {fence && (
        <g stroke="#2d2a26" strokeWidth="2.5" strokeLinejoin="round" fill="#E3B47C">
          <path d="M8 160 h48 M8 174 h48 M144 160 h48 M144 174 h48" fill="none" stroke="#B8732C" strokeWidth="5" />
          {[12, 30, 48, 152, 170, 188].map((x) => <path key={x} d={`M${x - 6} 186 v-36 l6 -8 l6 8 v36z`} />)}
        </g>
      )}
      <path d="M60 150 h80 l-8 34 q-2 6 -8 6 h-48 q-6 0 -8 -6z" fill={pot} stroke="#2d2a26" strokeWidth="3" strokeLinejoin="round" />
      <rect x="54" y="142" width="92" height="12" rx="4" fill={pot} stroke="#2d2a26" strokeWidth="3" />
      <rect x="54" y="142" width="92" height="12" rx="4" fill="#fff" opacity=".25" />
      <ellipse cx="100" cy="146" rx="40" ry="4" fill="#6B4226" />
      {s === 0 && <ellipse cx="100" cy="143" rx="7" ry="5" fill="#A0703A" stroke="#2d2a26" strokeWidth="2.5" />}
      {s === 1 && (
        <g stroke="#2d2a26" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M100 146 v-14" fill="none" stroke={leaf2} strokeWidth="4" />
          <path d="M100 134 q-14 -10 -18 -2 q6 8 18 2z" fill={leaf} /><path d="M100 134 q14 -10 18 -2 q-6 8 -18 2z" fill={leaf} />
        </g>
      )}
      {s >= 2 && (
        <g stroke="#2d2a26" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          <path d={`M${100 - 3 - s} 146 L${100 - 2} ${top} L${100 + 2} ${top} L${100 + 3 + s} 146 z`} fill={trunk} />
          {s >= 3 && <path d={`M100 ${top + h * 0.45} l${-r * 0.5} ${-r * 0.4} M100 ${top + h * 0.35} l${r * 0.5} ${-r * 0.45}`} fill="none" stroke={trunk} strokeWidth="4" />}
          <circle cx={100 - r * 0.6} cy={top + 4} r={r * 0.7} fill={leaf2} />
          <circle cx={100 + r * 0.6} cy={top + 2} r={r * 0.72} fill={leaf2} />
          <circle cx="100" cy={top - r * 0.35} r={r} fill={leaf} />
          <path d={`M${100 - r * 0.5} ${top - r * 0.7} q${r * 0.3} ${-r * 0.25} ${r * 0.6} ${-r * 0.1}`} fill="none" stroke="#fff" strokeWidth="3" opacity=".5" />
          {s === 5 && flowerPos.map(([dx, dy], i) => (
            <g key={i} transform={`translate(${100 + dx} ${top - r * 0.35 + dy})`} strokeWidth="1.5">
              {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 4} cy={Math.sin((a * Math.PI) / 180) * 4} r="3.4" fill={seed.flower} />)}
              <circle r="2.6" fill="#FFD54F" />
            </g>
          ))}
          {s === 6 && fruitPos.slice(0, fruits).map(([dx, dy], i) => (
            <g key={i} transform={`translate(${100 + dx} ${top - r * 0.35 + dy})`} strokeWidth="2.5" className="vg-fruit">
              <circle r="7.5" fill={seed.fruit} /><path d="M0 -7 q3 -5 7 -4" fill="none" stroke="#3FA34D" strokeWidth="2.5" />
              <circle cx="-2.5" cy="-2.5" r="1.8" fill="#fff" stroke="none" opacity=".7" />
            </g>
          ))}
        </g>
      )}
      {butterfly && <g className="vg-bfly"><text x="0" y="0" fontSize="20">🦋</text></g>}
      {potV === "diamond" && <g className="vg-sparkle"><text x="62" y="170" fontSize="10">✨</text><text x="128" y="160" fontSize="9">✨</text></g>}
      {anim && <g className="vg-drops">{[80, 100, 120].map((x, i) => <path key={x} d={`M${x} ${60 + i * 8} q-4 7 0 9 q4 -2 0 -9z`} fill="#5DADE2" />)}</g>}
    </svg>
  );
}

/** Khung cảnh có phông nền đã chọn. */
function Scene({ bg, children, className = "" }: { bg?: string; children: React.ReactNode; className?: string }) {
  const b = BGS[bg ?? "bg-sky"] ?? BGS["bg-sky"];
  return (
    <div className={`vg-scene${b.dark ? " dark" : ""} ${className}`} style={{ background: b.sky }}>
      <span className="vg-scene-deco" aria-hidden="true">{b.deco}</span>
      {children}
    </div>
  );
}
const furStyle = (v?: string) => (!v || ["gold", "rainbow", "galaxy"].includes(v) ? undefined : v);

function Bar({ label, v, color }: { label: string; v: number; color: string }) {
  return (
    <div className="vg-bar"><span>{label}</span><div><i style={{ width: `${Math.round(v)}%`, background: v < 25 ? "#E94B3C" : color }} /></div><b>{Math.round(v)}%</b></div>
  );
}

const fmtAge = (ms: number) => {
  const d = Math.floor(ms / 86_400_000), h = Math.floor((ms % 86_400_000) / 3_600_000);
  return d ? `${d} ngày ${h} giờ` : `${h} giờ ${Math.floor((ms % 3_600_000) / 60_000)} phút`;
};

export default function GardenGame() {
  const [g, setG] = useState<Garden | null>(null);
  const [anim, setAnim] = useState("");
  const [kind, setKind] = useState<PetKind>("cat");
  const [name, setName] = useState("");
  const [tab, setTab] = useState(0);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const load = () => setG(tick(loadGarden()));
    load();
    const t = setInterval(load, 30_000);
    window.addEventListener(EARNED, load);
    window.addEventListener(GARDEN_SYNCED, load);
    window.addEventListener(GARDEN_CHANGED, load); // vd nhận thưởng 🔥 ở thanh đầu trang
    window.addEventListener("storage", load);
    return () => { clearInterval(t); window.removeEventListener(EARNED, load); window.removeEventListener(GARDEN_SYNCED, load); window.removeEventListener(GARDEN_CHANGED, load); window.removeEventListener("storage", load); };
  }, []);
  if (!g) return null;

  const act = (next: Garden, a = "") => { saveGarden(next); setG(next); if (a) { setAnim(a); setTimeout(() => setAnim(""), 900); } };
  const s = stageOf(g.tree.xp), nx = nextStage(g.tree.xp), dry = thirstyTree(g);
  const p = g.pet, m = p && mood(p), ps = p ? petStage(p.growMs) : 0;
  const nextPet = PET_STAGES[ps + 1];
  const pets = allPets(g), others = g.zoo ?? [];
  const sadPet = (x: { hunger: number; thirst: number }) => x.hunger < 25 || x.thirst < 25;

  return (
    <div className="vg">
      <div className="vg-wallet">
        <span title="Nước: ôn thẻ, làm bài tập">💧 <b>{g.water}</b> nước</span>
        <span title="Thức ăn: làm đúng bài tập">🌾 <b>{g.food}</b> thức ăn</span>
        <span title="Quả ngọt hái từ cây">🍊 <b>{g.fruit}</b> quả ngọt</span>
        <span className="vg-gem" title="Kim cương: nhận từ thành tích, dùng mua đồ VIP">💎 <b>{g.gem ?? 0}</b> kim cương</span>
      </div>
      <p className="small muted vg-earn">Hết nước, hết thức ăn? <a href="/on-tap">Ôn thẻ nhớ</a> hoặc <a href="/bai-tap">làm bài tập</a> để kiếm thêm.</p>


      <section className="card vg-card vg-quests">
        <h2>🎯 Nhiệm vụ hôm nay{curStreak(g) > 0 ? <span className="vg-streak">🔥 {curStreak(g)} ngày liền</span> : null}</h2>
        {questsOf().map((q) => {
          const pr = progressOf(g, q), done = g.daily?.day === today() && g.daily.claimed.includes(q.id);
          return (
            <div key={q.id} className={`vg-q${done ? " done" : ""}`}>
              <div><b>{q.text}</b> <span className="small muted">— thưởng {rewardText(q.reward)}</span>
                <div className="vg-track"><i style={{ width: `${(pr / q.need) * 100}%` }} /></div></div>
              {done ? <span className="vg-ok">✓ Đã nhận</span>
                : <button className="btn small" disabled={pr < q.need} onClick={() => act(claim(g, q), "claim")}>{pr < q.need ? `${pr}/${q.need}` : "Nhận thưởng"}</button>}
            </div>
          );
        })}
        <p className="small muted">Xong cả 3 nhiệm vụ: thưởng thêm {BONUS.fruit} 🍊 và giữ chuỗi ngày học 🔥.{g.daily?.day === today() && g.daily.bonus ? " Hôm nay em đã hoàn thành hết — giỏi lắm! 🎉" : ""}</p>
      </section>

      <section className="card vg-card">
        <h2>🌱 Cây của em — {STAGES[s].name}</h2>
        <Scene bg={g.use.bg}>
          <Tree xp={g.tree.xp} fruits={g.tree.fruits} dry={dry} anim={anim === "water"} pot={decor(g.use.pot)?.value} fence={g.use.fence} butterfly={g.use.butterfly} seed={SEEDS[g.use.seed ?? ""]} />
          {/* Bé mèo tam thể luôn ngồi cạnh cây trong vườn của mọi người */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="vg-calico" src="/minh-hoa/vuon/meo-tam-the.svg" alt="Mèo tam thể" title="Mèo tam thể" />
        </Scene>
        {dry && <p className="vg-warn">Cây hơi héo vì 2 ngày chưa được tưới — tưới nước để cây xanh lại nhé!</p>}
        <div className="vg-progress">
          {nx ? <>Còn <b>{nx.xp - g.tree.xp}</b> lần tưới nữa để tới “{nx.name}”.
            <div className="vg-track"><i style={{ width: `${((g.tree.xp - STAGES[s].xp) / (nx.xp - STAGES[s].xp)) * 100}%` }} /></div></>
            : <>Cây đã trưởng thành! Cứ tưới <b>12</b> lần là cây ra thêm 1 quả ngọt (tối đa 8 quả trên cây). Đã hái tổng cộng {g.tree.harvested} quả.</>}
        </div>
        <div className="vg-actions">
          <button className="btn" disabled={g.water < 1} onClick={() => act(waterTree(g, 1), "water")}>💧 Tưới 1</button>
          <button className="btn ghost" disabled={g.water < 2} onClick={() => act(waterTree(g, Math.min(10, g.water)), "water")}>💧 Tưới {Math.min(10, g.water)}</button>
          {g.tree.fruits > 0 && <button className="btn vg-harvest" onClick={() => act(harvest(g), "harvest")}>🧺 Hái {g.tree.fruits} quả</button>}
        </div>
      </section>

      <section className="card vg-card">
        {p && (
          <div className="vg-zoo" aria-label="Các bạn thú của em">
            {pets.map((x) => (
              <button key={x.born} type="button" className={`vg-zoo-pet${x === p && !adding ? " on" : ""}`} title={`${x.name} — ${PET_STAGES[petStage(x.growMs)].name}`}
                onClick={() => { setAdding(false); if (x !== p) act(switchPet(g, x.born)); }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PETS[x.kind].img} alt="" /><span>{x.name}</span>{sadPet(x) && <i className="vg-zoo-dot" title="Đang đói hoặc khát" />}
              </button>
            ))}
            <button type="button" className={`vg-zoo-pet vg-zoo-add${adding ? " on" : ""}`} onClick={() => setAdding(true)}><b>＋</b><span>Nuôi thêm</span></button>
          </div>
        )}
        {!p || adding ? (
          <>
            <h2>🐾 {p ? "Nhận nuôi thêm một bạn" : "Nhận nuôi một bạn thú"}</h2>
            <p className="muted">{p ? `Em đang nuôi ${pets.length} bạn. Bạn mới sẽ ở cùng các bạn cũ — nhớ chăm cho tất cả ăn no, uống đủ nhé!` : "Thú cưng lớn lên theo thời gian thực — miễn là được ăn no, uống đủ. Bỏ đói thì bạn ấy buồn và ngừng lớn. Có thể nuôi nhiều bạn cùng lúc."}</p>
            <div className="vg-pick">
              {(Object.keys(PETS) as PetKind[]).map((k) => (
                <button key={k} type="button" className={`vg-pet-opt${kind === k ? " on" : ""}`} onClick={() => setKind(k)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={PETS[k].img} alt="" /><span>{PETS[k].name}</span>
                </button>
              ))}
            </div>
            <div className="md-inline">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder={`Đặt tên, ví dụ: ${PETS[kind].name} Bông`} maxLength={20} />
              <button className="btn" onClick={() => {
                act(adopt(g, kind, name)); setAdding(false); setName("");
              }}>Nhận nuôi</button>
              {p && <button className="btn ghost" onClick={() => setAdding(false)}>Thôi</button>}
            </div>
          </>
        ) : (
          <>
            <h2>🐾 {p.name} — {PET_STAGES[ps].name}</h2>
            <Scene bg={g.use.bg} className={`vg-pet${anim === "eat" ? " eat" : ""}${p.hunger < 25 || p.thirst < 25 ? " sad" : ""}${g.use.flowers ? " flowers" : ""}`}>
              <div className="vg-bubble">{m!.face} {p.name} {m!.text}</div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={(decor(g.use.fur)?.only === p.kind && decor(g.use.fur)?.img) || PETS[p.kind].img} alt={PETS[p.kind].name} className={`vg-fur-${decor(g.use.fur)?.value ?? "none"}`} style={{ width: `${PET_STAGES[ps].scale * 160}px`, filter: furStyle(decor(g.use.fur)?.value) }} />
              {decor(g.use.hat) ? <span className="vg-hat" style={{ bottom: `${14 + PET_STAGES[ps].scale * 150}px` }}>{decor(g.use.hat)!.value}</span>
                  : ps >= 5 && <span className="vg-hat" style={{ bottom: `${14 + PET_STAGES[ps].scale * 150}px` }}>👑</span>}
              {g.use.bowl && <span className="vg-bowl">🥣</span>}
              {others.length > 0 && (
                <div className="vg-friends">
                  {others.slice(0, 6).map((x) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={x.born} src={PETS[x.kind].img} alt={x.name} title={`${x.name} — bấm để chăm`} onClick={() => act(switchPet(g, x.born))} />
                  ))}
                </div>
              )}
            </Scene>
            <Bar label="🍽️ No" v={p.hunger} color="#F59A3C" />
            <Bar label="💧 Nước" v={p.thirst} color="#5DADE2" />
            <p className="small muted">
              Đã lớn được {fmtAge(p.growMs)} · ❤️ {p.love} lần chăm sóc
              {nextPet && <> · còn {fmtAge(nextPet.d * 86_400_000 - p.growMs)} ăn no uống đủ nữa để thành “{nextPet.name}”</>}
            </p>
            <div className="vg-actions">
              <button className="btn" disabled={g.food < 1 || p.hunger >= 100} onClick={() => act(feed(g, "food"), "eat")}>🌾 Cho ăn {PETS[p.kind].food}</button>
              <button className="btn" disabled={g.water < 1 || p.thirst >= 100} onClick={() => act(feed(g, "water"), "eat")}>💧 Cho uống nước</button>
              <button className="btn ghost" disabled={g.fruit < 1} onClick={() => act(feed(g, "fruit"), "eat")}>🍊 Cho ăn quả ngọt</button>
            </div>
            {pets.length > 1 && others.some(sadPet) && <p className="vg-warn">Có bạn đang đói hoặc khát (chấm đỏ ở trên) — bấm vào bạn ấy để cho ăn nhé!</p>}
            {pets.length > 1 && (
              <p className="small muted vg-release">
                <button type="button" className="linklike" onClick={() => { if (confirm(`Gửi ${p.name} về nhà mới? Bạn ấy sẽ rời khỏi vườn của em.`)) act(releasePet(g)); }}>Gửi {p.name} về nhà mới</button>
              </p>
            )}
          </>
        )}
      </section>

      <section className="card vg-card">
        <h2>🛍️ Cửa hàng</h2>
        <p className="small muted">Đồ thường đổi bằng 🍊 quả ngọt, đồ <b className="vg-vip-tag">VIP</b> đổi bằng 💎 kim cương. Đồ đã mua bấm vào để dùng hoặc cất đi.</p>
        <div className="vg-tabs" role="tablist">
          {TABS.map((t, i) => <button key={t.name} type="button" role="tab" aria-selected={tab === i} className={`vg-tab${tab === i ? " on" : ""}`} onClick={() => setTab(i)}>{t.name}</button>)}
        </div>
        <div className="vg-shop">
          {SHOP.filter((d) => TABS[tab].slot.includes(d.slot) && (!d.only || d.only === (p?.kind ?? "cat"))).map((d) => {
            const own = g.owned.includes(d.id), on = own && inUse(g, d);
            return (
              <button key={d.id} type="button" className={`vg-item${on ? " on" : ""}${d.gem ? " vip" : ""}`} disabled={!own && !canBuy(g, d)}
                onClick={() => act(own ? equip(g, d) : buy(g, d), own ? "" : "buy")}>
                {d.gem && <span className="vg-vip-tag">VIP</span>}
                <span className="vg-item-ic">{d.icon}</span><span>{d.name}</span>
                <small>{own ? (on ? "✓ Đang dùng" : "Bấm để dùng") : d.price === 0 ? "Miễn phí 🎁" : `${d.price} ${d.gem ? "💎" : "🍊"}`}</small>
              </button>
            );
          })}
        </div>
      </section>

      <section className="card vg-card vg-quests">
        <h2>🏆 Thành tích — nhận 💎 kim cương</h2>
        <p className="small muted">Mỗi ngày xong cả 3 nhiệm vụ cũng được thêm {BONUS.gem} 💎.</p>
        {ACHS.map((x) => {
          const got = (g.ach ?? []).includes(x.id), ok = x.done(g);
          return (
            <div key={x.id} className={`vg-q${got ? " done" : ""}`}>
              <div><b>{x.text}</b> <span className="small muted">— thưởng {x.gem} 💎</span></div>
              {got ? <span className="vg-ok">✓ Đã nhận</span>
                : <button className="btn small" disabled={!ok} onClick={() => act(claimAch(g, x), "claim")}>{ok ? "Nhận 💎" : "Chưa đạt"}</button>}
            </div>
          );
        })}
      </section>
      <p className="small muted">Tổng cộng em đã kiếm được {g.total.water} 💧 và {g.total.food} 🌾 nhờ học. Đăng nhập thì vườn tự đồng bộ giữa điện thoại và máy tính.</p>
    </div>
  );
}
