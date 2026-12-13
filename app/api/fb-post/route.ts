// Tự động đăng giới thiệu khoá học lên fanpage 2 lần mỗi ngày (vercel.json): "fb-post-trua" 11:30 và "fb-post" 20:00 giờ Việt Nam.
// Không cần lưu trạng thái — chọn khoá theo ngày và khung giờ:
//   1. Khoá mới (newSince trong lib/site.ts): được ưu tiên, mỗi khung giờ một khoá, lần lượt, bắt đầu từ khung 11:30 ngày newSince.
//   2. Còn lại: xoay vòng theo mảng (mỗi lượt một mảng) rồi lần lượt từng khoá trong mảng, để mọi mảng và mọi khoá
//      đều được quảng bá đều — không để ~150 khoá Phổ thông chiếm gần hết lượt.
//
// Biến môi trường (đặt trên Vercel → Settings → Environment Variables):
//   FB_PAGE_ID     — ID số của fanpage
//   FB_PAGE_TOKEN  — Page access token dài hạn, có quyền pages_manage_posts
//   CRON_SECRET    — chuỗi ngẫu nhiên ≥ 16 kí tự; Vercel tự gửi kèm khi chạy lịch
//
// Chạy thử bằng tay: GET /api/fb-post?slug=<khoá>&dry=1 với header Authorization: Bearer <CRON_SECRET>
//   dry=1: chỉ trả về nội dung bài sẽ đăng, không đăng. slot=0 (trưa) / slot=1 (tối): chọn khung giờ thay vì theo giờ hiện tại.
import { NextResponse } from "next/server";
import { AREAS, SITE, isSchoolCourse } from "@/lib/site";
import { groupByCourse } from "@/lib/course";
import { fetchPostList } from "@/lib/fetch-all";
import { OWNER } from "@/lib/owner";

export const dynamic = "force-dynamic";

const FB_AUTO_POST_PAUSED = true;

const AREA_ICON: Record<string, string> = { "pho-thong": "📘", "ngoai-ngu": "🌏", marketing: "📣", "duong-sinh": "🌿", "gym-yoga": "💪", "tu-duy-ky-nang-song": "🧠", "thien-vipassana": "🧘" };
const AREA_TAG: Record<string, string> = { "pho-thong": "#ontap #hoconline", "ngoai-ngu": "#hocngoaingu #tuhoc", marketing: "#marketing #kinhdoanhonline", "duong-sinh": "#duongsinh #songkhoe", "gym-yoga": "#gym #yoga #tapluyen #songkhoe", "tu-duy-ky-nang-song": "#kynangsong #tuduyphanbien #hoccachhoc", "thien-vipassana": "#thien #vipassana #chanhniem" };

type C = { slug: string; name: string; lessons: unknown[] };
const DAY = 86_400_000;
const dayOf = (iso: string) => Math.floor(Date.parse(`${iso}T00:00:00+07:00`) / DAY + 7 / 24);

/** Khoá đăng hôm nay (day = số ngày theo giờ Việt Nam; slot 0 = 11:30, 1 = 20:00). */
function pickCourse(courses: C[], day: number, slot: 0 | 1): C {
  const turn = day * 2 + slot;
  // 1. Khoá mới: lượt thứ k kể từ 11:30 ngày newSince đăng khoá mới thứ k (các khoá cùng ngày ra mắt xếp theo thứ tự trong SITE).
  const order = Object.keys(SITE.courses);
  const fresh = courses
    .filter((c) => SITE.courses[c.slug]?.newSince)
    .sort((a, b) => dayOf(SITE.courses[a.slug].newSince!) - dayOf(SITE.courses[b.slug].newSince!) || order.indexOf(a.slug) - order.indexOf(b.slug));
  const groups = new Map<number, C[]>();
  for (const c of fresh) {
    const d = dayOf(SITE.courses[c.slug].newSince!);
    groups.set(d, [...(groups.get(d) ?? []), c]);
  }
  for (const [d, list] of groups) { const start = d * 2; if (turn >= start && turn < start + list.length) return list[turn - start]; }
  // 2. Xoay vòng theo mảng, rồi theo khoá trong mảng; mỗi khung giờ là một lượt.
  // Khoá vừa được giới thiệu (trong 14 ngày kể từ newSince) không lặp lại ở lượt xoay vòng.
  const recent = (c: C) => { const s = SITE.courses[c.slug]?.newSince; return !!s && day < dayOf(s) + 14; };
  const byArea = AREAS.map((a) => courses.filter((c) => SITE.courses[c.slug]?.area === a.key && !recent(c))).filter((l) => l.length);
  const list = byArea[turn % byArea.length];
  return list[Math.floor(turn / byArea.length) % list.length];
}

function buildMessage(c: { slug: string; name: string; lessons: unknown[] }) {
  const meta = SITE.courses[c.slug];
  const icon = AREA_ICON[meta?.area ?? ""] ?? "📚";
  const lines = [
    `${icon} ${meta?.grade ? `Lớp ${meta.grade} · ` : ""}${c.name}`,
    "",
    meta?.subtitle ?? "",
  ];
  if (meta?.learn?.length) {
    lines.push("", "Trong khoá này bạn sẽ học:");
    for (const l of meta.learn.slice(0, 5)) lines.push(`✅ ${l}`);
  }
  lines.push(
    "",
    `${c.lessons.length} bài · ${SITE.freeMode ? "học miễn phí" : "học thử bài đầu miễn phí"}, mỗi bài có bài tập và thẻ nhớ${isSchoolCourse(c.slug) ? "" : ", học theo nhịp của bạn"}.`,
    `👉 ${SITE.url}/khoa/${c.slug}`,
    "",
    OWNER.fbSignature,
    "",
    `${OWNER.fbHashtags} ${AREA_TAG[meta?.area ?? ""] ?? ""}`.trim(),
  );
  return lines.join("\n");
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  const q = new URL(request.url).searchParams;
  const courses = groupByCourse(await fetchPostList())
    .filter((c) => SITE.courses[c.slug] && c.lessons.length > 0)
    .sort((a, b) => a.slug.localeCompare(b.slug));
  if (!courses.length) return NextResponse.json({ ok: false, error: "Không có khoá nào" }, { status: 500 });

  // Ngày theo giờ Việt Nam → chọn khoá xoay vòng.
  const vn = Date.now() + 7 * 3600_000;
  const day = Math.floor(vn / DAY);
  // Lịch có thể lệch tới 15 phút: trước 16:00 là khung trưa, sau đó là khung tối.
  const slot: 0 | 1 = q.get("slot") === "0" ? 0 : q.get("slot") === "1" ? 1 : new Date(vn).getUTCHours() < 16 ? 0 : 1;
  const course = (q.get("slug") && courses.find((c) => c.slug === q.get("slug"))) || pickCourse(courses, day, slot);
  const message = buildMessage(course);
  const link = `${SITE.url}/khoa/${course.slug}`;
  if (q.get("dry")) return NextResponse.json({ ok: true, dry: true, slug: course.slug, message, link });
  // TẠM DỪNG đăng tự động (yêu cầu ngày 2026-12-07: "ngừng tự động đăng bài lên fanpage cho đến khi có thay đổi mới").
  // Lịch vẫn chạy nhưng không đăng; dry=1 vẫn xem trước được. Muốn bật lại: đổi FB_AUTO_POST_PAUSED thành false.
  if (FB_AUTO_POST_PAUSED) return NextResponse.json({ ok: true, paused: true, slug: course.slug });

  const pageId = process.env.FB_PAGE_ID, token = process.env.FB_PAGE_TOKEN;
  if (!pageId || !token) return NextResponse.json({ ok: false, skipped: "Chưa cấu hình FB_PAGE_ID / FB_PAGE_TOKEN" });

  const res = await fetch(`https://graph.facebook.com/${pageId}/feed`, {
    method: "POST",
    body: new URLSearchParams({ message, link, access_token: token }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("fb-post failed", res.status, data?.error?.message);
    return NextResponse.json({ ok: false, status: res.status, error: data?.error?.message ?? "Facebook từ chối" }, { status: 502 });
  }
  return NextResponse.json({ ok: true, slug: course.slug, postId: data.id });
}
