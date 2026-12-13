import Link from "next/link";
import { LEVELS, subjectsOf } from "@/lib/pho-thong";

// Ô chọn lớp của mảng Phổ thông, chia theo Cấp 1 – 2 – 3.
export default function GradeTiles({ available }: { available?: Set<number> }) {
  return (
    <div className="levels">
      {LEVELS.map((lv) => (
        <section key={lv.key} id={lv.key} className="level">
          <h3>
            {lv.name} <span className="muted">· {lv.full}</span>
          </h3>
          <div className="grade-grid">
            {lv.grades.map((g) => (
              <Link key={g} href={`/mang/pho-thong/lop-${g}`} className={`grade-tile${available && !available.has(g) ? " soon" : ""}`}>
                <b>Lớp {g}</b>
                <small>{subjectsOf(g).length} môn</small>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
