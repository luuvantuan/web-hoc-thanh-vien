"use client";

import { useState } from "react";

export type CourseOption = { no: number; name: string; maxLesson: number; area: string };

// Chọn khoá + số bài + tên bài. Server ghép lại thành "Khoá N · Tên khoá · Bài M: Tên bài".
export default function CourseFields({
  courses,
  current,
}: {
  courses: CourseOption[];
  current: { courseNo: number | null; courseName: string | null; lessonNo: number | null; shortTitle: string } | null;
}) {
  const initial = current?.courseNo != null ? `${current.courseNo}|${current.courseName}` : current ? "" : courses[0] ? `${courses[0].no}|${courses[0].name}` : "";
  const [course, setCourse] = useState(initial);
  const nextNo = (key: string) => (courses.find((c) => `${c.no}|${c.name}` === key)?.maxLesson ?? 0) + 1;
  const [lessonNo, setLessonNo] = useState(String(current?.lessonNo ?? (initial ? nextNo(initial) : 1)));
  const maxCourse = Math.max(0, ...courses.map((c) => c.no));

  return (
    <>
      <div className="grid" style={{ gridTemplateColumns: "1fr 120px", gap: 14 }}>
        <label>
          Thuộc khoá
          <select
            name="course"
            value={course}
            onChange={(e) => {
              setCourse(e.target.value);
              if (!current || `${current.courseNo}|${current.courseName}` !== e.target.value)
                setLessonNo(String(e.target.value === "new" ? 1 : nextNo(e.target.value)));
              else setLessonNo(String(current.lessonNo ?? 1));
            }}
          >
            {[...new Set(courses.map((c) => c.area))].map((area) => (
              <optgroup key={area} label={area}>
                {courses.filter((c) => c.area === area).map((c) => (
                  <option key={c.no} value={`${c.no}|${c.name}`}>
                    Khoá {c.no} · {c.name} ({c.maxLesson} bài)
                  </option>
                ))}
              </optgroup>
            ))}
            <option value="new">+ Tạo khoá mới…</option>
            <option value="">Bài lẻ (không thuộc khoá nào)</option>
          </select>
        </label>
        {course !== "" && (
          <label>
            Bài số
            <input name="lesson_no" type="number" min={1} value={lessonNo} onChange={(e) => setLessonNo(e.target.value)} />
          </label>
        )}
      </div>
      {course === "new" && (
        <div className="grid" style={{ gridTemplateColumns: "120px 1fr", gap: 14 }}>
          <label>
            Số khoá
            <input name="new_course_no" type="number" min={1} defaultValue={maxCourse + 1} required />
          </label>
          <label>
            Tên khoá mới
            <input name="new_course_name" required placeholder="vd: Phỏng vấn xin việc bằng tiếng Anh" />
          </label>
        </div>
      )}
      <label>
        Tên bài
        <input name="lesson_title" required defaultValue={current?.shortTitle ?? ""} placeholder="vd: Giới thiệu bản thân trong 60 giây" />
      </label>
    </>
  );
}
