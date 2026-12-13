"use client";

import { useEffect, useRef, useState } from "react";

type Init = { published: boolean; publishedAt: string | null; isNew: boolean; slug: string };
type Follow = {
  ready: boolean; // đã cài SMTP
  tables: boolean; // đã chạy supabase/blog-follow.sql
  followers: number;
  send: { status: "pending" | "sending" | "sent"; recipients: number; sent_at: string | null } | null;
};

// "YYYY-MM-DDTHH:mm" theo giờ máy người dùng, cho ô datetime-local.
const toLocal = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/**
 * Hộp "Đăng bài" bên phải trình soạn blog (kiểu WordPress):
 * trạng thái, hẹn giờ đăng, nút Lưu nháp / Đăng (Cập nhật, Lên lịch), Ctrl+S để lưu, nhắc khi rời trang chưa lưu.
 */
export default function BlogPublishBox({ init, follow }: { init: Init; follow: Follow }) {
  const box = useRef<HTMLDivElement>(null);
  const [when, setWhen] = useState(init.publishedAt ? toLocal(init.publishedAt) : "");
  const [schedule, setSchedule] = useState(!!init.publishedAt && Date.parse(init.publishedAt) > Date.now());
  const [dirty, setDirty] = useState(false);

  const future = schedule && when && new Date(when).getTime() > Date.now();
  const status = !init.published ? "Nháp" : init.publishedAt && Date.parse(init.publishedAt) > Date.now() ? "Đã lên lịch" : "Đã đăng";
  const mainLabel = future ? "Lên lịch" : init.published ? "Cập nhật" : "Đăng bài";

  useEffect(() => {
    const form = box.current?.closest("form");
    if (!form) return;
    const onInput = () => setDirty(true);
    const onSubmit = () => setDirty(false);
    // Ctrl+S / Cmd+S: lưu bằng nút đúng trạng thái hiện tại (bài đã đăng thì Cập nhật, nháp thì Lưu nháp).
    const onKey = (e: KeyboardEvent) => {
      // Enter trong ô một dòng không tự gửi form (tránh lỡ tay lưu bài đã đăng thành nháp).
      const t = e.target as HTMLElement | null;
      if (e.key === "Enter" && t instanceof HTMLInputElement && t.form === form && t.type !== "submit") { e.preventDefault(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        const btn = form.querySelector<HTMLButtonElement>(`button[name="intent"][value="${init.published ? "publish" : "draft"}"]`);
        form.requestSubmit(btn ?? undefined);
      }
    };
    form.addEventListener("input", onInput);
    form.addEventListener("submit", onSubmit);
    window.addEventListener("keydown", onKey);
    return () => {
      form.removeEventListener("input", onInput);
      form.removeEventListener("submit", onSubmit);
      window.removeEventListener("keydown", onKey);
    };
  }, [init.published]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return (
    <div ref={box} className="card stack blog-side-box">
      <b>Đăng bài</b>
      <div className="small">Trạng thái: <b>{init.isNew ? "Bài mới" : status}</b>{dirty && <span className="muted"> · có thay đổi chưa lưu</span>}</div>
      <label className="inline small">
        <input type="checkbox" checked={schedule} onChange={(e) => setSchedule(e.target.checked)} /> Hẹn giờ đăng
      </label>
      {schedule && (
        <label className="small">
          Đăng lúc
          <input type="datetime-local" value={when} onChange={(e) => { setWhen(e.target.value); setDirty(true); }} />
        </label>
      )}
      {/* Giờ gửi lên máy chủ dạng ISO (có múi giờ) để không lệch giờ. */}
      <input type="hidden" name="publish_at" value={schedule && when ? new Date(when).toISOString() : ""} />
      <div className="row" style={{ gap: 8, justifyContent: "space-between" }}>
        <button className="btn small ghost" name="intent" value="draft">{init.published ? "Chuyển về nháp" : "Lưu nháp"}</button>
        <button className="btn small" name="intent" value="publish">{mainLabel}</button>
      </div>
      <FollowLine init={init} follow={follow} />
      <div className="muted small">Mẹo: Ctrl+S để lưu nhanh.</div>
    </div>
  );
}

function FollowLine({ init, follow }: { init: Init; follow: Follow }) {
  const s = follow.send;
  if (s?.status === "sent")
    return <div className="small ok-text">✓ Đã gửi email bài này cho {s.recipients} người theo dõi{s.sent_at ? ` lúc ${new Date(s.sent_at).toLocaleString("vi-VN")}` : ""}.</div>;
  if (s) return <div className="small">✉ {s.status === "sending" ? "Đang gửi email cho người theo dõi…" : "Email sẽ gửi cho người theo dõi khi bài lên."}</div>;
  if (!follow.tables) return <div className="muted small">Theo dõi blog chưa bật: cần chạy file supabase/blog-follow.sql một lần.</div>;
  if (!follow.ready) return <div className="muted small">Gửi email cho người theo dõi: chưa cài SMTP trên Vercel.</div>;
  return (
    <label className="inline small">
      {/* Bài đã đăng từ trước thì mặc định không gửi, tránh gửi lại bài cũ khi chỉ sửa chữ. */}
      <input type="checkbox" name="notify" defaultChecked={!init.published} /> Gửi email báo bài mới cho {follow.followers} người theo dõi
    </label>
  );
}
