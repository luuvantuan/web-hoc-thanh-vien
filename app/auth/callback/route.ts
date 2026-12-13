import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { RESET_COOKIE, RESET_COOKIE_OPTS } from "@/lib/reset-cookie";

// Link trong email (kích hoạt tài khoản, đổi mật khẩu) quay về đây.
// Hỗ trợ 2 kiểu: ?code=... (mặc định của Supabase, phải mở cùng trình duyệt đã gửi yêu cầu)
// và ?token_hash=...&type=... (mẫu email tuỳ chỉnh, mở ở máy nào cũng được).
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextParam = searchParams.get("next") ?? "/account";
  let next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/account";
  const recovery = type === "recovery" || next === "/reset-password";
  if (recovery) next = "/reset-password";

  const supabase = await createClient();
  let userId: string | undefined;
  if (tokenHash && type) {
    const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) userId = data.user?.id;
  } else if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) userId = data.user?.id;
  }

  if (userId) {
    const res = NextResponse.redirect(`${origin}${next}`);
    if (recovery) res.cookies.set(RESET_COOKIE, userId, RESET_COOKIE_OPTS);
    return res;
  }
  const msg = recovery
    ? "Link đổi mật khẩu không hợp lệ hoặc đã hết hạn. Gửi lại yêu cầu mới."
    : "Link kích hoạt không hợp lệ hoặc đã hết hạn. Đăng nhập để gửi lại email kích hoạt.";
  return NextResponse.redirect(
    `${origin}${recovery ? "/forgot-password" : "/login"}?error=${encodeURIComponent(msg)}`
  );
}
