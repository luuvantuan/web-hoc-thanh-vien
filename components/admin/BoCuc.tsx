"use client";
// Trang quản trị bố cục: kéo thả hoặc bấm ↑↓ để đổi thứ tự mảng, khoá, bài; ẩn hiện; thêm và xoá mảng, khoá, bài;
// bật miễn phí hay chỉ thành viên; đổi tên mảng, màu và ảnh bìa khoá. Xoá thì vào Thùng rác, khôi phục được 30 ngày. Không cần sửa code.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import ImageField from "@/components/ImageField";
import DragList from "@/components/DragList";
import { createCourse, deleteArea, deleteCourse, deleteLesson, purgeTrash, reorderLessons, restoreTrash, saveSiteConfig, setGroupFree, setLessonFree, setLessonPublished } from "@/app/admin/bo-cuc-actions";
import { slugify } from "@/lib/course";
import type { AreaConf, CourseConf, SiteConfig } from "@/lib/site-config";
import type { TrashItem } from "@/lib/trash-server";

export type LessonRow = { id: string; slug: string; no: number | null; title: string; free: boolean; published: boolean };
export type CourseRow = { slug: string; courseNo: number | null; name: string; codeArea: string | null; codeOrder: number; lessons: LessonRow[] };
type AreaRow = { key: string; name: string; desc: string; custom: boolean };

const OTHER = "khac";

function move<T>(list: T[], from: number, to: number) {
  const out = [...list];
  const [x] = out.splice(from, 1);
  out.splice(Math.max(0, Math.min(out.length, to)), 0, x);
  return out;
}

const drop = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

function HuePicker({ value, onChange }: { value?: number; onChange: (h: number | undefined) => void }) {
  return (
    <span className="row hue-pick" style={{ gap: 6 }}>
      <span className="hue-swatch" style={{ background: value === undefined ? "repeating-linear-gradient(45deg,#ccc 0 4px,#eee 4px 8px)" : `hsl(${value} 65% 42%)` }} />
      <input type="range" min={0} max={359} value={value ?? 200} onChange={(e) => onChange(Number(e.target.value))} aria-label="Màu" />
      {value !== undefined && <button type="button" className="btn ghost small" onClick={() => onChange(undefined)}>Màu mặc định</button>}
    </span>
  );
}

export default function BoCuc({
  initialConfig,
  areas: initialAreas,
  builtInNames,
  courses: initialCourses,
  freeMode,
  nextCourseNo,
  trash: initialTrash,
}: {
  initialConfig: SiteConfig;
  areas: AreaRow[];
  builtInNames: Record<string, string>;
  courses: CourseRow[];
  freeMode: boolean;
  nextCourseNo: number;
  trash: TrashItem[] | null;
}) {
  const router = useRouter();
  const [trash, setTrash] = useState<TrashItem[] | null>(initialTrash);
  const [newCourse, setNewCourse] = useState("");
  const [newCourseArea, setNewCourseArea] = useState(initialAreas[0]?.key ?? OTHER);
  const [cfg, setCfg] = useState<SiteConfig>(initialConfig);
  const [areas, setAreas] = useState<AreaRow[]>(initialAreas);
  const [courses, setCourses] = useState<CourseRow[]>(initialCourses);
  const [dirty, setDirty] = useState(false);
  const [orderDirty, setOrderDirty] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState("");
  const [newArea, setNewArea] = useState("");
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!dirty && !orderDirty.size) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, orderDirty]);

  const edit = (f: (c: SiteConfig) => SiteConfig) => { setCfg(f); setDirty(true); setMsg(""); };
  const patchArea = (key: string, p: Partial<AreaConf>) =>
    edit((c) => ({ ...c, areas: { ...c.areas, [key]: drop({ ...c.areas?.[key], ...p }) } }));
  const patchCourse = (slug: string, p: Partial<CourseConf>) =>
    edit((c) => ({ ...c, courses: { ...c.courses, [slug]: drop({ ...c.courses?.[slug], ...p }) } }));

  const areaOf = (c: CourseRow) => cfg.courses?.[c.slug]?.area ?? c.codeArea ?? OTHER;
  const rank = (c: CourseRow) => cfg.courses?.[c.slug]?.order ?? c.codeOrder;
  const coursesIn = (key: string) =>
    courses.filter((c) => areaOf(c) === key || (key === OTHER && !areas.some((a) => a.key === areaOf(c))))
      .sort((a, b) => rank(a) - rank(b) || (a.courseNo ?? 0) - (b.courseNo ?? 0));

  function run(job: () => Promise<string | void>) {
    setMsg("Đang lưu…");
    start(async () => {
      try { setMsg((await job()) || "Đã lưu ✓"); } catch (e) { setMsg(`Chưa lưu được: ${(e as Error).message}`); }
    });
  }

  const save = () => run(async () => {
    const clean = await saveSiteConfig(cfg);
    setCfg(clean);
    setDirty(false);
    return "Đã lưu bố cục ✓ Trang công khai cập nhật ngay.";
  });

  // ---- Mảng ----
  function moveArea(from: number, to: number) {
    const next = move(areas, from, to);
    setAreas(next);
    edit((c) => ({ ...c, areas: Object.fromEntries(next.map((a, i) => [a.key, { ...c.areas?.[a.key], order: i }])) }));
  }

  function addArea() {
    const name = newArea.trim();
    const key = slugify(name).slice(0, 60);
    if (!name || !key) return setMsg("Gõ tên mảng mới trước đã.");
    if (key === OTHER || areas.some((a) => a.key === key)) return setMsg("Đã có mảng trùng tên này.");
    setAreas([...areas, { key, name, desc: "", custom: true }]);
    edit((c) => ({ ...c, extraAreas: [...(c.extraAreas ?? []), { key, name }], areas: { ...c.areas, [key]: { order: areas.length } } }));
    setNewArea("");
  }

  const needSaved = () => (dirty ? (setMsg("Bấm “Lưu bố cục” trước đã, rồi làm tiếp."), true) : false);

  function removeArea(a: AreaRow) {
    const n = coursesIn(a.key).length;
    if (!a.custom) {
      if (!confirm(`Mảng "${a.name}" là mảng có sẵn nên chỉ ẩn được. Ẩn mảng này khỏi trang? ${n ? `${n} khoá trong mảng vẫn còn, ` : ""}muốn hiện lại thì tích “Hiện trên trang”.`)) return;
      return patchArea(a.key, { hidden: true });
    }
    if (needSaved()) return;
    if (!confirm(`Xoá mảng "${a.name}"? ${n ? `${n} khoá trong mảng chuyển về nhóm Khác, bài học không bị xoá. ` : ""}Mảng vào Thùng rác, khôi phục được trong 30 ngày.`)) return;
    run(async () => {
      const clean = await deleteArea(a.key);
      setCfg(clean);
      setDirty(false);
      setAreas((xs) => xs.filter((x) => x.key !== a.key));
      router.refresh();
      return `Đã xoá mảng "${a.name}" ✓ Còn trong Thùng rác ở cuối trang.`;
    });
  }

  function addCourse() {
    const name = newCourse.trim();
    if (!name) return setMsg("Gõ tên khoá mới trước đã.");
    if (needSaved()) return;
    run(async () => {
      const { id } = await createCourse({ name, area: newCourseArea });
      setNewCourse("");
      router.push(`/admin/posts/${id}`);
      return "Đã tạo khoá ✓ Đang mở bài 1 để anh viết…";
    });
  }

  function removeCourse(c: CourseRow) {
    if (c.courseNo === null) return;
    if (!confirm(`Xoá cả khoá "${c.name}" (${c.lessons.length} bài)? Khoá vào Thùng rác, khôi phục được trong 30 ngày.`)) return;
    run(async () => {
      const n = await deleteCourse(c.courseNo!);
      setCourses((cs) => cs.filter((x) => x.slug !== c.slug));
      router.refresh();
      return `Đã xoá khoá "${c.name}" (${n} bài) ✓ Còn trong Thùng rác ở cuối trang.`;
    });
  }

  function restore(t: TrashItem) {
    if (needSaved()) return;
    run(async () => {
      const m = await restoreTrash(t.id);
      setTrash((xs) => (xs ?? []).filter((x) => x.id !== t.id));
      setTimeout(() => window.location.reload(), 2500);
      return `${m} Đang tải lại trang…`;
    });
  }

  function purge(t: TrashItem) {
    if (!confirm(`Xoá hẳn "${t.label}"? Không khôi phục được nữa.`)) return;
    run(async () => {
      await purgeTrash(t.id);
      setTrash((xs) => (xs ?? []).filter((x) => x.id !== t.id));
      return "Đã xoá hẳn ✓";
    });
  }

  // ---- Khoá ----
  function moveCourse(key: string, from: number, to: number) {
    const next = move(coursesIn(key), from, to);
    edit((c) => ({ ...c, courses: { ...c.courses, ...Object.fromEntries(next.map((x, i) => [x.slug, { ...c.courses?.[x.slug], order: (i + 1) * 10 }])) } }));
  }

  function moveToArea(course: CourseRow, key: string) {
    const target = key === OTHER ? undefined : key;
    patchCourse(course.slug, { area: target === (course.codeArea ?? undefined) ? undefined : target, order: undefined });
  }

  function groupFree(scope: { course?: string; area?: string }, free: boolean, label: string, slugs: string[]) {
    const what = free ? "miễn phí cho mọi người đã đăng nhập" : "chỉ dành cho thành viên";
    if (!confirm(`Chuyển toàn bộ bài của ${label} sang ${what}?`)) return;
    run(async () => {
      const n = await setGroupFree(scope, free);
      setCourses((cs) => cs.map((c) => (slugs.includes(c.slug) ? { ...c, lessons: c.lessons.map((l) => ({ ...l, free })) } : c)));
      return `Đã đổi ${n} bài ✓`;
    });
  }

  // ---- Bài ----
  const setLessons = (slug: string, f: (ls: LessonRow[]) => LessonRow[]) =>
    setCourses((cs) => cs.map((c) => (c.slug === slug ? { ...c, lessons: f(c.lessons) } : c)));

  function lessonFlag(course: CourseRow, l: LessonRow, field: "free" | "published") {
    const value = !l[field];
    run(async () => {
      await (field === "free" ? setLessonFree(l.id, value) : setLessonPublished(l.id, value));
      setLessons(course.slug, (ls) => ls.map((x) => (x.id === l.id ? { ...x, [field]: value } : x)));
    });
  }

  function removeLesson(course: CourseRow, l: LessonRow) {
    if (!confirm(`Xoá bài "${l.title}"? Bài vào Thùng rác, khôi phục được trong 30 ngày. Nếu chỉ muốn tạm giấu, bấm "Đang đăng" để chuyển thành nháp.`)) return;
    run(async () => {
      await deleteLesson(l.id);
      setLessons(course.slug, (ls) => ls.filter((x) => x.id !== l.id));
      router.refresh();
      return "Đã xoá bài ✓ Còn trong Thùng rác ở cuối trang.";
    });
  }

  function moveLesson(course: CourseRow, from: number, to: number) {
    setLessons(course.slug, (ls) => move(ls, from, to));
    setOrderDirty((s) => new Set(s).add(course.slug));
  }

  function saveLessonOrder(course: CourseRow) {
    run(async () => {
      const n = await reorderLessons(course.lessons.map((l) => l.id));
      const startNo = Math.min(...course.lessons.map((l) => l.no ?? 1));
      setLessons(course.slug, (ls) => ls.map((l, i) => ({ ...l, no: startNo + i })));
      setOrderDirty((s) => { const t = new Set(s); t.delete(course.slug); return t; });
      return n ? `Đã đánh số lại ${n} bài ✓` : "Thứ tự không đổi.";
    });
  }

  const allAreas: AreaRow[] = [...areas, { key: OTHER, name: "Khác", desc: "", custom: false }];

  return (
    <div className="bo-cuc">
      <div className="alert">
        <p style={{ margin: "0 0 6px" }}>
          Mỗi bài có nút <b>Miễn phí / Chỉ thành viên</b>; mỗi khoá và mỗi mảng có nút đổi cả loạt. Bài miễn phí: ai đăng ký tài khoản (chỉ cần email) là học được.
          Bài chỉ thành viên: khoá với người chưa có gói. Chữ, nhãn và màn hình khoá trên trang tự theo các nút này
          {freeMode ? <>; khi mọi bài đều miễn phí, trang ghi “toàn bộ miễn phí” và ẩn bảng giá, còn một bài chỉ thành viên thì bảng giá hiện lại.</> : "."}
        </p>
        <p style={{ margin: 0 }}>
          Thứ tự bài được lưu bằng cách đánh lại số “Bài N” trong tiêu đề. Chạy lại lệnh nhập khoá từ file không xoá khoá hay bài anh tạo ở đây,
          bỏ qua bài anh đã xoá và giữ nút miễn phí / chỉ thành viên anh đã chọn; nhưng bài có sẵn trong file sẽ về lại tiêu đề, thứ tự và trạng thái đăng như trong file.
        </p>
      </div>

      <div className="bo-cuc-bar">
        <button type="button" className="btn" disabled={!dirty || pending} onClick={save}>{dirty ? "Lưu bố cục" : "Bố cục đã lưu"}</button>
        <span className="small">{msg || (dirty ? "Có thay đổi chưa lưu (thứ tự, ẩn hiện, tên, màu, ảnh)." : "")}</span>
      </div>

      <h2>Mảng</h2>
      <p className="muted small">Kéo ⋮⋮ hoặc bấm ↑↓ để đổi thứ tự trên trang chủ. Đổi tên ở đây chỉ đổi phần tiếng Việt.</p>
      <DragList items={areas} keyOf={(a) => a.key} onMove={moveArea}>
        {(a) => {
          const o = cfg.areas?.[a.key];
          const list = coursesIn(a.key);
          return (
            <div className="bo-cuc-item">
              <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                <input
                  value={o?.name ?? a.name}
                  onChange={(e) => patchArea(a.key, { name: e.target.value === (builtInNames[a.key] ?? "") ? undefined : e.target.value })}
                  aria-label="Tên mảng"
                  style={{ fontWeight: 700, flex: "1 1 200px" }}
                />
                <span className="muted small">{list.length} khoá</span>
                <label className="small"><input type="checkbox" checked={!o?.hidden} onChange={(e) => patchArea(a.key, { hidden: e.target.checked ? undefined : true })} /> Hiện trên trang</label>
              </div>
              <div className="row small" style={{ gap: 8, flexWrap: "wrap", marginTop: 6 }}>
                <HuePicker value={o?.hue} onChange={(h) => patchArea(a.key, { hue: h })} />
                <button type="button" className="btn ghost small" disabled={!list.length} onClick={() => groupFree({ area: a.key }, true, `mảng ${a.name}`, list.map((c) => c.slug))}>Cả mảng miễn phí</button>
                <button type="button" className="btn ghost small" disabled={!list.length} onClick={() => groupFree({ area: a.key }, false, `mảng ${a.name}`, list.map((c) => c.slug))}>Cả mảng chỉ thành viên</button>
                <Link href={`/mang/${a.key}`} className="muted">Xem</Link>
                <button type="button" className="btn ghost small" disabled={pending} onClick={() => removeArea(a)}>{a.custom ? "Xoá mảng" : "Xoá (ẩn) mảng"}</button>
              </div>
              {a.custom && (
                <textarea
                  rows={2}
                  placeholder="Mô tả ngắn của mảng"
                  value={o?.desc ?? a.desc}
                  onChange={(e) => patchArea(a.key, { desc: e.target.value || undefined })}
                  style={{ width: "100%", marginTop: 6, minHeight: 0 }}
                />
              )}
            </div>
          );
        }}
      </DragList>
      <div className="row" style={{ gap: 8, marginTop: 8 }}>
        <input value={newArea} onChange={(e) => setNewArea(e.target.value)} placeholder="Tên mảng mới, vd: Âm nhạc" onKeyDown={(e) => e.key === "Enter" && addArea()} style={{ flex: 1 }} />
        <button type="button" className="btn ghost small" onClick={addArea}>+ Thêm mảng</button>
      </div>

      <div className="row" style={{ justifyContent: "space-between", marginTop: 28 }}>
        <h2 style={{ margin: 0 }}>Khoá và bài</h2>
      </div>
      <div className="row bo-cuc-new" style={{ gap: 8, flexWrap: "wrap", margin: "10px 0 4px" }}>
        <input value={newCourse} onChange={(e) => setNewCourse(e.target.value)} placeholder="Tên khoá mới, vd: Guitar cho người mới" onKeyDown={(e) => e.key === "Enter" && addCourse()} style={{ flex: "1 1 220px" }} aria-label="Tên khoá mới" />
        <select value={newCourseArea} onChange={(e) => setNewCourseArea(e.target.value)} aria-label="Mảng của khoá mới">
          {allAreas.map((x) => <option key={x.key} value={x.key}>{cfg.areas?.[x.key]?.name ?? x.name}</option>)}
        </select>
        <button type="button" className="btn small" disabled={pending} onClick={addCourse}>+ Tạo khoá</button>
      </div>
      <p className="muted small">Khoá mới là Khoá {nextCourseNo}. Bấm “+ Tạo khoá” là có bài 1 dạng nháp và mở ra để anh viết; khoá hiện trên trang khi anh bấm đăng bài. Thêm bài khác bằng nút “+ Thêm bài” trong khoá.</p>

      {allAreas.map((a) => {
        const list = coursesIn(a.key);
        if (!list.length) return null;
        return (
          <section key={a.key} className="bo-cuc-area">
            <h3>{cfg.areas?.[a.key]?.name ?? a.name} <span className="muted small">· {list.length} khoá</span></h3>
            <DragList items={list} keyOf={(c) => c.slug} onMove={(f, t) => moveCourse(a.key, f, t)}>
              {(c) => {
                const o = cfg.courses?.[c.slug];
                const free = c.lessons.filter((l) => l.free).length;
                return (
                  <details className="bo-cuc-item">
                    <summary>
                      <span className="bo-cuc-cover" style={{ ...(o?.hue !== undefined ? { background: `hsl(${o.hue} 65% 42%)` } : {}), ...(o?.image ? { backgroundImage: `url(${JSON.stringify(o.image)})` } : {}) }} />
                      <b>Khoá {c.courseNo} · {c.name}</b>
                      <span className="muted small"> — {c.lessons.length} bài, {free} miễn phí{o?.hidden ? " · đang ẩn" : ""}</span>
                    </summary>
                    <div className="row small" style={{ gap: 8, flexWrap: "wrap", margin: "8px 0" }}>
                      <label>Mảng{" "}
                        <select value={areaOf(c) in Object.fromEntries(areas.map((x) => [x.key, 1])) ? areaOf(c) : OTHER} onChange={(e) => moveToArea(c, e.target.value)}>
                          {allAreas.map((x) => <option key={x.key} value={x.key}>{cfg.areas?.[x.key]?.name ?? x.name}</option>)}
                        </select>
                      </label>
                      <label><input type="checkbox" checked={!o?.hidden} onChange={(e) => patchCourse(c.slug, { hidden: e.target.checked ? undefined : true })} /> Hiện trong danh sách</label>
                      <HuePicker value={o?.hue} onChange={(h) => patchCourse(c.slug, { hue: h })} />
                    </div>
                    <ImageField key={`${c.slug}-${o?.image ?? ""}`} name={`img-${c.slug}`} label="Ảnh bìa khoá" defaultValue={o?.image ?? ""} onChange={(u) => patchCourse(c.slug, { image: u.trim() || undefined })} />
                    <div className="row small" style={{ gap: 8, flexWrap: "wrap", margin: "8px 0" }}>
                      <button type="button" className="btn ghost small" onClick={() => groupFree({ course: c.slug }, true, `khoá ${c.name}`, [c.slug])}>Cả khoá miễn phí</button>
                      <button type="button" className="btn ghost small" onClick={() => groupFree({ course: c.slug }, false, `khoá ${c.name}`, [c.slug])}>Cả khoá chỉ thành viên</button>
                      <Link href={`/admin/posts/new?course=${c.courseNo}`} className="btn ghost small">+ Thêm bài</Link>
                      <Link href={`/khoa/${c.slug}`} className="muted">Xem khoá</Link>
                      <button type="button" className="btn ghost small danger-text" disabled={pending} onClick={() => removeCourse(c)}>Xoá khoá</button>
                    </div>
                    <DragList items={c.lessons} keyOf={(l) => l.id} onMove={(f, t) => moveLesson(c, f, t)}>
                      {(l, i) => (
                        <div className="row small bo-cuc-lesson" style={{ gap: 8, flexWrap: "wrap" }}>
                          <span className="muted" style={{ width: 56 }}>Bài {orderDirty.has(c.slug) ? Math.min(...c.lessons.map((x) => x.no ?? 1)) + i : l.no}</span>
                          <Link href={`/admin/posts/${l.id}`} style={{ flex: "1 1 220px" }}>{l.title}</Link>
                          <button type="button" className={`btn small ${l.free ? "" : "ghost"}`} disabled={pending} onClick={() => lessonFlag(c, l, "free")}>{l.free ? "Miễn phí" : "Chỉ thành viên"}</button>
                          <button type="button" className={`btn small ${l.published ? "" : "ghost"}`} disabled={pending} onClick={() => lessonFlag(c, l, "published")}>{l.published ? "Đang đăng" : "Nháp"}</button>
                          <button type="button" className="btn ghost small" disabled={pending} onClick={() => removeLesson(c, l)}>Xoá</button>
                        </div>
                      )}
                    </DragList>
                    {orderDirty.has(c.slug) && (
                      <button type="button" className="btn small" disabled={pending} onClick={() => saveLessonOrder(c)} style={{ marginTop: 8 }}>Lưu thứ tự bài</button>
                    )}
                  </details>
                );
              }}
            </DragList>
          </section>
        );
      })}
      <h2 style={{ marginTop: 28 }}>Thùng rác</h2>
      {trash === null ? (
        <p className="muted small">Chưa đọc được Thùng rác lúc này. Tải lại trang sau ít phút.</p>
      ) : !trash.length ? (
        <p className="muted small">Trống. Bài, khoá, mảng anh xoá sẽ nằm ở đây 30 ngày, khôi phục được bằng một nút.</p>
      ) : (
        <>
          <p className="muted small">Món nằm đây quá 30 ngày thì tự xoá hẳn. Lệnh nhập khoá từ file không đưa các bài này quay lại.</p>
          <ul className="bo-cuc-trash">
            {trash.map((t) => {
              const left = Math.max(0, 30 - Math.floor((Date.now() - Date.parse(t.deletedAt)) / 864e5));
              const what = t.kind === "area" ? `mảng · ${t.count} khoá` : t.kind === "course" ? `khoá · ${t.count} bài` : "bài";
              return (
                <li key={t.id} className="row small" style={{ gap: 8, flexWrap: "wrap" }}>
                  <span style={{ flex: "1 1 220px" }}><b>{t.label}</b> <span className="muted">({what}, xoá ngày {new Date(t.deletedAt).toLocaleDateString("vi-VN")}, còn {left} ngày)</span></span>
                  <button type="button" className="btn small" disabled={pending} onClick={() => restore(t)}>Khôi phục</button>
                  <button type="button" className="btn ghost small" disabled={pending} onClick={() => purge(t)}>Xoá hẳn</button>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {(dirty || msg) && (
        <div className="bo-cuc-float">
          <button type="button" className="btn small" disabled={!dirty || pending} onClick={save}>Lưu bố cục</button>
          <span className="small">{msg}</span>
        </div>
      )}
    </div>
  );
}
