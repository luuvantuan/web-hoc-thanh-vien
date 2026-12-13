// Vườn học tập: học → kiếm 💧 nước và 🌾 thức ăn → tưới cây (cây lớn, ra quả ngọt) và nuôi thú cưng (lớn theo thời gian thực).
// Lưu trong trình duyệt (localStorage).
export type PetKind = "cat" | "dog" | "rabbit" | "chicken" | "monkey" | "pig" | "bear" | "giraffe" | "tiger" | "snake" | "fish" | "penguin" | "elephant" | "lion" | "mouse" | "turtle";
export type Pet = { kind: PetKind; name: string; born: number; hunger: number; thirst: number; love: number; growMs: number; at: number };
export type Garden = {
  water: number; food: number; fruit: number;
  /** 💎 Kim cương: tiền VIP, nhận từ thành tích (chuỗi ngày học, hái quả, nuôi thú lớn). */
  gem?: number;
  /** 💎 Đã mua bằng tiền và đã cộng vào gem, theo từng tài khoản. */
  paid?: Record<string, number>;
  /** Thành tích đã nhận kim cương. */
  ach?: string[];
  tree: { xp: number; fruits: number; watered: number; fruitXp: number; harvested: number };
  /** Bạn thú đang chăm (hiện to trong vườn). */
  pet?: Pet;
  /** Các bạn thú khác cùng nuôi (sở thú) — vẫn đói/khát/lớn theo thời gian thực. */
  zoo?: Pet[];
  earned: { day: string; ids: string[] };
  total: { water: number; food: number };
  /** Việc đã làm hôm nay (cho nhiệm vụ hằng ngày). */
  daily: { day: string; card: number; item: number; ok: number; water: number; care: number; claimed: string[]; bonus: boolean };
  /** Chuỗi ngày học liền nhau (ngày nào có ôn thẻ / làm bài là tính). best: kỉ lục. */
  streak: { n: number; last: string; best?: number };
  /** Đồ trang trí đã mua và đang dùng. */
  owned: string[]; use: { pot?: string; hat?: string; fur?: string; seed?: string; bg?: string; fence?: boolean; butterfly?: boolean; flowers?: boolean; bowl?: boolean };
  /** Lúc sửa gần nhất – để đồng bộ giữa các máy. */
  mt?: number;
};
const KEY = "vuon:v1";
export const EARNED = "vuon:earned";
export const GARDEN_CHANGED = "vuon:changed";
export const GARDEN_SYNCED = "vuon:synced";
const HOUR = 3_600_000, DAY = 24 * HOUR;

const fresh = (): Garden => ({
  water: 5, food: 5, fruit: 0,
  tree: { xp: 0, fruits: 0, watered: 0, fruitXp: 0, harvested: 0 },
  earned: { day: "", ids: [] }, total: { water: 0, food: 0 },
  daily: { day: "", card: 0, item: 0, ok: 0, water: 0, care: 0, claimed: [], bonus: false },
  streak: { n: 0, last: "" }, owned: [], use: {},
});

export function loadGarden(): Garden {
  try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) ?? "null") }; } catch { return fresh(); }
}
export function saveGarden(g: Garden) {
  g.mt = Date.now();
  localStorage.setItem(KEY, JSON.stringify(g));
  window.dispatchEvent(new Event(GARDEN_CHANGED));
}
/** Ghi bản vừa nhận từ máy chủ (không đổi mt). */
export function writeSyncedGarden(g: Garden) {
  localStorage.setItem(KEY, JSON.stringify(g));
  window.dispatchEvent(new Event(GARDEN_SYNCED));
}
export const rawGarden = () => localStorage.getItem(KEY);

export const today = () => new Date().toLocaleDateString("sv");
function dayOf(g: Garden): Garden["daily"] {
  return g.daily?.day === today() ? g.daily : { day: today(), card: 0, item: 0, ok: 0, water: 0, care: 0, claimed: [], bonus: false };
}

const yesterday = () => new Date(Date.now() - 864e5).toLocaleDateString("sv");
function bumpStreak(st: Garden["streak"]): Garden["streak"] {
  const t = today();
  if (st.last === t) return st;
  const n = st.last === yesterday() ? st.n + 1 : 1;
  return { n, last: t, best: Math.max(st.best ?? 0, n) };
}
/** Chuỗi hiện tại (về 0 nếu hôm qua không học). */
export const curStreak = (g: Garden) => (g.streak.last === today() || g.streak.last === yesterday() ? g.streak.n : 0);
export const studiedToday = (g: Garden) => g.streak.last === today();

/** Cộng phần thưởng học tập. `id` (tuỳ chọn) để mỗi câu bài tập chỉ được thưởng 1 lần/ngày. */
export function earn(water: number, food: number, o: { id?: string; kind?: "card" | "item"; ok?: boolean } = {}) {
  if (typeof window === "undefined" || (!water && !food)) return;
  const g = loadGarden();
  const id = o.id;
  if (g.earned.day !== today()) g.earned = { day: today(), ids: [] };
  if (id) { if (g.earned.ids.includes(id)) return; g.earned.ids.push(id); if (g.earned.ids.length > 3000) g.earned.ids.shift(); }
  g.water += water; g.food += food; g.total.water += water; g.total.food += food;
  g.streak = bumpStreak(g.streak);
  const d = (g.daily = dayOf(g));
  if (o.kind === "card") d.card++;
  if (o.kind === "item") { d.item++; if (o.ok) d.ok++; }
  saveGarden(g);
  window.dispatchEvent(new CustomEvent(EARNED, { detail: { water, food } }));
}

// ---------- Cây ----------
export const STAGES = [
  { xp: 0, name: "Hạt giống" }, { xp: 5, name: "Nảy mầm" }, { xp: 20, name: "Cây con" },
  { xp: 50, name: "Cây non" }, { xp: 100, name: "Cây lớn" }, { xp: 160, name: "Ra hoa" }, { xp: 220, name: "Ra quả ngọt" },
];
export const stageOf = (xp: number) => STAGES.reduce((s, x, i) => (xp >= x.xp ? i : s), 0);
const FRUIT_EVERY = 12, MAX_FRUITS = 8;

export function waterTree(g: Garden, n: number): Garden {
  n = Math.min(n, g.water);
  if (n <= 0) return g;
  const t = { ...g.tree, xp: g.tree.xp + n, watered: Date.now() };
  if (stageOf(t.xp) === STAGES.length - 1) {
    t.fruitXp += n;
    while (t.fruitXp >= FRUIT_EVERY && t.fruits < MAX_FRUITS) { t.fruitXp -= FRUIT_EVERY; t.fruits++; }
    if (t.fruits >= MAX_FRUITS) t.fruitXp = Math.min(t.fruitXp, FRUIT_EVERY);
  }
  const d = { ...dayOf(g) }; d.water += n;
  return { ...g, water: g.water - n, tree: t, daily: d };
}
export function harvest(g: Garden): Garden {
  return { ...g, fruit: g.fruit + g.tree.fruits, tree: { ...g.tree, fruits: 0, harvested: g.tree.harvested + g.tree.fruits } };
}
export const thirstyTree = (g: Garden, now = Date.now()) => g.tree.xp > 0 && now - g.tree.watered > 2 * DAY;
export const nextStage = (xp: number) => STAGES[stageOf(xp) + 1];

// ---------- Thú cưng ----------
export const PETS: Record<PetKind, { name: string; img: string; food: string }> = {
  // Mèo trong vườn luôn là mèo tam thể (mèo thường đã bỏ; ai nuôi mèo cũ tự thành bé tam thể).
  cat: { name: "Mèo tam thể", img: "/minh-hoa/vuon/meo-tam-the.svg", food: "cá khô" },
  dog: { name: "Cún", img: "/minh-hoa/tu-vung/dog.svg", food: "xương" },
  rabbit: { name: "Thỏ", img: "/minh-hoa/tu-vung/rabbit.svg", food: "cà rốt" },
  chicken: { name: "Gà con", img: "/minh-hoa/tu-vung/chicken.svg", food: "thóc" },
  monkey: { name: "Khỉ", img: "/minh-hoa/vuon/khi.svg", food: "chuối" },
  pig: { name: "Heo", img: "/minh-hoa/vuon/heo.svg", food: "cám" },
  bear: { name: "Gấu trúc", img: "/minh-hoa/vuon/gau-truc.svg", food: "lá tre" },
  giraffe: { name: "Hươu cao cổ", img: "/minh-hoa/vuon/huou-cao-co.svg", food: "lá non" },
  tiger: { name: "Hổ", img: "/minh-hoa/vuon/ho.svg", food: "thịt" },
  snake: { name: "Rắn", img: "/minh-hoa/vuon/ran.svg", food: "trứng" },
  fish: { name: "Cá vàng", img: "/minh-hoa/vuon/ca.svg", food: "bánh cá" },
  penguin: { name: "Chim cánh cụt", img: "/minh-hoa/vuon/chim-canh-cut.svg", food: "cá tươi" },
  elephant: { name: "Voi", img: "/minh-hoa/vuon/voi.svg", food: "mía" },
  lion: { name: "Sư tử", img: "/minh-hoa/vuon/su-tu.svg", food: "thịt bò" },
  mouse: { name: "Chuột", img: "/minh-hoa/vuon/chuot.svg", food: "phô mai" },
  turtle: { name: "Rùa", img: "/minh-hoa/vuon/rua.svg", food: "rau xanh" },
};
// Đói hết trong 30 giờ, khát hết trong 20 giờ. Thú chỉ lớn khi no và đủ nước (> 30).
const HUNGER_PER_MS = 100 / (30 * HOUR), THIRST_PER_MS = 100 / (20 * HOUR);
export const PET_STAGES = [
  { d: 0, name: "Sơ sinh", scale: 0.5 }, { d: 1, name: "Bé xíu", scale: 0.62 }, { d: 3, name: "Lớn dần", scale: 0.75 },
  { d: 7, name: "Thiếu niên", scale: 0.88 }, { d: 14, name: "Trưởng thành", scale: 1 }, { d: 30, name: "Siêu khoẻ", scale: 1.05 },
];
export const petStage = (growMs: number) => PET_STAGES.reduce((s, x, i) => (growMs >= x.d * DAY ? i : s), 0);

/** Cập nhật đói/khát/lớn theo thời gian thực đã trôi qua. */
export function tick(g: Garden, now = Date.now()): Garden {
  return { ...g, pet: g.pet && tickPet(g.pet, now), zoo: g.zoo?.map((x) => tickPet(x, now)) };
}
function tickPet(p: Pet, now: number): Pet {
  const dt = Math.max(0, now - p.at);
  let { hunger, thirst, growMs } = p;
  // tính lớn: chỉ phần thời gian mà cả hai còn > 30
  const okH = Math.max(0, (hunger - 30) / HUNGER_PER_MS), okT = Math.max(0, (thirst - 30) / THIRST_PER_MS);
  growMs += Math.min(dt, okH, okT);
  hunger = Math.max(0, hunger - dt * HUNGER_PER_MS);
  thirst = Math.max(0, thirst - dt * THIRST_PER_MS);
  return { ...p, hunger, thirst, growMs, at: now };
}
/** Tất cả bạn thú, xếp theo ngày nhận nuôi (thứ tự cố định khi đổi bạn). */
export const allPets = (g: Garden): Pet[] => [...(g.pet ? [g.pet] : []), ...(g.zoo ?? [])].sort((a, b) => a.born - b.born);
/** Đổi sang chăm bạn có ngày nhận nuôi `born`. */
export function switchPet(g: Garden, born: number): Garden {
  const i = (g.zoo ?? []).findIndex((x) => x.born === born);
  if (i < 0 || !g.pet) return g;
  const zoo = [...g.zoo!]; const next = zoo[i]; zoo[i] = g.pet;
  return { ...g, pet: next, zoo };
}
/** Gửi bạn đang chăm về nhà mới (rời vườn); bạn kế tiếp lên thay. */
export function releasePet(g: Garden): Garden {
  const zoo = [...(g.zoo ?? [])];
  return { ...g, pet: zoo.shift(), zoo };
}
export function adopt(g: Garden, kind: PetKind, name: string): Garden {
  const now = Date.now();
  return { ...g, zoo: g.pet ? [...(g.zoo ?? []), g.pet] : g.zoo, pet: { kind, name: name.trim() || PETS[kind].name, born: now, hunger: 80, thirst: 80, love: 0, growMs: 0, at: now } };
}
export function feed(g: Garden, what: "food" | "fruit" | "water"): Garden {
  g = tick(g);
  const p = g.pet;
  if (!p) return g;
  let n: Garden | null = null;
  if (what === "food" && g.food > 0 && p.hunger < 100) n = { ...g, food: g.food - 1, pet: { ...p, hunger: Math.min(100, p.hunger + 15), love: p.love + 1 } };
  if (what === "fruit" && g.fruit > 0 && (p.hunger < 100 || p.thirst < 100)) n = { ...g, fruit: g.fruit - 1, pet: { ...p, hunger: Math.min(100, p.hunger + 35), thirst: Math.min(100, p.thirst + 10), love: p.love + 3 } };
  if (what === "water" && g.water > 0 && p.thirst < 100) n = { ...g, water: g.water - 1, pet: { ...p, thirst: Math.min(100, p.thirst + 20), love: p.love + 1 } };
  if (!n) return g;
  const d = { ...dayOf(n) }; d.care++;
  return { ...n, daily: d };
}
export function mood(p: Pet) {
  if (p.hunger < 15 && p.thirst < 15) return { face: "😢", text: "đói và khát lắm rồi…" };
  if (p.thirst < 25) return { face: "🥵", text: "khát nước quá!" };
  if (p.hunger < 25) return { face: "😿", text: "đói bụng rồi…" };
  if (p.hunger > 75 && p.thirst > 75) return { face: "😊", text: "no nê, vui lắm!" };
  return { face: "🙂", text: "đang chơi ngoan" };
}

// ---------- Nhiệm vụ hằng ngày ----------
export type Quest = { id: string; text: string; need: number; key: "card" | "item" | "ok" | "water" | "care"; reward: { water?: number; food?: number; fruit?: number } };
const POOL: Quest[] = [
  { id: "card10", text: "Ôn 10 thẻ nhớ", need: 10, key: "card", reward: { food: 5 } },
  { id: "card20", text: "Ôn 20 thẻ nhớ", need: 20, key: "card", reward: { food: 8, water: 3 } },
  { id: "item5", text: "Làm 5 câu bài tập", need: 5, key: "item", reward: { water: 5 } },
  { id: "item10", text: "Làm 10 câu bài tập", need: 10, key: "item", reward: { water: 8, food: 2 } },
  { id: "ok5", text: "Làm đúng 5 câu", need: 5, key: "ok", reward: { food: 5 } },
  { id: "ok8", text: "Làm đúng 8 câu", need: 8, key: "ok", reward: { fruit: 1, food: 3 } },
  { id: "water5", text: "Tưới cây 5 lần", need: 5, key: "water", reward: { food: 3 } },
  { id: "care3", text: "Cho thú cưng ăn hoặc uống 3 lần", need: 3, key: "care", reward: { water: 3 } },
];
/** 3 nhiệm vụ của hôm nay: 1 về thẻ nhớ, 1 về bài tập, 1 về chăm vườn — đổi theo ngày. */
export function questsOf(day = today()): Quest[] {
  let h = 0; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pick = (ids: string[]) => { const id = ids[h++ % ids.length]; return POOL.find((q) => q.id === id)!; };
  return [pick(["card10", "card20"]), pick(["item5", "item10", "ok5", "ok8"]), pick(["water5", "care3"])];
}
export const progressOf = (g: Garden, q: Quest) => Math.min(q.need, dayOf(g)[q.key]);
export const BONUS = { fruit: 2, gem: 1 };

export function claim(g: Garden, q: Quest): Garden {
  const d = { ...dayOf(g), claimed: [...dayOf(g).claimed] };
  if (d.claimed.includes(q.id) || progressOf(g, q) < q.need) return g;
  d.claimed.push(q.id);
  let n: Garden = { ...g, daily: d, water: g.water + (q.reward.water ?? 0), food: g.food + (q.reward.food ?? 0), fruit: g.fruit + (q.reward.fruit ?? 0) };
  if (!d.bonus && questsOf(d.day).every((x) => d.claimed.includes(x.id))) {
    d.bonus = true;
    n = { ...n, fruit: n.fruit + BONUS.fruit, gem: (n.gem ?? 0) + BONUS.gem, streak: bumpStreak(n.streak) };
  }
  return n;
}
export const rewardText = (r: Quest["reward"]) =>
  [r.water && `${r.water} 💧`, r.food && `${r.food} 🌾`, r.fruit && `${r.fruit} 🍊`].filter(Boolean).join(" + ");

// ---------- Cửa hàng (🍊 quả ngọt cho đồ thường, 💎 kim cương cho đồ VIP) ----------
export type Slot = "pot" | "hat" | "fur" | "seed" | "bg" | "fence" | "butterfly" | "flowers" | "bowl";
export type Decor = { id: string; name: string; icon: string; price: number; slot: Slot; value?: string; gem?: boolean; img?: string; only?: PetKind };
/** Hạt giống: đổi dáng cây (màu lá, hoa, quả). Không làm mất công đã tưới. */
export type Seed = { leaf: string; leaf2: string; fruit: string; flower: string; fruitIcon?: string; trunk?: string; glow?: boolean };
export const SEEDS: Record<string, Seed> = {
  "seed-orange": { leaf: "#5DBB63", leaf2: "#3FA34D", fruit: "#FF8A3D", flower: "#FFC0D3" },
  "seed-apple": { leaf: "#6CC24A", leaf2: "#4A9E2F", fruit: "#E53935", flower: "#FFFFFF" },
  "seed-peach": { leaf: "#7BC67B", leaf2: "#55A85A", fruit: "#FFB199", flower: "#FF8FB1" },
  "seed-sakura": { leaf: "#FFB7D0", leaf2: "#F48FB1", fruit: "#D81B60", flower: "#FFFFFF" },
  "seed-maple": { leaf: "#F4511E", leaf2: "#C62828", fruit: "#FFCA28", flower: "#FFE082", trunk: "#6D4C41" },
  "seed-mango": { leaf: "#43A047", leaf2: "#2E7D32", fruit: "#FFC107", flower: "#FFF59D" },
  "seed-lemon": { leaf: "#9CCC65", leaf2: "#7CB342", fruit: "#FFEB3B", flower: "#FFFFFF" },
  "seed-candy": { leaf: "#F8BBD0", leaf2: "#B39DDB", fruit: "#80DEEA", flower: "#FFF176", trunk: "#F48FB1" },
  "seed-crystal": { leaf: "#81D4FA", leaf2: "#4FC3F7", fruit: "#E1F5FE", flower: "#B388FF", trunk: "#90A4AE", glow: true },
  "seed-gold": { leaf: "#FFD54F", leaf2: "#FFB300", fruit: "#FFF8E1", flower: "#FFFFFF", trunk: "#8D6E63", glow: true },
};
/** Phông nền cho cảnh cây và thú: nền + vài hình trang trí. */
export const BGS: Record<string, { sky: string; deco: string; dark?: boolean }> = {
  "bg-sky": { sky: "linear-gradient(#DDF1FF 0 62%, #A8DB8A 62%)", deco: "☁️    ☁️" },
  "bg-sunset": { sky: "linear-gradient(#FF9A8B 0, #FFC3A0 40%, #FFE3B3 62%, #9CCB7A 62%)", deco: "🌅" },
  "bg-night": { sky: "linear-gradient(#0B1D3A 0, #233A6B 62%, #2F5D3A 62%)", deco: "🌙  ✨   ⭐  ✨", dark: true },
  "bg-beach": { sky: "linear-gradient(#9BE3FF 0 45%, #4FC3F7 45% 62%, #F6DFA4 62%)", deco: "🌴  🐚   ⛱️" },
  "bg-snow": { sky: "linear-gradient(#CFE8FF 0 62%, #F4F9FF 62%)", deco: "🏔️  ❄️   ⛄" },
  "bg-sakura": { sky: "linear-gradient(#FFE4EF 0 62%, #C5E8B7 62%)", deco: "🌸   🌸  🌸" },
  "bg-autumn": { sky: "linear-gradient(#FFE0B2 0 62%, #D7A86E 62%)", deco: "🍁  🍂   🍁" },
  "bg-rainbow": { sky: "linear-gradient(#FFDDE1 0, #FFF4C2 25%, #D4F8D4 45%, #CDEBFF 62%, #A8DB8A 62%)", deco: "🌈  🦄   ✨" },
  "bg-castle": { sky: "linear-gradient(#E1BEE7 0, #F8BBD0 62%, #A5D6A7 62%)", deco: "🏰  🎆   ✨" },
  "bg-space": { sky: "radial-gradient(circle at 30% 20%, #3A2A7A 0, #120B2E 60%), #120B2E", deco: "🪐  🌟  🚀   ✨", dark: true },
};
export const SHOP: Decor[] = [
  // Chậu
  { id: "pot-blue", name: "Chậu xanh biển", icon: "🪴", price: 3, slot: "pot", value: "#5DADE2" },
  { id: "pot-pink", name: "Chậu hồng", icon: "🌸", price: 5, slot: "pot", value: "#F7A8C0" },
  { id: "pot-mint", name: "Chậu xanh bạc hà", icon: "🍃", price: 4, slot: "pot", value: "#8EE3C8" },
  { id: "pot-purple", name: "Chậu tím lavender", icon: "💜", price: 5, slot: "pot", value: "#B39DDB" },
  { id: "pot-white", name: "Chậu sứ trắng", icon: "🤍", price: 4, slot: "pot", value: "#F5F5F5" },
  { id: "pot-red", name: "Chậu đỏ may mắn", icon: "🧧", price: 6, slot: "pot", value: "#E53935" },
  { id: "pot-gold", name: "Chậu vàng óng", icon: "🏺", price: 8, slot: "pot", value: "#F2C94C" },
  { id: "pot-rainbow", name: "Chậu cầu vồng", icon: "🌈", price: 5, slot: "pot", value: "rainbow", gem: true },
  { id: "pot-diamond", name: "Chậu kim cương", icon: "💎", price: 12, slot: "pot", value: "diamond", gem: true },
  // Hạt giống
  { id: "seed-apple", name: "Hạt táo đỏ", icon: "🍎", price: 4, slot: "seed" },
  { id: "seed-lemon", name: "Hạt chanh vàng", icon: "🍋", price: 4, slot: "seed" },
  { id: "seed-mango", name: "Hạt xoài", icon: "🥭", price: 5, slot: "seed" },
  { id: "seed-peach", name: "Hạt đào hồng", icon: "🍑", price: 6, slot: "seed" },
  { id: "seed-maple", name: "Hạt phong lá đỏ", icon: "🍁", price: 7, slot: "seed" },
  { id: "seed-sakura", name: "Hạt hoa anh đào", icon: "🌸", price: 8, slot: "seed" },
  { id: "seed-candy", name: "Cây kẹo bông", icon: "🍭", price: 6, slot: "seed", gem: true },
  { id: "seed-crystal", name: "Cây pha lê", icon: "🔮", price: 10, slot: "seed", gem: true },
  { id: "seed-gold", name: "Cây vàng ròng", icon: "🌟", price: 15, slot: "seed", gem: true },
  // Màu lông thú
  { id: "fur-white", name: "Lông trắng tuyết", icon: "🤍", price: 4, slot: "fur", value: "grayscale(1) brightness(1.35)" },
  { id: "fur-black", name: "Lông đen tuyền", icon: "🖤", price: 4, slot: "fur", value: "grayscale(.7) brightness(.5) contrast(1.2)" },
  { id: "fur-gray", name: "Lông xám khói", icon: "🩶", price: 3, slot: "fur", value: "grayscale(1) brightness(.95)" },
  { id: "fur-brown", name: "Lông nâu socola", icon: "🤎", price: 4, slot: "fur", value: "sepia(.8) saturate(1.4) brightness(.75)" },
  { id: "fur-pink", name: "Lông hồng phấn", icon: "🩷", price: 6, slot: "fur", value: "hue-rotate(300deg) saturate(1.3)" },
  { id: "fur-blue", name: "Lông xanh ngọc", icon: "🩵", price: 6, slot: "fur", value: "hue-rotate(160deg) saturate(1.2)" },
  { id: "fur-purple", name: "Lông tím mộng mơ", icon: "💜", price: 7, slot: "fur", value: "hue-rotate(240deg) saturate(1.3)" },
  { id: "fur-gold", name: "Lông vàng kim", icon: "✨", price: 8, slot: "fur", value: "gold", gem: true },
  { id: "fur-rainbow", name: "Lông cầu vồng", icon: "🌈", price: 12, slot: "fur", value: "rainbow", gem: true },
  { id: "fur-galaxy", name: "Lông dải ngân hà", icon: "🌌", price: 15, slot: "fur", value: "galaxy", gem: true },
  // Phông nền
  { id: "bg-sunset", name: "Hoàng hôn", icon: "🌅", price: 5, slot: "bg" },
  { id: "bg-beach", name: "Bãi biển", icon: "🏖️", price: 6, slot: "bg" },
  { id: "bg-snow", name: "Núi tuyết", icon: "🏔️", price: 6, slot: "bg" },
  { id: "bg-sakura", name: "Vườn anh đào", icon: "🌸", price: 7, slot: "bg" },
  { id: "bg-autumn", name: "Mùa thu lá đỏ", icon: "🍂", price: 6, slot: "bg" },
  { id: "bg-night", name: "Đêm đầy sao", icon: "🌙", price: 8, slot: "bg" },
  { id: "bg-rainbow", name: "Xứ cầu vồng", icon: "🌈", price: 8, slot: "bg", gem: true },
  { id: "bg-castle", name: "Lâu đài cổ tích", icon: "🏰", price: 12, slot: "bg", gem: true },
  { id: "bg-space", name: "Vũ trụ", icon: "🪐", price: 15, slot: "bg", gem: true },
  // Phụ kiện
  { id: "fence", name: "Hàng rào gỗ", icon: "🪵", price: 4, slot: "fence" },
  { id: "butterfly", name: "Bướm bay quanh cây", icon: "🦋", price: 5, slot: "butterfly" },
  { id: "flowers", name: "Bãi cỏ hoa cho thú", icon: "🌼", price: 4, slot: "flowers" },
  { id: "bowl", name: "Bát ăn xinh", icon: "🥣", price: 2, slot: "bowl" },
  { id: "hat-bow", name: "Nơ hồng", icon: "🎀", price: 3, slot: "hat", value: "🎀" },
  { id: "hat-party", name: "Mũ sinh nhật", icon: "🥳", price: 4, slot: "hat", value: "🎉" },
  { id: "hat-straw", name: "Mũ cói", icon: "👒", price: 5, slot: "hat", value: "👒" },
  { id: "hat-top", name: "Mũ quý ông", icon: "🎩", price: 6, slot: "hat", value: "🎩" },
  { id: "hat-grad", name: "Mũ tốt nghiệp", icon: "🎓", price: 10, slot: "hat", value: "🎓" },
  { id: "hat-flower", name: "Vòng hoa", icon: "💐", price: 5, slot: "hat", value: "💐" },
  { id: "hat-crown", name: "Vương miện kim cương", icon: "👑", price: 10, slot: "hat", value: "👑", gem: true },
  { id: "hat-halo", name: "Vầng hào quang", icon: "😇", price: 8, slot: "hat", value: "😇", gem: true },
];
export const TABS: { slot: Slot[]; name: string }[] = [
  { slot: ["fur"], name: "🎨 Màu lông" }, { slot: ["pot"], name: "🪴 Chậu" }, { slot: ["seed"], name: "🌱 Hạt giống" },
  { slot: ["bg"], name: "🖼️ Phông nền" }, { slot: ["hat", "fence", "butterfly", "flowers", "bowl"], name: "🎀 Phụ kiện" },
];
const ONE_OF: Slot[] = ["pot", "hat", "fur", "seed", "bg"];
export const canBuy = (g: Garden, d: Decor) => (d.gem ? (g.gem ?? 0) >= d.price : g.fruit >= d.price);
export function buy(g: Garden, d: Decor): Garden {
  if (g.owned.includes(d.id) || !canBuy(g, d)) return g;
  const paid = d.gem ? { gem: (g.gem ?? 0) - d.price } : { fruit: g.fruit - d.price };
  return equip({ ...g, ...paid, owned: [...g.owned, d.id] }, d);
}
/** Dùng / thôi dùng một món đã mua. */
export function equip(g: Garden, d: Decor): Garden {
  if (!g.owned.includes(d.id)) return g;
  const u = { ...g.use } as Record<string, string | boolean | undefined>;
  if (ONE_OF.includes(d.slot)) u[d.slot] = u[d.slot] === d.id ? undefined : d.id;
  else u[d.slot] = !u[d.slot];
  return { ...g, use: u as Garden["use"] };
}
export const inUse = (g: Garden, d: Decor) => (ONE_OF.includes(d.slot) ? (g.use as Record<string, unknown>)[d.slot] === d.id : !!(g.use as Record<string, unknown>)[d.slot]);
export const decor = (id?: string) => SHOP.find((x) => x.id === id);

// ---------- 💎 Thành tích → kim cương ----------
export type Ach = { id: string; text: string; gem: number; done: (g: Garden) => boolean };
export const ACHS: Ach[] = [
  { id: "fruit10", text: "Hái 10 quả ngọt", gem: 3, done: (g) => g.tree.harvested >= 10 },
  { id: "fruit50", text: "Hái 50 quả ngọt", gem: 10, done: (g) => g.tree.harvested >= 50 },
  { id: "learn200", text: "Kiếm 200 💧 nhờ học", gem: 5, done: (g) => g.total.water >= 200 },
  { id: "learn1000", text: "Kiếm 1000 💧 nhờ học", gem: 15, done: (g) => g.total.water >= 1000 },
  { id: "pet7", text: "Nuôi thú tới “Thiếu niên”", gem: 4, done: (g) => allPets(g).some((x) => petStage(x.growMs) >= 3) },
  { id: "pet30", text: "Nuôi thú tới “Siêu khoẻ”", gem: 12, done: (g) => allPets(g).some((x) => petStage(x.growMs) >= 5) },
];
export function claimAch(g: Garden, a: Ach): Garden {
  const got = g.ach ?? [];
  if (got.includes(a.id) || !a.done(g)) return g;
  return { ...g, gem: (g.gem ?? 0) + a.gem, ach: [...got, a.id] };
}

/** Cộng phần kim cương mua mà vườn chưa nhận. total = tổng đã mua của tài khoản uid. */
export function creditPaid(g: Garden, uid: string, total: number): Garden {
  const had = g.paid?.[uid] ?? 0;
  if (total <= had) return g;
  return { ...g, gem: (g.gem ?? 0) + total - had, paid: { ...g.paid, [uid]: total } };
}

/** Kiểm tra dữ liệu vườn nhận từ máy khác / gửi lên máy chủ. */
export function validGarden(x: unknown): x is Garden {
  const g = x as Garden;
  return !!g && typeof g === "object" && typeof g.water === "number" && typeof g.food === "number" && !!g.tree && typeof g.tree.xp === "number";
}

/** Máy mới lần đầu đồng bộ mà đã kịp học chút ít: cộng phần vừa kiếm vào vườn có sẵn trên tài khoản (không ghi đè). */
export function mergeFirst(remote: Garden, local: Garden): Garden {
  return {
    ...remote,
    water: remote.water + local.total.water, food: remote.food + local.total.food,
    total: { water: remote.total.water + local.total.water, food: remote.total.food + local.total.food },
    mt: Date.now(),
  };
}

// ---------- 🔥 Mốc chuỗi ngày học ----------
export type Reward = { water?: number; food?: number; fruit?: number; gem?: number };
export const FIRE: { d: number; r: Reward }[] = [
  { d: 3, r: { water: 10, food: 10 } },
  { d: 7, r: { fruit: 3, gem: 2 } },
  { d: 10, r: { fruit: 5, gem: 3 } },
  { d: 30, r: { fruit: 10, gem: 10 } },
  { d: 50, r: { fruit: 15, gem: 15 } },
  { d: 100, r: { fruit: 25, gem: 30 } },
  { d: 200, r: { fruit: 40, gem: 50 } },
  { d: 300, r: { fruit: 60, gem: 80 } },
  { d: 365, r: { fruit: 80, gem: 120 } },
  { d: 500, r: { fruit: 100, gem: 200 } },
  { d: 1000, r: { fruit: 200, gem: 500 } },
];
export const fireReached = (g: Garden, d: number) => Math.max(g.streak.best ?? 0, curStreak(g)) >= d;
export const fireClaimed = (g: Garden, d: number) => (g.ach ?? []).includes(`fire-${d}`);
export const fireReady = (g: Garden) => FIRE.filter((x) => fireReached(g, x.d) && !fireClaimed(g, x.d)).length;
export function claimFire(g: Garden, d: number): Garden {
  const m = FIRE.find((x) => x.d === d);
  if (!m || !fireReached(g, d) || fireClaimed(g, d)) return g;
  return { ...g, water: g.water + (m.r.water ?? 0), food: g.food + (m.r.food ?? 0), fruit: g.fruit + (m.r.fruit ?? 0), gem: (g.gem ?? 0) + (m.r.gem ?? 0), ach: [...(g.ach ?? []), `fire-${d}`] };
}
export const rewardOf = (r: Reward) => [r.water && `${r.water} 💧`, r.food && `${r.food} 🌾`, r.fruit && `${r.fruit} 🍊`, r.gem && `${r.gem} 💎`].filter(Boolean).join(" + ");

/** Thưởng thành tích (thách đấu mỗi ngày…): cộng 🍊 / 💎 vào vườn. */
export function addBonus(fruit: number, gem: number) {
  if (typeof window === "undefined" || (!fruit && !gem)) return;
  const g = loadGarden();
  g.fruit += fruit; g.gem = (g.gem ?? 0) + gem;
  saveGarden(g);
  window.dispatchEvent(new CustomEvent(GARDEN_CHANGED));
}
