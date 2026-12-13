"use client";

import { useState } from "react";

// Thanh thao tác hàng loạt cho danh sách bài blog. Các ô chọn từng bài dùng form="blog-bulk".
export default function BlogBulkBar({ back }: { back: string }) {
  const [op, setOp] = useState("");
  return (
    <div className="blog-bulk row">
      <input type="hidden" name="back" value={back} form="blog-bulk" />
      <select name="op" form="blog-bulk" value={op} onChange={(e) => setOp(e.target.value)} aria-label="Thao tác hàng loạt">
        <option value="">Thao tác hàng loạt</option>
        <option value="publish">Đăng</option>
        <option value="draft">Chuyển về nháp</option>
        <option value="delete">Xoá hẳn</option>
      </select>
      <button
        className="btn small ghost"
        form="blog-bulk"
        onClick={(e) => {
          const n = document.querySelectorAll<HTMLInputElement>('input[name="ids"][form="blog-bulk"]:checked').length;
          if (!op || !n) { e.preventDefault(); alert("Chọn ít nhất một bài và một thao tác."); return; }
          if (op === "delete" && !confirm(`Xoá hẳn ${n} bài? Không khôi phục được.`)) e.preventDefault();
        }}
      >
        Áp dụng
      </button>
    </div>
  );
}

/** Ô chọn tất cả trên đầu bảng. */
export function SelectAll() {
  return (
    <input
      type="checkbox"
      aria-label="Chọn tất cả"
      onChange={(e) => document.querySelectorAll<HTMLInputElement>('input[name="ids"][form="blog-bulk"]').forEach((c) => (c.checked = e.target.checked))}
    />
  );
}
