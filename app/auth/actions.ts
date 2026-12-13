"use server";

import { SITE } from "@/lib/site";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { RESET_COOKIE } from "@/lib/reset-cookie";

// Trên web thật luôn dùng tên miền trang học (SITE.url).
const SITE_URL = process.env.VERCEL_ENV === "production" ? SITE.url : process.env.NEXT_PUBLIC_SITE_URL;
const q = encodeURIComponent;

const safeNext = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/account";
};

export async function signIn(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email")),
    password: String(formData.get("password")),
  });
  if (error) {
    if (error.code === "email_not_confirmed")
      redirect(`/login?unconfirmed=${q(String(formData.get("email")))}&next=${q(next)}`);
    redirect(`/login?error=${q("Sai email hoặc mật khẩu")}&next=${q(next)}`);
  }
  redirect(next);
}

export async function signUp(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: String(formData.get("email")),
    password: String(formData.get("password")),
    options: {
      data: { full_name: String(formData.get("full_name") ?? "") },
      emailRedirectTo: `${SITE_URL}/auth/callback?next=${q(next)}`,
    },
  });
  if (error) redirect(`/register?error=${q(error.message)}`);
  // Supabase bật "Confirm email" thì chưa có phiên -> nhắc kiểm tra hộp thư.
  if (!data.session)
    redirect(`/login?notice=${q("Đã gửi email kích hoạt. Mở email và bấm link để kích hoạt tài khoản (xem cả thư mục Spam).")}`);
  redirect(next);
}

// Đăng nhập / đăng ký bằng Google (Supabase OAuth). Tài khoản mới được tạo hồ sơ tự động bằng trigger handle_new_user.
export async function signInWithGoogle(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${SITE_URL}/auth/callback?next=${q(next)}`,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url)
    redirect(`/login?error=${q("Chưa đăng nhập bằng Google được. Bạn thử lại hoặc dùng email và mật khẩu.")}&next=${q(next)}`);
  redirect(data.url);
}

// Gửi lại email kích hoạt cho tài khoản chưa xác thực.
export async function resendConfirmation(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const next = safeNext(formData.get("next"));
  const supabase = await createClient();
  await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${SITE_URL}/auth/callback?next=${q(next)}` },
  });
  redirect(`/login?notice=${q("Đã gửi lại email kích hoạt. Kiểm tra hộp thư (cả Spam).")}&next=${q(next)}`);
}

// Quên mật khẩu: gửi link đổi mật khẩu qua email.
export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${SITE_URL}/auth/callback?next=/reset-password`,
  });
  if (error?.status === 429)
    redirect(`/forgot-password?error=${q("Bạn gửi yêu cầu quá nhiều lần. Đợi vài phút rồi thử lại.")}`);
  // Không cho biết email có tồn tại hay không.
  redirect(`/forgot-password?sent=1`);
}

// Đặt mật khẩu mới — chỉ được khi vừa mở link trong email.
export async function updatePassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const jar = await cookies();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || jar.get(RESET_COOKIE)?.value !== user.id)
    redirect(`/forgot-password?error=${q("Link đổi mật khẩu đã hết hạn. Gửi lại yêu cầu mới.")}`);
  if (password.length < 6) redirect(`/reset-password?error=${q("Mật khẩu cần ít nhất 6 ký tự.")}`);
  if (password !== confirm) redirect(`/reset-password?error=${q("Hai mật khẩu không khớp.")}`);
  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect(`/reset-password?error=${q(error.code === "same_password" ? "Mật khẩu mới phải khác mật khẩu cũ." : error.message)}`);
  jar.delete(RESET_COOKIE);
  redirect(`/account?notice=${q("Đã đổi mật khẩu thành công.")}`);
}

// Tài khoản đăng nhập bằng Google tạo thêm mật khẩu để lần sau đăng nhập được bằng email.
export async function setPassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 6) redirect(`/account?error=${q("Mật khẩu cần ít nhất 6 ký tự.")}#mat-khau`);
  if (password !== confirm) redirect(`/account?error=${q("Hai mật khẩu không khớp.")}#mat-khau`);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account");
  const { error } = await supabase.auth.updateUser({ password, data: { has_password: true } });
  if (error) redirect(`/account?error=${q(error.code === "same_password" ? "Mật khẩu này đã được dùng." : "Chưa tạo được mật khẩu, bạn thử lại sau nhé.")}#mat-khau`);
  redirect(`/account?notice=${q(`Đã tạo mật khẩu. Lần sau bạn có thể đăng nhập bằng email ${user.email} và mật khẩu này.`)}`);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
