import Link from "next/link";
import { cookies } from "next/headers";
import { updatePassword } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/server";
import { RESET_COOKIE } from "@/lib/reset-cookie";

export default async function ResetPassword({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const ok = !!user && (await cookies()).get(RESET_COOKIE)?.value === user.id;

  return (
    <div className="wrap" style={{ maxWidth: 440 }}>
      <h1>Đặt mật khẩu mới</h1>
      {!ok || !user ? (
        <>
          <div className="alert">
            Để đổi mật khẩu, bạn cần bấm link được gửi tới email. Link chỉ có hiệu lực trong ít phút.
          </div>
          <Link href="/forgot-password" className="btn">Gửi link đổi mật khẩu</Link>
        </>
      ) : (
        <>
          {error && <div className="alert">{error}</div>}
          <form action={updatePassword} className="stack card">
            <p className="muted" style={{ margin: 0 }}>Tài khoản: <b>{user.email}</b></p>
            <label>
              Mật khẩu mới (ít nhất 6 ký tự)
              <input name="password" type="password" minLength={6} required autoComplete="new-password" />
            </label>
            <label>
              Nhập lại mật khẩu mới
              <input name="confirm" type="password" minLength={6} required autoComplete="new-password" />
            </label>
            <button className="btn">Lưu mật khẩu mới</button>
          </form>
        </>
      )}
    </div>
  );
}
