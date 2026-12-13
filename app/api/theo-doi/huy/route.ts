// Huỷ theo dõi một chạm từ ứng dụng email (chuẩn List-Unsubscribe-Post, RFC 8058).
import { NextResponse } from "next/server";
import { setFollow } from "@/lib/blog-follow";

export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("t") ?? "";
  const ok = await setFollow(token, false);
  return NextResponse.json({ ok }, { status: ok ? 200 : 404 });
}
