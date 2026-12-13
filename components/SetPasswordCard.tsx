import { setPassword } from "@/app/auth/actions";

// Hiện cho tài khoản đăng nhập bằng Google mà chưa có mật khẩu.
export default function SetPasswordCard({ email }: { email: string }) {
  return (
    <div className="card set-pass" id="mat-khau">
      <b>🔑 Tạo mật khẩu dự phòng</b>
      <p className="muted small" style={{ margin: "6px 0 12px" }}>
        Bạn đang đăng nhập bằng Google nên tài khoản chưa có mật khẩu. Tạo mật khẩu để lần sau có thể đăng nhập bằng
        email <b>{email}</b> nếu đăng nhập Google gặp trục trặc.
      </p>
      <form action={setPassword} className="set-pass-form">
        <input name="password" type="password" minLength={6} required placeholder="Mật khẩu mới (ít nhất 6 ký tự)" autoComplete="new-password" />
        <input name="confirm" type="password" minLength={6} required placeholder="Nhập lại mật khẩu" autoComplete="new-password" />
        <button className="btn small">Lưu mật khẩu</button>
      </form>
    </div>
  );
}
