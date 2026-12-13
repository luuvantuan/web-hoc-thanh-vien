"use client";
// Trình dựng khoá ngay trên trang (chỉ admin): đăng / chuyển nháp, xoá vào Thùng rác, chia chương.
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { quickChapter, quickChapterEdit, quickChapterMove, quickDelete, quickPublish } from "@/app/admin/nhanh-actions";

function useRun() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function run(job: () => Promise<unknown>, after?: () => void) {
    setBusy(true);
    try { await job(); after?.(); router.refresh(); }
    catch (e) { alert((e as Error).message); }
    finally { setBusy(false); }
  }
  return { busy, run, router };
}

/** Nút xoá: hỏi lại, rồi cất vào Thùng rác (khôi phục được 30 ngày ở Quản trị → Khoá học). */
export function DeleteButton({ kind, id, name, label, builtIn = false }: { kind: "area" | "course" | "lesson"; id: string; name: string; label?: string; builtIn?: boolean }) {
  const { busy, run, router } = useRun();
  const path = usePathname();
  const what = kind === "area" ? `mảng “${name}” (các khoá trong mảng không bị xoá)` : kind === "course" ? `khoá “${name}” cùng mọi bài trong khoá` : `bài “${name}”`;
  return (
    <button type="button" className={label ? "btn ghost small danger-text" : "del-btn"} disabled={busy} title="Xoá" aria-label={`Xoá ${name}`} data-site-editor=""
      onClick={() => confirm(builtIn
        ? `Gỡ mảng “${name}” khỏi web?\nMảng có sẵn được ẩn đi (không mất bài). Hiện lại ở Quản trị → Khoá học.`
        : `Xoá ${what}?\nKhôi phục được trong 30 ngày ở Quản trị → Khoá học → Thùng rác.`)
        && run(() => quickDelete(kind, id), () => { if (path === `/posts/${id}` || path === `/khoa/${id}`) router.push("/posts"); })}>
      🗑{label ? ` ${label}` : ""}
    </button>
  );
}

/** Thanh trên đầu bài học: bản nháp hay đã đăng. */
export function PublishBar({ slug, published, name }: { slug: string; published: boolean; name: string }) {
  const { busy, run } = useRun();
  return (
    <div className={`publish-bar${published ? "" : " draft"}`} data-site-editor="">
      <span>{published ? "✓ Đã đăng" : "📝 Bản nháp — người học chưa thấy"}</span>
      {published ? (
        <button type="button" className="btn ghost small" disabled={busy} onClick={() => run(() => quickPublish(slug, false))}>Chuyển về nháp</button>
      ) : (
        <>
          <button type="button" className="btn small" disabled={busy} onClick={() => run(() => quickPublish(slug, true))}>Đăng bài này</button>
          <button type="button" className="btn ghost small" disabled={busy} onClick={() => confirm("Đăng mọi bài nháp trong khoá này?") && run(() => quickPublish(slug, true, true))}>Đăng cả khoá</button>
        </>
      )}
      <DeleteButton kind="lesson" id={slug} name={name} label="Xoá bài" />
    </div>
  );
}

/** Công cụ trên tiêu đề chương: đổi tên, chuyển cả chương lên / xuống, bỏ chương (giữ bài). */
export function ChapterTools({ course, index, title }: { course: string; index: number; title: string }) {
  const { busy, run } = useRun();
  return (
    <span className="move-btns" data-site-editor="">
      <button type="button" disabled={busy} title="Đổi tên chương" onClick={() => { const t = prompt("Tên chương", title); if (t?.trim()) run(() => quickChapterEdit(course, index, t)); }}>✎</button>
      <button type="button" disabled={busy} title="Đưa cả chương lên" onClick={() => run(() => quickChapterMove(course, index, -1))}>↑</button>
      <button type="button" disabled={busy} title="Đưa cả chương xuống" onClick={() => run(() => quickChapterMove(course, index, 1))}>↓</button>
      <button type="button" disabled={busy} title="Bỏ chương, giữ nguyên bài" onClick={() => confirm(`Bỏ chương “${title}”? Các bài vẫn còn.`) && run(() => quickChapterEdit(course, index, null))}>✕</button>
    </span>
  );
}

/** Bắt đầu một chương mới từ bài này. */
export function ChapterStart({ slug }: { slug: string }) {
  const { busy, run } = useRun();
  return (
    <button type="button" className="del-btn" disabled={busy} title="Bắt đầu chương mới từ bài này" data-site-editor=""
      onClick={() => { const t = prompt("Tên chương bắt đầu từ bài này"); if (t?.trim()) run(() => quickChapter(slug, t)); }}>
      §
    </button>
  );
}
