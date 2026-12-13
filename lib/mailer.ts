import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

// Gửi email qua SMTP (Gmail, Zoho, Brevo… đều được). Đặt trên Vercel → Settings → Environment Variables:
//   SMTP_HOST  — vd. smtp.gmail.com
//   SMTP_PORT  — 465 (SSL, mặc định) hoặc 587
//   SMTP_USER  — địa chỉ đăng nhập SMTP, vd. ban@gmail.com
//   SMTP_PASS  — mật khẩu ứng dụng (Gmail: "App password" 16 kí tự, KHÔNG phải mật khẩu Gmail)
//   MAIL_FROM  — tuỳ chọn, vd. "Học cùng A <ban@gmail.com>"; mặc định dùng SMTP_USER
// Thiếu biến nào thì mailReady() = false và nút theo dõi blog tự ẩn.

export const mailReady = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

let transport: Transporter | null = null;
function getTransport() {
  if (!transport) {
    const port = Number(process.env.SMTP_PORT || 465);
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      pool: true,
      maxConnections: 2,
    });
  }
  return transport;
}

export type Mail = { to: string; subject: string; html: string; text: string; headers?: Record<string, string> };

export async function sendMail(m: Mail) {
  if (!mailReady()) throw new Error("smtp_missing");
  await getTransport().sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, ...m });
}

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
