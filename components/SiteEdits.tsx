"use client";
// Áp các chỉnh sửa của admin lên trang; với admin thì mỗi phần của trang (đầu trang, chân trang, từng mục) có nút ✎ ở góc phải trên:
// bấm ✎ → bấm vào chỗ cần sửa trong phần đó → gõ → Lưu. Nội dung bài học, bài blog sửa theo từng khối (components/BlockEditor).
// Sửa được chữ, đường dẫn, ảnh, video (YouTube, Vimeo), màu chữ, màu nền, icon ở hàng "Theo dõi"; ẩn được cả khối.
// Hàng "Theo dõi": thêm icon mới, ẩn icon gốc, kéo thả đổi thứ tự (luật iconrow).
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { editKey, embedUrl, parseIconRow, type AddedIcon, type Edit, type IconRow } from "@/lib/site-edits";
import { ICONS, ICON_LABELS } from "@/components/SocialLinks";
import DragList from "@/components/DragList";
import { SITE } from "@/lib/site";
import { createImageUpload } from "@/app/admin/actions";

const SKIP = "script,style,textarea,input,select,[data-site-editor],[contenteditable]";
// Nhớ giá trị gốc của từng chỗ đã thay, để sửa lại hoặc khôi phục được.
const origText = new WeakMap<Text, string>();
// Chỗ admin đang gõ thử: không áp lại lên nó, kẻo chữ đang gõ bị đè.
let editing: Text | null = null;
// Khối admin đang thử màu: không áp lại màu đã lưu lên nó.
let previewing: HTMLElement | null = null;

/** Bộ chọn CSS ổn định của một khối: đi từ khối lên tới body. */
function selectorOf(el: Element) {
  const parts: string[] = [];
  for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
    if (n.id) { parts.unshift(`#${CSS.escape(n.id)}`); return parts.join(" > "); }
    const tag = n.tagName.toLowerCase();
    const same = n.parentElement ? [...n.parentElement.children].filter((c) => c.tagName === n!.tagName) : [n];
    parts.unshift(same.length > 1 ? `${tag}:nth-of-type(${same.indexOf(n) + 1})` : tag);
  }
  return `body > ${parts.join(" > ")}`;
}

const textNodes = (root: Node) => {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const out: Text[] = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = n as Text;
    if (t.data.trim() && !t.parentElement?.closest(SKIP)) out.push(t);
  }
  return out;
};

function apply(edits: Edit[], path: string) {
  const here = edits.filter((e) => e.page === "*" || e.page === path);
  // Luật riêng của trang đè luật chung.
  here.sort((a, b) => Number(a.page !== "*") - Number(b.page !== "*"));
  const text = new Map(here.filter((e) => e.kind === "text").map((e) => [e.from, e.to]));
  for (const n of textNodes(document.body)) {
    if (n === editing) continue;
    const raw = origText.get(n) ?? n.data;
    const to = text.get(raw.trim());
    const next = to === undefined ? raw : raw.replace(raw.trim(), () => to);
    if (to !== undefined) origText.set(n, raw);
    if (to === undefined && !origText.has(n)) continue;
    if (n.data !== next) n.data = next;
  }
  for (const attr of ["href", "src"] as const) {
    const map = new Map(here.filter((e) => e.kind === attr).map((e) => [e.from, e.to]));
    for (const el of document.querySelectorAll<HTMLElement>(`[${attr}]`)) {
      if (el.closest("[data-site-editor]") || el.tagName === "SCRIPT") continue;
      const key = `orig${attr}`;
      const orig = el.dataset[key] ?? el.getAttribute(attr)!;
      const to = map.get(orig);
      if (to === undefined && el.dataset[key] === undefined) continue;
      el.dataset[key] = orig;
      if (el.getAttribute(attr) !== (to ?? orig)) el.setAttribute(attr, to ?? orig);
      if (attr === "src" && to !== undefined) el.removeAttribute("srcset");
    }
  }
  const rowEdit = here.find((e) => e.kind === "iconrow");
  applyRow(rowEdit ? parseIconRow(rowEdit.to) : null);
  applyIcons(here.filter((e) => e.kind === "icon"));
  const hidden = new Set<Element>();
  for (const e of here.filter((x) => x.kind === "hide")) {
    try { const el = document.querySelector(e.from); if (el) hidden.add(el); } catch { /* bộ chọn cũ không còn khớp */ }
  }
  for (const el of document.querySelectorAll<HTMLElement>("[data-edit-hidden]")) if (!hidden.has(el)) { el.style.display = ""; delete el.dataset.editHidden; }
  for (const el of hidden as Set<HTMLElement>) { el.dataset.editHidden = "1"; el.style.display = "none"; }
  for (const [kind, prop] of [["color", "color"], ["bg", "background"]] as const) {
    const want = new Map<HTMLElement, string>();
    for (const e of here.filter((x) => x.kind === kind)) {
      try { const el = document.querySelector<HTMLElement>(e.from); if (el) want.set(el, e.to); } catch { /* bộ chọn cũ không còn khớp */ }
    }
    const mark = kind === "color" ? "editColor" : "editBg";
    for (const el of document.querySelectorAll<HTMLElement>(`[data-edit-${kind}]`)) {
      if (!want.has(el) && el !== previewing) { el.style[prop] = el.dataset[mark] === "-" ? "" : el.dataset[mark]!; delete el.dataset[mark]; }
    }
    for (const [el, to] of want) {
      if (el === previewing) continue;
      if (el.dataset[mark] === undefined) el.dataset[mark] = el.style[prop] || "-";
      if (el.style[prop] !== to) el.style[prop] = to;
    }
  }
}

/** Vẽ hình một icon (có sẵn hoặc ảnh) cỡ size; icon có sẵn chép từ bộ hình giấu trong trang. null = bộ hình chưa sẵn. */
function iconNode(src: string, size: string): HTMLElement | SVGElement | null {
  let node: HTMLElement | SVGElement;
  if (src.startsWith("builtin:")) {
    const name = src.slice(8);
    const tpl = document.getElementById(`site-icon-${name}`);
    if (!tpl) return null;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", `ic ic-${name}`);
    svg.innerHTML = tpl.innerHTML;
    node = svg;
  } else {
    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.className = "ic-img";
    node = img;
  }
  node.setAttribute("width", size);
  node.setAttribute("height", size);
  node.setAttribute("aria-hidden", "true");
  return node;
}

/** Hàng "Theo dõi": chèn icon admin thêm, ẩn icon gốc đã ẩn, xếp thứ tự bằng CSS order (không dời nút của React). */
function applyRow(row: IconRow | null) {
  const sig = row ? JSON.stringify(row) : "";
  for (const span of document.querySelectorAll<HTMLElement>(".social-links")) {
    if (span.closest("[data-site-editor]") || (span.dataset.rowSig ?? "") === sig) continue;
    for (const a of span.querySelectorAll("a[data-added-icon]")) a.remove();
    const size = span.querySelector("a[data-social] svg")?.getAttribute("width") ?? "32";
    let ready = true;
    for (const it of row?.added ?? []) {
      const node = iconNode(it.icon, size);
      if (!node) { ready = false; continue; }
      const a = document.createElement("a");
      a.href = it.url;
      if (/^https?:/i.test(it.url)) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
      a.className = `social-icon social-added${it.icon.startsWith("builtin:") ? ` social-${it.icon.slice(8)}` : ""}`;
      a.dataset.social = it.id;
      a.dataset.addedIcon = "1";
      a.setAttribute("aria-label", it.name);
      a.title = it.name;
      a.append(node);
      span.append(a);
    }
    const hidden = new Set(row?.hidden ?? []);
    const order = new Map((row?.order ?? []).map((k, i) => [k, i]));
    [...span.querySelectorAll<HTMLElement>("a[data-social]")].forEach((a, i) => {
      const k = a.dataset.social!;
      a.style.display = hidden.has(k) ? "none" : "";
      a.style.order = row ? String(order.get(k) ?? 1000 + i) : "";
    });
    if (ready) span.dataset.rowSig = sig; else delete span.dataset.rowSig; // bộ hình chưa vẽ xong: lần áp sau làm tiếp
  }
}

/** Icon ở hàng "Theo dõi" (components/SocialLinks): giấu icon gốc, chèn icon có sẵn khác hoặc ảnh admin tải lên ngay cạnh. */
function applyIcons(icons: Edit[]) {
  const want = new Map(icons.map((e) => [e.from, e.to]));
  for (const a of document.querySelectorAll<HTMLElement>("a[data-social]")) {
    if (a.closest("[data-site-editor]")) continue;
    const to = want.get(a.dataset.social!) ?? "";
    const orig = a.querySelector<SVGElement>("svg:not([data-edit-icon])");
    const added = a.querySelector<HTMLElement | SVGElement>("[data-edit-icon]");
    if ((added?.dataset.editIcon ?? "") === to) continue;
    added?.remove();
    if (!orig) continue;
    if (!to) { orig.style.display = ""; continue; }
    const size = orig.getAttribute("width") ?? "32";
    let node: HTMLElement | SVGElement | null = null;
    if (to.startsWith("builtin:")) {
      const name = to.slice(8);
      const src = document.getElementById(`site-icon-${name}`);
      if (!src) continue; // bộ icon chưa vẽ xong; lần áp sau sẽ làm
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("class", `ic ic-${name}`);
      svg.innerHTML = src.innerHTML;
      node = svg;
    } else {
      const img = document.createElement("img");
      img.src = to;
      img.alt = "";
      img.className = "ic-img";
      node = img;
    }
    node.setAttribute("width", size);
    node.setAttribute("height", size);
    node.setAttribute("aria-hidden", "true");
    node.dataset.editIcon = to;
    orig.style.display = "none";
    orig.after(node);
  }
}

/** Màu đang hiện của một khối, dạng #rrggbb (trong suốt → null). */
function hexOf(css: string): string | null {
  const m = css.match(/rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)(?:[ ,/]+([\d.]+))?/);
  if (!m || (m[4] !== undefined && Number(m[4]) === 0)) return null;
  return `#${[m[1], m[2], m[3]].map((x) => Number(x).toString(16).padStart(2, "0")).join("")}`;
}

/** Khung video gần chỗ bấm: chính nó, hoặc khung nằm trong khối vừa bấm. */
function mediaAt(el: HTMLElement, x: number, y: number): HTMLIFrameElement | HTMLVideoElement | null {
  const own = el.closest<HTMLIFrameElement | HTMLVideoElement>("iframe,video");
  if (own) return own;
  for (const m of el.querySelectorAll<HTMLIFrameElement | HTMLVideoElement>("iframe,video")) {
    const r = m.getBoundingClientRect();
    if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return m;
  }
  return null;
}

type Media = HTMLIFrameElement | HTMLVideoElement;
type Target = { social: string | null; el: HTMLElement; node: Text | null; shown: string; text: string; textFrom: string; link: HTMLAnchorElement | null; img: HTMLImageElement | null; media: Media | null; block: HTMLElement; color: string; bg: string; style: { color: string; background: string } };

const EMPTY_ROW: IconRow = { order: [], hidden: [], added: [] };

/** Mọi ô của hàng theo thứ tự: icon gốc rồi icon thêm, xếp theo order đã lưu. */
function rowKeys(r: IconRow) {
  const all = [...SITE.social.map((s) => s.key), ...r.added.map((a) => a.id)];
  const at = new Map(r.order.map((k, i) => [k, i]));
  return all.map((k, i) => ({ k, i })).sort((a, b) => (at.get(a.k) ?? 1000 + a.i) - (at.get(b.k) ?? 1000 + b.i)).map((x) => x.k);
}

/** Hàng kèm icon đang thêm hoặc sửa (để xem thử ngay trên trang). */
function rowWithForm(r: IconRow, f: AddedIcon | null): IconRow {
  if (!f) return r;
  const has = r.added.some((a) => a.id === f.id);
  const item = { ...f, name: f.name.trim() || "Icon mới", url: f.url.trim() || "#" };
  if (!f.icon) return r;
  return { ...r, added: has ? r.added.map((a) => (a.id === f.id ? item : a)) : [...r.added, item] };
}

function moveItem<T>(list: T[], from: number, to: number) {
  const out = [...list];
  const [x] = out.splice(from, 1);
  out.splice(Math.max(0, Math.min(out.length, to)), 0, x);
  return out;
}

/** Hình nhỏ của một icon trong bảng sửa. */
function IconPreview({ src }: { src: string }) {
  if (src.startsWith("builtin:")) {
    const k = src.slice(8);
    return <span className="social-icon"><svg viewBox="0 0 24 24" width={26} height={26} className={`ic ic-${k}`}>{ICONS[k]}</svg></span>;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <span className="social-icon"><img src={src} alt="" width={26} height={26} className="ic-img" /></span>;
}

// Các phần của trang có nút ✎ riêng (chỉ phần ngoài cùng; phần lồng bên trong sửa chung với phần ngoài).
const PARTS = "header.top, footer, main section, main .card, main [class*='hero'], main .wrap > h1";

export default function SiteEdits({ admin }: { admin: boolean }) {
  const path = usePathname();
  const [edits, setEdits] = useState<Edit[]>([]);
  const [scope, setScope] = useState<HTMLElement | null>(null); // phần trang đang sửa (bấm ✎ ở góc)
  const on = !!scope;
  const [target, setTarget] = useState<Target | null>(null);
  const [text, setText] = useState("");
  const [href, setHref] = useState("");
  const [src, setSrc] = useState("");
  const [video, setVideo] = useState("");
  const [color, setColor] = useState<string | null>(null);
  const [bg, setBg] = useState<string | null>(null);
  const [everywhere, setEverywhere] = useState(false);
  const [icon, setIcon] = useState<string | null>(null); // icon đang chọn thử: "builtin:…", link ảnh, hoặc "" = về icon gốc
  const [msg, setMsg] = useState("");
  const [draft, setDraft] = useState<IconRow | null>(null); // hàng "Theo dõi" đang sửa (null = không mở)
  const [form, setForm] = useState<AddedIcon | null>(null); // icon mới đang thêm hoặc đang sửa
  // Sửa một icon gốc của hàng "Theo dõi": link và hình ("" = hình gốc).
  const [base, setBase] = useState<{ key: string; url: string; icon: string } | null>(null);
  const openAdded = useRef<(id: string) => void>(() => {});
  const outlined = useRef<HTMLElement | null>(null);
  const current = useRef<Target | null>(null); // bản mới nhất, vì bộ bắt cú bấm giữ bản cũ của target
  const setScopeRef = useRef<(e: HTMLElement) => void>(() => {});
  setScopeRef.current = (e) => { select(null); setScope(e); };

  useEffect(() => {
    fetch("/api/site-edits").then((r) => (r.ok ? r.json() : [])).then(setEdits).catch(() => {});
  }, []);

  // Áp lại mỗi khi trang tự vẽ lại (chuyển trang, đổi ngôn ngữ, tải thêm).
  useEffect(() => {
    let frame = 0;
    let shown = target?.social && icon !== null
      ? [...edits.filter((e) => !(e.kind === "icon" && e.from === target.social)), ...(icon ? [{ page: "*", kind: "icon" as const, from: target.social, to: icon }] : [])]
      : edits;
    if (base) shown = [...shown.filter((e) => !(e.kind === "icon" && e.from === base.key)), ...(base.icon ? [{ page: "*", kind: "icon" as const, from: base.key, to: base.icon }] : [])];
    if (draft) shown = [...shown.filter((e) => e.kind !== "iconrow"), { page: "*", kind: "iconrow", from: "row", to: JSON.stringify(rowWithForm(draft, form)) }];
    const run = () => { frame = 0; apply(shown, path); };
    const o = new MutationObserver(() => { frame ||= requestAnimationFrame(run); });
    run();
    if (shown.length) o.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => { o.disconnect(); cancelAnimationFrame(frame); };
  }, [edits, path, icon, target, draft, form, base]);

  function select(t: Target | null) {
    // Bỏ chọn mà chưa lưu: trả chữ về như cũ (bản đã lưu sẽ được áp lại ngay sau đó).
    const old = current.current;
    if (old?.node && old.node !== t?.node && old.node.data !== old.shown) old.node.data = old.shown;
    if (old && old.block !== t?.block) { old.block.style.color = old.style.color; old.block.style.background = old.style.background; }
    current.current = t;
    previewing = t?.block ?? null;
    editing = t?.node ?? null;
    if (outlined.current) outlined.current.style.outline = "";
    outlined.current = t?.el ?? null;
    if (t) t.el.style.outline = "3px dashed #f97316";
    setTarget(t);
    setMsg("");
    setEverywhere(!!t?.el.closest("header.top, footer, .social-links"));
    setText(t?.text ?? "");
    setHref(t?.link?.getAttribute("href") ?? "");
    setSrc(t?.img?.getAttribute("src") ?? "");
    setVideo(t?.media?.getAttribute("src") ?? "");
    setColor(null);
    setBg(null);
    setIcon(null);
  }

  // Nút ✎ ở góc phải trên mỗi phần của trang (bỏ qua phần có khối bài học/blog, vì chúng có ✎ riêng từng khối).
  useEffect(() => {
    if (!admin) return;
    let frame = 0;
    const run = () => {
      frame = 0;
      const all = [...document.querySelectorAll<HTMLElement>(PARTS)].filter((e) => !e.closest("[data-site-editor]") && !e.querySelector(".lb") && !e.closest(".lb") && e.getClientRects().length > 0);
      const roots = all.filter((e) => !all.some((o) => o !== e && o.contains(e)));
      for (const e of document.querySelectorAll<HTMLElement>(".se-part")) if (!roots.includes(e)) { e.classList.remove("se-part"); e.querySelector(":scope > .se-pen")?.remove(); }
      for (const e of roots) {
        if (e.querySelector(":scope > .se-pen")) continue;
        if (getComputedStyle(e).position === "static") e.style.position = "relative";
        e.classList.add("se-part");
        const b = document.createElement("button");
        b.type = "button";
        b.className = "se-pen";
        b.title = "Sửa phần này";
        b.textContent = "✎";
        b.setAttribute("data-site-editor", "");
        b.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation(); setScopeRef.current(e); };
        e.append(b);
      }
    };
    run();
    const o = new MutationObserver(() => { frame ||= requestAnimationFrame(run); });
    o.observe(document.body, { childList: true, subtree: true });
    return () => { o.disconnect(); cancelAnimationFrame(frame); };
  }, [admin, path]);

  useEffect(() => {
    if (!scope) return;
    scope.classList.add("se-scope");
    // Khung video nuốt cú bấm; khi đang sửa thì cho cú bấm đi xuyên qua để chọn được video.
    const css = document.createElement("style");
    css.textContent = ".se-scope iframe,.se-scope video{pointer-events:none!important}";
    document.head.append(css);
    const click = (ev: MouseEvent) => {
      const el = ev.target as HTMLElement;
      if (el.closest("[data-site-editor]") || !scope.contains(el)) return;
      ev.preventDefault();
      ev.stopPropagation();
      const added = el.closest<HTMLElement>("a[data-added-icon]");
      if (added) { openAdded.current(added.dataset.social!); return; }
      // Đoạn chữ đang thấy nằm gần chỗ bấm nhất.
      const nodes = textNodes(el).filter((n) => n.parentElement!.offsetParent !== null);
      const near = (n: Text) => {
        const r = document.createRange(); r.selectNodeContents(n);
        return Math.min(...[...r.getClientRects()].map((b) => Math.hypot(Math.max(b.left - ev.clientX, 0, ev.clientX - b.right), Math.max(b.top - ev.clientY, 0, ev.clientY - b.bottom))), 1e9);
      };
      const node = nodes.sort((a, b) => near(a) - near(b))[0] ?? null;
      const media = mediaAt(el, ev.clientX, ev.clientY);
      const block = (media ?? node?.parentElement ?? el) as HTMLElement;
      const cs = getComputedStyle(block);
      select({
        media,
        block,
        color: hexOf(cs.color) ?? "#000000",
        bg: hexOf(cs.backgroundColor) ?? "#ffffff",
        style: { color: block.style.color, background: block.style.background },
        el: media ?? node?.parentElement ?? el,
        node,
        shown: node?.data ?? "",
        text: node?.data.trim() ?? "",
        textFrom: node ? (origText.get(node) ?? node.data).trim() : "",
        link: el.closest("a"),
        img: el instanceof HTMLImageElement && !el.dataset.editIcon ? el : null,
        social: el.closest<HTMLElement>("a[data-social]")?.dataset.social ?? null,
      });
    };
    // Nghe ở window để chạy trước mọi bộ bắt sự kiện khác (chạm-tra từ, liên kết).
    window.addEventListener("click", click, true);
    return () => { window.removeEventListener("click", click, true); css.remove(); scope.classList.remove("se-scope"); };
  }, [scope]);

  async function send(edit: Edit, remove = false) {
    const res = await fetch("/api/site-edits", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ edit, remove }) });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error ?? "Không lưu được");
    setEdits(data as Edit[]);
  }

  async function run(job: () => Promise<void>, done: string) {
    setMsg("Đang lưu…");
    try { await job(); setMsg(done); } catch (e) { setMsg((e as Error).message); }
  }

  const page = () => (everywhere ? "*" : path);

  // Sửa cho mọi trang thì bỏ luật riêng từng trang của cùng chỗ đó, kẻo luật riêng đè lên.
  const dropPageRules = async (kind: "href" | "src" | "text", from: string) => {
    for (const e of edits.filter((x) => x.kind === kind && x.from === from && x.page !== "*")) await send(e, true);
  };

  function openBase(key: string) {
    const url = SITE.social.find((x) => x.key === key)!.url;
    const rules = edits.filter((e) => e.kind === "href" && e.from === url);
    setForm(null);
    setBase({ key, url: (rules.find((e) => e.page === "*") ?? rules.find((e) => e.page === path))?.to ?? url, icon: edits.find((e) => e.kind === "icon" && e.from === key)?.to ?? "" });
    setMsg("");
  }

  async function saveBase(b: { key: string; url: string; icon: string }) {
    const orig = SITE.social.find((x) => x.key === b.key)!.url;
    const url = b.url.trim();
    const hadUrl = edits.find((e) => e.kind === "href" && e.from === orig && e.page === "*");
    const hadIcon = edits.find((e) => e.kind === "icon" && e.from === b.key);
    if (url !== orig) await send({ page: "*", kind: "href", from: orig, to: url });
    else if (hadUrl) await send(hadUrl, true);
    await dropPageRules("href", orig);
    if (b.icon && b.icon !== hadIcon?.to) await send({ page: "*", kind: "icon", from: b.key, to: b.icon });
    else if (!b.icon && hadIcon) await send(hadIcon, true);
  }

  async function uploadIcon(file: File, use: (url: string) => void = setIcon) {
    if (file.size > 2 * 1024 * 1024) return setMsg("Ảnh lớn hơn 2MB. Hãy dùng ảnh vuông nhỏ hơn.");
    setMsg("Đang tải ảnh…");
    try {
      const { path: p, token, publicUrl } = await createImageUpload(file.name || "icon.png", file.type);
      const { createClient } = await import("@supabase/supabase-js"); // chỉ tải khi admin tải ảnh
      const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      const { error } = await sb.storage.from("lesson-images").uploadToSignedUrl(p, token, file, { contentType: file.type });
      if (error) throw error;
      use(publicUrl);
      setMsg("Đã tải ảnh. Bấm Lưu để giữ.");
    } catch (e) {
      setMsg(`Tải ảnh thất bại: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  // Bộ icon có sẵn, giấu đi: dùng để chép hình khi admin đổi icon (mọi người đều cần để thấy icon đã đổi).
  const usedIcons = new Set(edits.filter((e) => e.kind === "icon" && e.to.startsWith("builtin:")).map((e) => e.to.slice(8)));
  if (icon?.startsWith("builtin:")) usedIcons.add(icon.slice(8));
  if (base?.icon.startsWith("builtin:")) usedIcons.add(base.icon.slice(8));
  const savedRow = parseIconRow(edits.find((e) => e.kind === "iconrow")?.to ?? "") ?? EMPTY_ROW;
  for (const it of [...savedRow.added, ...(draft?.added ?? []), ...(form ? [form] : [])]) if (it.icon.startsWith("builtin:")) usedIcons.add(it.icon.slice(8));
  const sprite = usedIcons.size > 0 && (
    <svg aria-hidden="true" style={{ display: "none" }} data-site-editor>
      {[...usedIcons].filter((k) => ICONS[k]).map((k) => <g key={k} id={`site-icon-${k}`}>{ICONS[k]}</g>)}
    </svg>
  );

  const openRow = (r: IconRow = savedRow) => { select(null); setDraft(structuredClone(r)); setForm(null); setBase(null); setMsg(""); };
  openAdded.current = (id) => { const r = savedRow; openRow(r); const it = r.added.find((a) => a.id === id); if (it) setForm({ ...it }); };
  const rowItems = draft ? rowKeys(draft) : [];
  const moveRow = (from: number, to: number) => setDraft((d) => d && { ...d, order: moveItem(rowKeys(d), from, to) });
  const saveRow = () => run(async () => {
    if (!draft) return;
    const r = rowWithForm(draft, form);
    if (form && (!form.name.trim() || !form.url.trim() || !form.icon)) throw new Error("Icon mới cần đủ tên, đường dẫn và hình.");
    const same = JSON.stringify(r) === JSON.stringify(EMPTY_ROW);
    const had = edits.find((e) => e.kind === "iconrow");
    if (base && !base.url.trim()) throw new Error("Đường dẫn không được để trống.");
    if (same) { if (had) await send(had, true); }
    else await send({ page: "*", kind: "iconrow", from: "row", to: JSON.stringify({ ...r, order: rowKeys(r) }) });
    if (base) await saveBase(base);
    setDraft(null); setForm(null); setBase(null);
  }, "Đã lưu hàng icon ✓");

  const save = () => run(async () => {
    const t = target!;
    if (t.node && text.trim() !== t.text) await send({ page: page(), kind: "text", from: t.textFrom, to: text.trim() });
    for (const [attr, el, value] of [["href", t.link, href], ["src", t.img, src]] as const) {
      if (!el || value === el.getAttribute(attr)) continue;
      const from = el.dataset[`orig${attr}`] ?? el.getAttribute(attr)!;
      await send({ page: page(), kind: attr, from, to: value.trim() });
      if (everywhere) await dropPageRules(attr, from);
    }
    if (t.media && video.trim() && video !== t.media.getAttribute("src")) {
      const from = t.media.dataset.origsrc ?? t.media.getAttribute("src")!;
      await send({ page: page(), kind: "src", from, to: t.media instanceof HTMLIFrameElement ? embedUrl(video) : video.trim() });
    }
    const sel = (color || bg) ? selectorOf(t.block) : "";
    if (color) await send({ page: path, kind: "color", from: sel, to: color });
    if (bg) await send({ page: path, kind: "bg", from: sel, to: bg });
    if (t.social && icon !== null) {
      const had = edits.find((e) => e.kind === "icon" && e.from === t.social);
      if (icon) await send({ page: "*", kind: "icon", from: t.social, to: icon });
      else if (had) await send(had, true);
      setIcon(null);
    }
    if (color || bg) { previewing = null; t.style = { color: t.block.style.color, background: t.block.style.background }; setColor(null); setBg(null); }
  }, "Đã lưu ✓");

  const hide = () => run(async () => {
    const el = (target!.link ?? target!.img ?? target!.el) as HTMLElement;
    await send({ page: path, kind: "hide", from: selectorOf(el), to: "" });
    select(null);
  }, "Đã ẩn ✓");

  if (!admin) return sprite || null;
  const currentIcon = target?.social ? (icon ?? edits.find((e) => e.kind === "icon" && e.from === target.social)?.to ?? "") : "";
  const mine = edits.filter((e) => e.page === "*" || e.page === path);

  return (
    <div data-site-editor data-no-wordtap style={{ position: "fixed", left: 12, bottom: 12, zIndex: 100000, maxWidth: "min(360px, calc(100vw - 24px))" }}>
      {sprite}
      {on && (
        <div className="card" style={{ marginBottom: 8, maxHeight: "60vh", overflow: "auto", boxShadow: "0 8px 30px rgba(0,0,0,.25)" }}>
          {!target ? (
            draft ? null : (
              <>
                <p className="small">👆 Bấm vào chữ, nút, đường dẫn, ảnh hoặc video cần sửa. Đổi màu chữ và màu nền ở cùng chỗ.</p>
                <button type="button" className="btn ghost small" onClick={() => openRow()}>🔗 Hàng icon “Theo dõi”: thêm, ẩn, kéo thả</button>
              </>
            )
          ) : (
            <>
              {target.node && (
                <label className="small">Chữ
                  <textarea rows={3} value={text} style={{ width: "100%", minHeight: 0 }}
                    onChange={(e) => { setText(e.target.value); target.node!.data = e.target.value; }} />
                </label>
              )}
              {target.link && <label className="small">Đường dẫn<input value={href} onChange={(e) => setHref(e.target.value)} style={{ width: "100%" }} /></label>}
              {target.social && (
                <div className="small" style={{ margin: "6px 0" }}>
                  Icon (đổi ở mọi trang)
                  <div className="icon-pick">
                    {Object.keys(ICONS).map((k) => {
                      const val = k === target.social ? "" : `builtin:${k}`;
                      return (
                        <button key={k} type="button" title={ICON_LABELS[k] ?? k} aria-label={ICON_LABELS[k] ?? k}
                          aria-pressed={currentIcon === val} onClick={() => setIcon(val)}>
                          <svg viewBox="0 0 24 24" width={30} height={30} className={`ic ic-${k}`}>{ICONS[k]}</svg>
                        </button>
                      );
                    })}
                  </div>
                  <div className="row" style={{ gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                    <label className="btn ghost small" style={{ cursor: "pointer" }}>
                      Tải ảnh lên…
                      <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => e.target.files?.[0] && uploadIcon(e.target.files[0])} />
                    </label>
                    {currentIcon && <button type="button" className="btn ghost small" onClick={() => setIcon("")}>Về icon gốc</button>}
                  </div>
                  <input placeholder="hoặc dán link ảnh https://…" value={currentIcon.startsWith("builtin:") ? "" : currentIcon}
                    onChange={(e) => setIcon(e.target.value.trim())} style={{ width: "100%", marginTop: 6 }} />
                  <span className="muted">Nên dùng ảnh vuông, nền đặc.</span>
                  <button type="button" className="btn ghost small" style={{ marginTop: 6 }} onClick={() => openRow()}>🔗 Thêm icon mới, ẩn hoặc kéo thả đổi chỗ</button>
                </div>
              )}
              {target.img && <label className="small">Địa chỉ ảnh<input value={src} onChange={(e) => setSrc(e.target.value)} style={{ width: "100%" }} /></label>}
              {target.media && (
                <label className="small">Link video (dán link YouTube hoặc Vimeo)
                  <input value={video} onChange={(e) => setVideo(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" style={{ width: "100%" }} />
                </label>
              )}
              <div className="row small" style={{ gap: 10, flexWrap: "wrap", margin: "4px 0" }}>
                <label className="row" style={{ gap: 4 }}>Màu chữ
                  <input type="color" value={color ?? target.color} style={{ width: 36, padding: 0 }}
                    onChange={(e) => { setColor(e.target.value); target.block.style.color = e.target.value; }} />
                </label>
                <label className="row" style={{ gap: 4 }}>Màu nền
                  <input type="color" value={bg ?? target.bg} style={{ width: 36, padding: 0 }}
                    onChange={(e) => { setBg(e.target.value); target.block.style.background = e.target.value; }} />
                </label>
              </div>
              <label className="small" style={{ display: "block" }}><input type="checkbox" style={{ width: "auto", marginRight: 6 }} checked={everywhere} onChange={(e) => setEverywhere(e.target.checked)} /> Áp dụng cho mọi trang</label>
              <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
                <button type="button" className="btn small" onClick={save}>Lưu</button>
                <button type="button" className="btn ghost small" onClick={hide}>Ẩn khối này</button>
                <button type="button" className="btn ghost small" onClick={() => select(null)}>Huỷ</button>
              </div>
            </>
          )}
          {draft && (
            <div className="small" data-no-wordtap>
              <strong>Hàng icon “Theo dõi”</strong> (áp ở mọi trang)
              <p className="muted" style={{ margin: "4px 0" }}>Giữ ⋮⋮ rồi kéo để đổi chỗ (trên điện thoại bấm ↑ ↓). Trang thay đổi ngay để anh xem thử, bấm Lưu mới giữ.</p>
              <DragList items={rowItems} keyOf={(k) => k} onMove={moveRow}>
                {(k) => {
                  const builtIn = SITE.social.find((x) => x.key === k);
                  const added = draft.added.find((a) => a.id === k);
                  const shownIcon = added?.icon ?? ((base?.key === k ? base.icon : edits.find((e) => e.kind === "icon" && e.from === k)?.to) || `builtin:${k}`);
                  const off = draft.hidden.includes(k);
                  return (
                    <div className="row" style={{ gap: 6, alignItems: "center", justifyContent: "space-between", opacity: off ? 0.45 : 1 }}>
                      <span className="row" style={{ gap: 6, alignItems: "center", minWidth: 0 }}>
                        <IconPreview src={shownIcon} />
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{added?.name ?? builtIn?.name ?? k}{off ? " (ẩn)" : ""}</span>
                      </span>
                      <span className="row" style={{ gap: 4 }}>
                        {added ? (
                          <>
                            <button type="button" className="btn ghost small" onClick={() => { setBase(null); setForm({ ...added }); }}>Sửa</button>
                            <button type="button" className="btn ghost small" onClick={() => { setDraft({ ...draft, added: draft.added.filter((a) => a.id !== k), order: draft.order.filter((x) => x !== k) }); if (form?.id === k) setForm(null); }}>Xoá</button>
                          </>
                        ) : (
                          <>
                            <button type="button" className="btn ghost small" onClick={() => openBase(k)}>Sửa</button>
                            <button type="button" className="btn ghost small" onClick={() => setDraft({ ...draft, hidden: off ? draft.hidden.filter((x) => x !== k) : [...draft.hidden, k] })}>{off ? "Hiện" : "Ẩn"}</button>
                          </>
                        )}
                      </span>
                    </div>
                  );
                }}
              </DragList>
              {base && (
                <div className="card" style={{ marginTop: 8, padding: 10 }}>
                  <strong>Sửa icon {SITE.social.find((x) => x.key === base.key)?.name}</strong>
                  <label>Đường dẫn<input value={base.url} placeholder="https://…, mailto:… hoặc tel:…" onChange={(e) => setBase({ ...base, url: e.target.value })} style={{ width: "100%" }} /></label>
                  Hình icon
                  <div className="icon-pick">
                    {Object.keys(ICONS).map((k) => {
                      const val = k === base.key ? "" : `builtin:${k}`;
                      return (
                        <button key={k} type="button" title={ICON_LABELS[k] ?? k} aria-label={ICON_LABELS[k] ?? k}
                          aria-pressed={base.icon === val} onClick={() => setBase({ ...base, icon: val })}>
                          <svg viewBox="0 0 24 24" width={30} height={30} className={`ic ic-${k}`}>{ICONS[k]}</svg>
                        </button>
                      );
                    })}
                  </div>
                  <label className="btn ghost small" style={{ cursor: "pointer" }}>
                    Tải ảnh lên…
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => e.target.files?.[0] && uploadIcon(e.target.files[0], (url) => setBase((b) => b && { ...b, icon: url }))} />
                  </label>
                  <p className="muted" style={{ margin: "6px 0 0" }}>Bấm "Lưu hàng icon" bên dưới để giữ.</p>
                </div>
              )}
              {form ? (
                <div className="card" style={{ marginTop: 8, padding: 10 }}>
                  <strong>{draft.added.some((a) => a.id === form.id) ? "Sửa icon" : "Icon mới"}</strong>
                  <label>Tên (hiện khi rê chuột)<input value={form.name} maxLength={40} placeholder="vd: Telegram" onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ width: "100%" }} /></label>
                  <label>Đường dẫn<input value={form.url} placeholder="https://…, mailto:… hoặc tel:…" onChange={(e) => setForm({ ...form, url: e.target.value })} style={{ width: "100%" }} /></label>
                  Hình icon
                  <div className="icon-pick">
                    {Object.keys(ICONS).map((k) => (
                      <button key={k} type="button" title={ICON_LABELS[k] ?? k} aria-label={ICON_LABELS[k] ?? k}
                        aria-pressed={form.icon === `builtin:${k}`} onClick={() => setForm({ ...form, icon: `builtin:${k}`, name: form.name || (ICON_LABELS[k] ?? k) })}>
                        <svg viewBox="0 0 24 24" width={30} height={30} className={`ic ic-${k}`}>{ICONS[k]}</svg>
                      </button>
                    ))}
                  </div>
                  <div className="row" style={{ gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                    <label className="btn ghost small" style={{ cursor: "pointer" }}>
                      Tải ảnh lên…
                      <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => e.target.files?.[0] && uploadIcon(e.target.files[0], (url) => setForm((f) => f && { ...f, icon: url }))} />
                    </label>
                    {form.icon && !form.icon.startsWith("builtin:") && <IconPreview src={form.icon} />}
                  </div>
                  <input placeholder="hoặc dán link ảnh https://…" value={form.icon.startsWith("builtin:") ? "" : form.icon}
                    onChange={(e) => setForm({ ...form, icon: e.target.value.trim() })} style={{ width: "100%", marginTop: 6 }} />
                  <span className="muted">Nên dùng ảnh vuông, nền đặc. Icon mới nằm cuối hàng, kéo thả để đổi chỗ.</span>
                  <div className="row" style={{ gap: 6, marginTop: 6 }}>
                    <button type="button" className="btn ghost small" onClick={() => setForm(null)}>Bỏ icon này</button>
                  </div>
                </div>
              ) : (
                <button type="button" className="btn ghost small" style={{ marginTop: 8 }}
                  onClick={() => { setBase(null); setForm({ id: `n-${Date.now().toString(36)}`, name: "", url: "", icon: "" }); }}>＋ Thêm icon mới</button>
              )}
              <div className="row" style={{ gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                <button type="button" className="btn small" onClick={saveRow}>Lưu hàng icon</button>
                <button type="button" className="btn ghost small" onClick={() => { setDraft(null); setForm(null); setBase(null); setMsg(""); }}>Huỷ</button>
                {edits.some((e) => e.kind === "iconrow") && <button type="button" className="btn ghost small" onClick={() => { setDraft(structuredClone(EMPTY_ROW)); setForm(null); setBase(null); }}>Về như ban đầu</button>}
              </div>
            </div>
          )}
          {msg && <p className="small">{msg}</p>}
          {mine.length > 0 && (
            <details>
              <summary className="small">Đã sửa trên trang này ({mine.length})</summary>
              {mine.map((e) => (
                <div key={editKey(e)} className="row small" style={{ gap: 6, justifyContent: "space-between" }}>
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {e.kind === "iconrow" ? "Hàng icon “Theo dõi” (thứ tự, ẩn, thêm)" : e.kind === "hide" ? "Khối đã ẩn" : e.kind === "color" ? `Màu chữ → ${e.to}` : e.kind === "bg" ? `Màu nền → ${e.to}` : e.kind === "icon" ? `Icon ${ICON_LABELS[e.from] ?? e.from} → ${e.to.startsWith("builtin:") ? (ICON_LABELS[e.to.slice(8)] ?? e.to.slice(8)) : "ảnh riêng"}` : `${e.from} → ${e.to}`}
                  </span>
                  <button type="button" className="btn ghost small" onClick={() => run(async () => { await send(e, true); select(null); }, "Đã khôi phục ✓")}>Khôi phục</button>
                </div>
              ))}
            </details>
          )}
        </div>
      )}
      {on && <button type="button" className="btn small" onClick={() => { select(null); setBase(null); setDraft(null); setForm(null); setScope(null); }}>✕ Xong, thôi sửa</button>}
    </div>
  );
}
