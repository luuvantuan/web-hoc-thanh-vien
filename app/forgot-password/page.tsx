import Link from "next/link";
import { requestPasswordReset } from "@/app/auth/actions";

export default async function ForgotPassword({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { error, sent } = await searchParams;
  return (
    <div className="wrap" style={{ maxWidth: 440 }}>
      <h1>Quên mật khẩu</h1>
      {error && <div className="alert">{error}</div>}
      {sent ? (
        <div className="alert ok">
          Nếu email này đã đăng ký, bạn sẽ nhận được link đổi mật khẩu trong vài phút. Mở email và bấm link
          (xem cả thư mục Spam). Link chỉ dùng được một lần.
        </div>
      ) : (
        <form action={requestPasswordReset} className="stack card">
          <p className="muted" style={{ margin: 0 }}>
            Nhập email bạn đã đăng ký. Mình sẽ gửi link để đặt mật khẩu mới.
          </p>
          <label>Email<input name="email" type="email" required autoComplete="email" /></label>
          <button className="btn">Gửi link đổi mật khẩu</button>
        </form>
      )}
      <p className="muted"><Link href="/login">Quay lại đăng nhập</Link></p>
    </div>
  );
}
