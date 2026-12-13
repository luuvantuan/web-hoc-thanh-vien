// Chỉnh sửa tại chỗ của admin: mỗi "luật" thay một đoạn chữ, đường dẫn, ảnh, video, màu chữ, màu nền, icon mạng xã hội hoặc ẩn một khối trên trang.
// Lưu một file JSON trong Storage riêng tư (app/api/site-edits), trình duyệt áp lên trang (components/SiteEdits).
export type EditKind = "text" | "href" | "src" | "hide" | "color" | "bg" | "icon" | "iconrow";
/** page: đường dẫn trang, hoặc "*" = mọi trang. from: giá trị gốc (hide, color, bg: bộ chọn CSS của khối; icon: tên ô trong hàng "Theo dõi", vd "home").
 *  to: với color, bg là mã màu #rrggbb; với icon là "builtin:<tên icon có sẵn>" hoặc link ảnh. Icon luôn áp cho mọi trang.
 *  iconrow: một luật duy nhất (from "row") giữ thứ tự, icon ẩn và icon admin thêm mới ở hàng "Theo dõi", to là JSON IconRow. */
export type Edit = { page: string; kind: EditKind; from: string; to: string };

export const editKey = (e: Pick<Edit, "page" | "kind" | "from">) => `${e.page}\n${e.kind}\n${e.from}`;
export const MAX_EDITS = 3000;

const SAFE_URL = /^(https?:\/\/|\/(?!\/)|#|mailto:|tel:)/i;
const HEX = /^#[0-9a-f]{6}$/i;
const KINDS: EditKind[] = ["text", "href", "src", "hide", "color", "bg", "icon", "iconrow"];
const ICON_KEY = /^[a-z0-9-]{1,30}$/;
const BUILTIN = /^builtin:[a-z0-9-]{1,30}$/;

/** Icon admin thêm vào hàng "Theo dõi". icon: "builtin:<tên>" hoặc link ảnh. */
export type AddedIcon = { id: string; name: string; url: string; icon: string };
/** Thứ tự (khoá icon gốc như "home" và id icon thêm như "n-ab12"), icon gốc bị ẩn, icon thêm mới. */
export type IconRow = { order: string[]; hidden: string[]; added: AddedIcon[] };
const ADDED_ID = /^n-[a-z0-9]{1,20}$/;
const isIconSrc = (s: string) => BUILTIN.test(s) || /^(https:\/\/|\/(?!\/))/i.test(s);

/** Đọc và kiểm JSON của luật iconrow; sai thì null. */
export function parseIconRow(to: string): IconRow | null {
  let x: Partial<IconRow>;
  try { x = JSON.parse(to); } catch { return null; }
  if (!x || !Array.isArray(x.order) || !Array.isArray(x.hidden) || !Array.isArray(x.added)) return null;
  if (x.order.length > 80 || x.hidden.length > 80 || x.added.length > 40) return null;
  const keys = (a: unknown[]) => a.every((k) => typeof k === "string" && ICON_KEY.test(k));
  if (!keys(x.order) || !keys(x.hidden)) return null;
  const added: AddedIcon[] = [];
  for (const a of x.added as Partial<AddedIcon>[]) {
    if (!a || typeof a.id !== "string" || typeof a.name !== "string" || typeof a.url !== "string" || typeof a.icon !== "string") return null;
    const name = a.name.trim(), url = a.url.trim(), icon = a.icon.trim();
    if (!ADDED_ID.test(a.id) || !name || name.length > 40 || url.length > 500 || !SAFE_URL.test(url) || url.startsWith("#") || icon.length > 500 || !isIconSrc(icon)) return null;
    added.push({ id: a.id, name, url, icon });
  }
  return { order: [...new Set(x.order as string[])], hidden: [...new Set(x.hidden as string[])], added };
}

/** Link YouTube hoặc Vimeo thường → link nhúng được vào khung video. Link khác giữ nguyên. */
export function embedUrl(url: string) {
  const s = url.trim();
  const yt = s.match(/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{6,20})/i);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vm = s.match(/^https?:\/\/(?:www\.)?vimeo\.com\/(\d+)/i);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return s;
}

/** Kiểm dữ liệu gửi lên; không hợp lệ thì null. Nội dung chỉ được gán vào chữ/thuộc tính, không bao giờ thành HTML. */
export function cleanEdit(x: unknown): Edit | null {
  const e = x as Partial<Edit> | null;
  if (!e || typeof e.page !== "string" || typeof e.from !== "string" || typeof e.to !== "string") return null;
  if (!KINDS.includes(e.kind as EditKind)) return null;
  if (!(e.page === "*" || e.page.startsWith("/")) || e.page.length > 300) return null;
  if (e.kind === "iconrow") {
    const row = e.from === "row" && e.to.length <= 30000 ? parseIconRow(e.to) : null;
    return row ? { page: "*", kind: "iconrow", from: "row", to: JSON.stringify(row) } : null;
  }
  if (!e.from.trim() || e.from.length > 5000 || e.to.length > 5000) return null;
  if ((e.kind === "href" || e.kind === "src") && !SAFE_URL.test(e.to.trim())) return null;
  if ((e.kind === "color" || e.kind === "bg") && !HEX.test(e.to.trim())) return null;
  if (e.kind === "icon") {
    const to = e.to.trim();
    if (!ICON_KEY.test(e.from) || !(BUILTIN.test(to) || /^(https:\/\/|\/(?!\/))/i.test(to))) return null;
    return { page: "*", kind: "icon", from: e.from, to };
  }
  return { page: e.page, kind: e.kind as EditKind, from: e.from, to: e.kind === "hide" ? "" : e.to.trim() };
}
