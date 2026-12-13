// Cookie đánh dấu "vừa mở link đổi mật khẩu trong email" (đặt ở /auth/callback).
// Giá trị là id người dùng, sống 15 phút.
export const RESET_COOKIE = "pw_reset_ok";
export const RESET_COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 15 * 60,
};
