"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { readMastery, type Lv } from "@/lib/mastery";

export default function GiayKhen({ course, courseName, slugs, name, site }: { course: string; courseName: string; slugs: string[]; name: string; site: string }) {
  const [m, setM] = useState<Record<string, Lv> | null>(null);
  const [who, setWho] = useState(name);
  useEffect(() => setM(readMastery()), []);
  if (!m) return null;
  const left = slugs.filter((s) => (m[s] ?? 0) < 3).length;
  const master = slugs.filter((s) => m[s] === 4).length;
  if (left > 0)
    return (
      <div className="wrap narrow">
        <h1>🏅 Giấy khen</h1>
        <div className="card">Bạn còn <b>{left}</b> bài chưa đạt 🟢 Thành thạo trong khoá <b>{courseName}</b>. Hoàn thành hết là nhận được giấy khen tự in nhé! <Link href={`/ke-hoach/${course}`}>📅 Lập kế hoạch học</Link></div>
      </div>
    );
  return (
    <div className="wrap narrow">
      <div className="no-print card" style={{ marginTop: 20 }}>
        <label className="row" style={{ gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          Tên trên giấy khen: <input value={who} onChange={(e) => setWho(e.target.value)} placeholder="Tên của bạn" />
          <button type="button" className="btn" onClick={() => window.print()}>🖨 In / lưu PDF</button>
        </label>
        <p className="small muted" style={{ margin: "8px 0 0" }}>Đây là phần thưởng bạn tự trao cho mình vì đã kiên trì — không phải văn bằng, chứng chỉ chính thức.</p>
      </div>
      <div className="gk">
        <div className="gk-in">
          <div className="gk-site">{site}</div>
          <h1>GIẤY KHEN</h1>
          <p>Ghi nhận</p>
          <div className="gk-name">{who || "………………………………"}</div>
          <p>đã tự học và đạt mức <b>Thành thạo</b> toàn bộ <b>{slugs.length}</b> bài của khoá</p>
          <div className="gk-course">{courseName}</div>
          {master > 0 && <p className="small">trong đó <b>{master}</b> bài đạt mức <b>Làm chủ</b></p>}
          <p className="gk-date">Ngày {new Date().toLocaleDateString("vi-VN")}</p>
          <p className="gk-quote">“Mỗi ngày một chút — và bạn đã đi hết chặng đường này.”</p>
        </div>
      </div>
    </div>
  );
}
