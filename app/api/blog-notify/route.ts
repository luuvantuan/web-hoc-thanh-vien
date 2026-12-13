// Gửi email bài mới cho người theo dõi (bài hẹn giờ đã tới giờ, hoặc lần gửi trước còn dở).
// Bình thường không cần gọi: web tự gửi khi admin đăng bài và khi trang blog được dựng lại.
// Muốn chắc chắn đúng giờ hơn thì cho một dịch vụ hẹn giờ (vd. cron-job.org) gọi mỗi 15 phút:
//   GET /api/blog-notify  với header  Authorization: Bearer <CRON_SECRET>
import { NextResponse } from "next/server";
import { processDueSends } from "@/lib/blog-follow";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const sent = await processDueSends();
  return NextResponse.json({ sent });
}
