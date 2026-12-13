import Link from "next/link";
import CourseSections from "@/components/CourseSections";
import { getSession } from "@/lib/auth";
import { groupByCourse } from "@/lib/course";
import { SITE } from "@/lib/site";
import { orderedAreas } from "@/lib/site-config";
import { loadSiteConfig } from "@/lib/site-config-server";
import { fetchPostList } from "@/lib/fetch-all";
import { freeModeNow } from "@/lib/free-mode";

// Cấp 1: danh sách khoá học.
export default async function Courses() {
  const freeNow = await freeModeNow();
  const { supabase, isMember } = await getSession();
  const posts = await fetchPostList(supabase);
  const courses = groupByCourse(posts ?? []);

  return (
    <div className="wrap">
      <h1>Khoá học</h1>
      <p className="row" style={{ marginTop: -4 }}>
        {orderedAreas(await loadSiteConfig()).map((a) => (
          <Link key={a.key} href={`/mang/${a.key}`} className="btn ghost small">{a.name}</Link>
        ))}
      </p>
      {!isMember && (
        <div className={freeNow ? "alert ok" : "alert"}>
          {freeNow ? <>Toàn bộ khoá học <b>đang miễn phí</b> — chỉ cần <Link href="/register">đăng ký thành viên</Link> là học được.</> : <>Mỗi khoá có bài học thử miễn phí. <Link href="/#gia"><b>Xem các gói thành viên →</b></Link></>}
        </div>
      )}
      <CourseSections courses={courses} isMember={isMember} />
      {!courses.length && <p className="muted">Chưa có khoá học nào.</p>}
    </div>
  );
}
