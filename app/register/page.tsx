import Link from "next/link";
import { signUp } from "@/app/auth/actions";
import GoogleButton from "@/components/GoogleButton";
import Quote from "@/components/Quote";

export default async function Register({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { error, next = "/account" } = await searchParams;
  return (
    <div className="wrap" style={{ maxWidth: 440 }}>
      <h1>Tạo tài khoản</h1>
      <Quote />
      {error && <div className="alert">{error}</div>}
      <GoogleButton next={next} label="Đăng ký nhanh bằng Google" />
      <form action={signUp} className="stack card">
        <input type="hidden" name="next" value={next} />
        <label>Họ tên<input name="full_name" required autoComplete="name" /></label>
        <label>Email<input name="email" type="email" required autoComplete="email" /></label>
        <label>
          Mật khẩu (ít nhất 6 ký tự)
          <input name="password" type="password" minLength={6} required autoComplete="new-password" />
        </label>
        <button className="btn">Đăng ký</button>
      </form>
      <p className="muted">
        Đã có tài khoản? <Link href={`/login?next=${encodeURIComponent(next)}`}>Đăng nhập</Link>
      </p>
    </div>
  );
}
