// Đăng ký theo dõi blog: gửi thư xác nhận (người đọc phải bấm link trong thư mới được tính).
import { NextResponse } from "next/server";
import { subscribe } from "@/lib/blog-follow";
import { isEmail } from "@/lib/blog-follow-ui";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { email?: unknown; lang?: unknown; website?: unknown } | null;
  // Ô "website" ẩn: người thật không điền, máy spam hay điền → giả vờ thành công.
  if (body?.website) return NextResponse.json({ result: "check" });
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (!isEmail(email)) return NextResponse.json({ result: "bad" }, { status: 400 });
  const result = await subscribe(email, body?.lang);
  return NextResponse.json({ result }, { status: result === "check" ? 200 : result === "off" ? 503 : 500 });
}
