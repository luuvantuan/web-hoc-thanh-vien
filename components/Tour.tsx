"use client";
// Nút "Cách dùng" ở trang chủ: khoanh sáng từng phần của trang và nói phần đó để làm gì.
// Khách lần đầu vào thì tự mở một lần (nhớ trong localStorage). Phần nào không có hoặc đang ẩn thì bỏ qua bước đó.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Step = { sel: string; title: string; text: string };

const STEPS: Step[] = [
  { sel: ".ah-next", title: "Bài tiếp theo", text: "Bấm vào đây để học tiếp đúng chỗ đang dở." },
  { sel: ".ah-week", title: "Tuần học của bạn", text: "Ngày nào có học thì ô đó mọc một mầm cây. Cố giữ chuỗi ngày liên tiếp nhé." },
  { sel: ".area-grid .area-card", title: "Chọn điều muốn học", text: "Mỗi thẻ là một mảng, ví dụ ngoại ngữ hay phổ thông. Bấm vào thẻ để xem các khoá bên trong." },
  { sel: ".area-grid .area-tiers", title: "Nhãn FREE và PREMIUM", text: "FREE là học miễn phí. PREMIUM là dành cho gói thành viên." },
  { sel: "#gia a[href='/register']", title: "Đăng ký", text: "Tạo tài khoản miễn phí trước khi vào học." },
  { sel: "header.top nav", title: "Thanh menu", text: "Khoá học, bài tập, ôn tập, luyện thi và tài khoản đều ở đây." },
  { sel: "header.top .menu-btn", title: "Nút menu", text: "Bấm ☰ để mở khoá học, bài tập, luyện thi, đăng nhập…" },
  { sel: ".app-tabs", title: "Lối tắt", text: "Trang chủ, khoá học, bài tập, ôn tập và vườn: chạm một cái là tới." },
  { sel: "header.top .theme-toggle", title: "Sáng hoặc tối", text: "Đổi nền cho đỡ mỏi mắt, nhất là khi học buổi tối." },
  { sel: ".tour-open", title: "Xem lại lúc nào cũng được", text: "Quên chỗ nào thì bấm nút này." },
];

const KEY = "tour-home";
const PAD = 6;
const GAP = 12;

const find = (sel: string) =>
  [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden");

export default function Tour({ auto }: { auto: boolean }) {
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [i, setI] = useState(0);
  const hole = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  const open = useCallback(() => {
    try { localStorage.setItem(KEY, "1"); } catch { /* chế độ riêng tư */ }
    setI(0);
    setSteps(STEPS.filter((s) => find(s.sel)));
  }, []);

  const close = useCallback(() => {
    setSteps(null);
    window.scrollTo({ top: 0 });
    opener.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!auto) return;
    try { if (localStorage.getItem(KEY)) return; } catch { return; }
    const t = setTimeout(open, 1200);
    return () => clearTimeout(t);
  }, [auto, open]);

  const place = useCallback(() => {
    const step = steps?.[i];
    const el = step && find(step.sel);
    const h = hole.current, box = tip.current;
    if (!el || !h || !box) return;
    const r = el.getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const top = Math.max(r.top - PAD, 4), bottom = Math.min(r.bottom + PAD, vh - 4);
    const left = Math.max(r.left - PAD, 4), right = Math.min(r.right + PAD, vw - 4);
    Object.assign(h.style, { top: `${top}px`, left: `${left}px`, width: `${right - left}px`, height: `${bottom - top}px` });
    const w = box.offsetWidth, ht = box.offsetHeight, cx = (left + right) / 2;
    const below = bottom + GAP + ht <= vh - 8;
    const above = top - GAP - ht >= 8;
    const x = Math.max(8, Math.min(vw - w - 8, cx - w / 2));
    box.style.left = `${x}px`;
    box.style.top = `${below ? bottom + GAP : above ? top - GAP - ht : vh - ht - 8}px`;
    box.dataset.arrow = below ? "up" : above ? "down" : "";
    box.style.setProperty("--ax", `${Math.max(16, Math.min(w - 16, cx - x))}px`);
  }, [steps, i]);

  useLayoutEffect(() => {
    const step = steps?.[i];
    if (!step) return;
    // Phần cao hơn nửa màn hình thì đưa đầu phần đó lên, còn lại đưa vào giữa. Thanh dính trên/dưới không cần cuộn.
    const el = find(step.sel);
    if (el && !el.closest("header.top, .app-tabs")) {
      const r = el.getBoundingClientRect();
      const offset = r.height > window.innerHeight / 2 ? 80 : (window.innerHeight - r.height) / 2;
      window.scrollTo({ top: window.scrollY + r.top - offset, behavior: "instant" });
    }
    place();
    tip.current?.focus({ preventScroll: true });
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { passive: true });
    return () => { window.removeEventListener("resize", place); window.removeEventListener("scroll", place); };
  }, [steps, i, place]);

  useEffect(() => {
    if (!steps) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") setI((n) => Math.min(n + 1, steps.length - 1));
      else if (e.key === "ArrowLeft") setI((n) => Math.max(n - 1, 0));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [steps, close]);

  const step = steps?.[i];
  return (
    <>
      <button type="button" ref={opener} className="btn ghost small tour-open" onClick={open}>❓ Cách dùng</button>
      {step && steps && createPortal(
        <div className="tour">
          <div className="tour-hole" ref={hole} />
          <div className="tour-tip" ref={tip} role="dialog" aria-modal="true" aria-labelledby="tour-title" tabIndex={-1}>
            <b id="tour-title">{step.title}</b>
            <p>{step.text}</p>
            <div className="tour-foot">
              <small>{i + 1}/{steps.length}</small>
              <button type="button" className="tour-skip" onClick={close}>Bỏ qua</button>
              {i > 0 && <button type="button" className="btn ghost small" onClick={() => setI(i - 1)}>Quay lại</button>}
              <button type="button" className="btn small" onClick={() => (i + 1 < steps.length ? setI(i + 1) : close())}>
                {i + 1 < steps.length ? "Tiếp" : "Xong"}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
