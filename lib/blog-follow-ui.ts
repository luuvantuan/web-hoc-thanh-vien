import type { MlLang, Tx } from "@/lib/ml";

const tx = (vi: string, en: string, zh: string, es: string): Tx => ({ vi, en, zh, es });

// Chữ cho nút theo dõi blog và email gửi đi (dùng chung server lẫn client).
export const FOLLOW_UI = {
  title: tx("Nhận bài mới qua email", "Get new posts by email", "通过邮件接收新文章", "Recibe las nuevas entradas por correo"),
  sub: tx(
    "Mỗi khi có bài viết mới, bạn sẽ nhận một email ngắn. Huỷ lúc nào cũng được.",
    "When a new post is published, you get one short email. Unsubscribe any time.",
    "每当有新文章发布，你会收到一封简短的邮件。随时可以退订。",
    "Cada vez que haya una entrada nueva recibirás un correo breve. Puedes darte de baja cuando quieras.",
  ),
  placeholder: tx("Email của bạn", "Your email", "你的邮箱", "Tu correo"),
  button: tx("Theo dõi", "Follow", "订阅", "Seguir"),
  sending: tx("Đang gửi…", "Sending…", "发送中…", "Enviando…"),
  check: tx(
    "Gần xong rồi: mở email vừa gửi và bấm nút xác nhận (xem cả thư mục Spam).",
    "Almost done: open the email we just sent and press the confirm button (check Spam too).",
    "快完成了：打开刚收到的邮件并点击确认按钮（也请查看垃圾邮件）。",
    "Casi listo: abre el correo que te enviamos y pulsa el botón de confirmar (revisa también Spam).",
  ),
  bad: tx("Email chưa đúng, bạn kiểm tra lại nhé.", "That email doesn't look right.", "邮箱格式不正确。", "Ese correo no parece válido."),
  fail: tx(
    "Chưa gửi được email xác nhận. Bạn thử lại sau ít phút nhé.",
    "We couldn't send the confirmation email. Please try again in a few minutes.",
    "暂时无法发送确认邮件，请几分钟后再试。",
    "No pudimos enviar el correo de confirmación. Inténtalo de nuevo en unos minutos.",
  ),
  // Trang /blog/theo-doi
  confirmQ: tx("Xác nhận nhận bài mới qua email?", "Confirm getting new posts by email?", "确认通过邮件接收新文章？", "¿Confirmas recibir las nuevas entradas por correo?"),
  confirmBtn: tx("Xác nhận theo dõi", "Confirm", "确认订阅", "Confirmar"),
  confirmed: tx(
    "Đã xác nhận. Bạn sẽ nhận email khi có bài viết mới.",
    "Confirmed. You'll get an email when a new post is published.",
    "已确认。有新文章时你会收到邮件。",
    "Confirmado. Recibirás un correo cuando haya una entrada nueva.",
  ),
  unsubQ: tx("Huỷ nhận email bài mới?", "Stop getting new-post emails?", "退订新文章邮件？", "¿Dejar de recibir correos de nuevas entradas?"),
  unsubBtn: tx("Huỷ theo dõi", "Unsubscribe", "退订", "Darse de baja"),
  unsubbed: tx(
    "Đã huỷ. Bạn sẽ không nhận email bài mới nữa.",
    "Done. You won't get new-post emails any more.",
    "已退订。你将不再收到新文章邮件。",
    "Listo. Ya no recibirás correos de nuevas entradas.",
  ),
  badLink: tx("Link này không còn dùng được.", "This link is no longer valid.", "此链接已失效。", "Este enlace ya no es válido."),
  // Email
  confirmSubject: tx("Xác nhận theo dõi blog", "Confirm your blog subscription", "确认订阅博客", "Confirma tu suscripción al blog"),
  confirmBody: tx(
    "Bạn (hoặc ai đó) vừa nhập email này để nhận bài mới. Bấm nút dưới để xác nhận. Không phải bạn thì cứ bỏ qua thư này.",
    "You (or someone) entered this email to get new posts. Press the button below to confirm. If it wasn't you, just ignore this email.",
    "你（或其他人）刚用这个邮箱订阅新文章。点击下方按钮确认。如果不是你本人，忽略此邮件即可。",
    "Tú (u otra persona) escribiste este correo para recibir nuevas entradas. Pulsa el botón para confirmar. Si no fuiste tú, ignora este correo.",
  ),
  newPost: tx("Bài mới", "New post", "新文章", "Nueva entrada"),
  read: tx("Đọc bài", "Read the post", "阅读文章", "Leer la entrada"),
  footer: tx("Bạn nhận thư này vì đã theo dõi blog.", "You get this email because you follow the blog.", "你收到此邮件是因为订阅了博客。", "Recibes este correo porque sigues el blog."),
} satisfies Record<string, Tx>;

export const FOLLOW_LANGS: MlLang[] = ["vi", "en", "zh", "hant", "es"];
export const isEmail = (s: string) => s.length <= 254 && /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i.test(s);
