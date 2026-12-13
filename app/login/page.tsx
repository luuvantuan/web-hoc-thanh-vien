import Link from "next/link";
import { signIn, resendConfirmation } from "@/app/auth/actions";
import GoogleButton from "@/components/GoogleButton";
import Quote from "@/components/Quote";

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { error, notice, unconfirmed, next = "/account" } = await searchParams;
  return (
    <div className="wrap" style={{ maxWidth: 440 }}>
      <h1>Đăng nhập</h1>
      <Quote />
      {error && <div className="alert">{error}</div>}
      {notice && <div className="alert ok">{notice}</div>}
      {unconfirmed && (
        <form action={resendConfirmation} className="alert">
          <input type="hidden" name="email" value={unconfirmed} />
          <input type="hidden" name="next" value={next} />
          Tài khoản <b>{unconfirmed}</b> chưa được kích hoạt. Mở email kích hoạt và bấm link, hoặc{" "}
          <button className="linkbtn">gửi lại email kích hoạt</button>.
        </form>
      )}
      <GoogleButton next={next} />
      <form action={signIn} className="stack card">
        <input type="hidden" name="next" value={next} />
        <label>Email<input name="email" type="email" required autoComplete="email" /></label>
        <label>Mật khẩu<input name="password" type="password" required autoComplete="current-password" /></label>
        <button className="btn">Đăng nhập</button>
      </form>
      <p className="muted"><Link href="/forgot-password">Quên mật khẩu?</Link></p>
      <p className="muted">
        Chưa có tài khoản? <Link href={`/register?next=${encodeURIComponent(next)}`}>Đăng ký</Link>
      </p>
    </div>
  );
}
