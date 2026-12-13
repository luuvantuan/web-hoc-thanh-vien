// Bố cục do admin chỉnh trong trang quản trị (/admin/bo-cuc), không cần sửa code:
// thứ tự và ẩn/hiện mảng, đổi tên mảng, thêm mảng mới; xếp khoá vào mảng, thứ tự khoá, ẩn khoá, ảnh bìa và màu bìa khoá.
// Lưu một file JSON trong Storage riêng tư (lib/site-config-server.ts). File này chỉ có kiểu và hàm thuần, dùng được ở mọi nơi.
import { AREAS, LANGS, SITE } from "@/lib/site";
import { AREA_PHOTOS } from "@/lib/area-photos";

export type AreaConf = { order?: number; hidden?: boolean; name?: string; desc?: string; hue?: number };
export type ExtraArea = { key: string; name: string; desc?: string };
/** Chương trong khoá: tên và đường dẫn các bài thuộc chương. Thứ tự bài vẫn theo số "Bài N". */
export type Chapter = { title: string; lessons: string[] };
export type CourseConf = { area?: string; order?: number; hidden?: boolean; image?: string; hue?: number; intro?: string; lang?: string; chapters?: Chapter[] };
export type SiteConfig = { areas?: Record<string, AreaConf>; extraAreas?: ExtraArea[]; courses?: Record<string, CourseConf>; skin?: string };

/** Giao diện cả trang (màu chủ đạo, bo góc, phông chữ). Admin chọn ở /admin/giao-dien; CSS ở app/globals.css (:root[data-skin]). */
export const SKINS = [
  { key: "cam", name: "Cam ấm", note: "Mặc định: cam, nền kem, chữ không chân", color: "#e2531b", bg: "#fbfaf7" },
  { key: "bien", name: "Biển", note: "Xanh dương, nền trắng xanh, góc vuông hơn", color: "#1d64c8", bg: "#f6f9fc" },
  { key: "rung", name: "Rừng", note: "Xanh lá, nền ngà, góc tròn", color: "#17803d", bg: "#f8faf5" },
  { key: "tim", name: "Hoàng hôn", note: "Tím, nền hồng nhạt, góc tròn nhiều", color: "#7c3aed", bg: "#fbf8fc" },
  { key: "sach", name: "Trang sách", note: "Nâu đỏ, nền giấy, chữ có chân như sách", color: "#9a3412", bg: "#faf6ee" },
] as const;
export type SkinKey = (typeof SKINS)[number]["key"];
export const skinOf = (cfg: SiteConfig | null | undefined): SkinKey => (SKINS.some((k) => k.key === cfg?.skin) ? (cfg!.skin as SkinKey) : "cam");

/** Mảng đã chuẩn hoá: mảng gốc trong code (lib/site.ts) hoặc mảng admin thêm. */
export type AreaView = {
  key: string;
  name: string;
  desc: string;
  who: string;
  points: readonly string[];
  custom: boolean;
  hidden: boolean;
  hue?: number;
};

const SAFE_IMG = /^(https:\/\/|\/(?!\/))/i;
const KEY = /^[a-z0-9][a-z0-9-]{0,60}$/;
const num = (x: unknown, lo: number, hi: number) => (typeof x === "number" && Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x))) : undefined);
const str = (x: unknown, max: number) => (typeof x === "string" && x.trim() ? x.trim().slice(0, max) : undefined);
const drop = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== false)) as T;

function cleanChapters(x: unknown): Chapter[] | undefined {
  const out: Chapter[] = [];
  for (const c of Array.isArray(x) ? x.slice(0, 60) : []) {
    const title = str(c?.title, 120);
    const lessons = (Array.isArray(c?.lessons) ? c.lessons : []).filter((s: unknown): s is string => typeof s === "string" && !!s).slice(0, 500);
    if (title && lessons.length) out.push({ title, lessons });
  }
  return out.length ? out : undefined;
}

/** Kiểm dữ liệu gửi lên hoặc đọc từ Storage; bỏ phần không hợp lệ. Chữ chỉ được hiện như chữ, không thành HTML. */
export function cleanConfig(x: unknown): SiteConfig {
  const c = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const extraAreas: ExtraArea[] = [];
  const builtIn = new Set<string>(AREAS.map((a) => a.key));
  for (const e of Array.isArray(c.extraAreas) ? c.extraAreas.slice(0, 30) : []) {
    const key = typeof e?.key === "string" ? e.key : "";
    const name = str(e?.name, 80);
    if (!KEY.test(key) || !name || key === "khac" || builtIn.has(key) || extraAreas.some((a) => a.key === key)) continue;
    extraAreas.push(drop({ key, name, desc: str(e?.desc, 600) }));
  }
  const areaKeys = new Set([...builtIn, ...extraAreas.map((a) => a.key)]);
  const areas: Record<string, AreaConf> = {};
  for (const [k, v] of Object.entries((c.areas ?? {}) as Record<string, Record<string, unknown>>)) {
    if (!areaKeys.has(k) || !v || typeof v !== "object") continue;
    const a = drop({ order: num(v.order, 0, 999), hidden: v.hidden === true, name: str(v.name, 80), desc: str(v.desc, 600), hue: num(v.hue, 0, 359) });
    if (Object.keys(a).length) areas[k] = a;
  }
  const courses: Record<string, CourseConf> = {};
  for (const [k, v] of Object.entries((c.courses ?? {}) as Record<string, Record<string, unknown>>).slice(0, 2000)) {
    if (!KEY.test(k) && !/^[a-z0-9-]{1,120}$/.test(k)) continue;
    if (!v || typeof v !== "object") continue;
    const image = str(v.image, 1000);
    const co = drop({
      area: typeof v.area === "string" && areaKeys.has(v.area) ? v.area : undefined,
      order: num(v.order, 0, 99999),
      hidden: v.hidden === true,
      image: image && SAFE_IMG.test(image) ? image : undefined,
      hue: num(v.hue, 0, 359),
      intro: str(v.intro, 20000),
      lang: LANGS.some((l) => l.key === v.lang) ? (v.lang as string) : undefined,
      chapters: cleanChapters(v.chapters),
    });
    if (Object.keys(co).length) courses[k] = co;
  }
  const skin = SKINS.some((k) => k.key === c.skin && k.key !== "cam") ? (c.skin as string) : undefined;
  return drop({ areas: Object.keys(areas).length ? areas : undefined, extraAreas: extraAreas.length ? extraAreas : undefined, courses: Object.keys(courses).length ? courses : undefined, skin });
}

/** Mảng gốc của khoá theo code (chưa tính chỉnh của admin). */
export const codeArea = (slug: string): string | undefined =>
  SITE.courses[slug]?.area ?? (SITE.courses[slug]?.grade || /^pt-lop-\d+-/.test(slug) ? "pho-thong" : undefined);

/** Khoá thuộc mảng nào: admin chọn trước, rồi tới code. Không có thì thuộc "Khác". */
export function courseArea(slug: string, cfg: SiteConfig, fallback = codeArea(slug)): string | undefined {
  return cfg.courses?.[slug]?.area ?? fallback;
}

/** Ngôn ngữ của khoá mảng Ngoại ngữ: theo code, khoá admin tạo thì theo lựa chọn khi tạo. */
export const courseLang = (slug: string, cfg: SiteConfig): string | undefined => SITE.courses[slug]?.lang ?? cfg.courses?.[slug]?.lang;

export const courseHidden = (slug: string, cfg: SiteConfig) => !!cfg.courses?.[slug]?.hidden;

/** So sánh để xếp khoá: thứ tự admin đặt, rồi thứ tự trong code, rồi số khoá. */
export function byCourseOrder(cfg: SiteConfig) {
  const rank = (c: { slug: string; courseNo: number | null }) =>
    cfg.courses?.[c.slug]?.order ?? SITE.courses[c.slug]?.order ?? c.courseNo ?? 99999;
  return (a: { slug: string; courseNo: number | null }, b: { slug: string; courseNo: number | null }) => rank(a) - rank(b) || (a.courseNo ?? 0) - (b.courseNo ?? 0);
}

/** Danh sách mảng theo thứ tự admin đặt. includeHidden: trang quản trị cần thấy cả mảng đang ẩn. */
export function orderedAreas(cfg: SiteConfig, includeHidden = false): AreaView[] {
  const base: AreaView[] = AREAS.map((a) => ({ key: a.key, name: a.name, desc: a.desc, who: a.who, points: a.points, custom: false, hidden: false }));
  const extra: AreaView[] = (cfg.extraAreas ?? []).map((a) => ({ key: a.key, name: a.name, desc: a.desc ?? "", who: "", points: [], custom: true, hidden: false }));
  const all = [...base, ...extra].map((a, i) => {
    const o = cfg.areas?.[a.key];
    return { ...a, name: o?.name ?? a.name, desc: o?.desc ?? a.desc, hidden: !!o?.hidden, hue: o?.hue, _i: o?.order ?? i };
  });
  return all
    .filter((a) => includeHidden || !a.hidden)
    .sort((a, b) => a._i - b._i)
    .map(({ _i, ...a }) => { void _i; return a; });
}

/** Kiểu bìa khoá: màu admin chọn (đè màu tự sinh) và ảnh bìa. */
export function coverStyle(slug: string, cfg: SiteConfig): Record<string, string | number> {
  const c = cfg.courses?.[slug];
  const out: Record<string, string | number> = {};
  if (c?.hue !== undefined) out["--course-hue"] = c.hue;
  // Ảnh admin chọn cho khoá; chưa chọn thì dùng ảnh người thật mặc định của mảng (lib/area-photos.ts).
  const image = c?.image ?? AREA_PHOTOS[courseArea(slug, cfg) ?? ""]?.image;
  if (image) {
    out.backgroundImage = `linear-gradient(rgba(0,0,0,${c?.image ? ".35" : ".5"}), rgba(0,0,0,${c?.image ? ".35" : ".5"})), url(${JSON.stringify(image)})`;
    out.backgroundSize = "cover";
    out.backgroundPosition = "center";
    out.color = "#fff";
  }
  return out;
}
