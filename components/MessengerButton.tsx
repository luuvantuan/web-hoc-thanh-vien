// Nút chat Messenger nổi ở góc dưới bên phải, mở cuộc trò chuyện với trang qua m.me. Link ở lib/owner.ts (để trống thì ẩn).
import { OWNER } from "@/lib/owner";

export const MESSENGER_URL = OWNER.messenger;

export default function MessengerButton() {
  if (!MESSENGER_URL) return null;
  const s = OWNER.short;
  return (
    <a
      href={MESSENGER_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="messenger-fab"
      aria-label={`Chat với ${s} qua Messenger`}
      title={`Chat với ${s} qua Messenger`}
    >
      <svg width="30" height="30" viewBox="0 0 36 36" aria-hidden="true">
        <path fill="#fff" d="M18 3C9.7 3 3 9.2 3 16.9c0 4.4 2.2 8.3 5.6 10.8V33l5.1-2.8c1.4.4 2.8.6 4.3.6 8.3 0 15-6.2 15-13.9S26.3 3 18 3zm1.5 18.7-3.8-4.1-7.5 4.1 8.2-8.7 3.9 4.1 7.4-4.1-8.2 8.7z" />
      </svg>
      {/* Trang đa ngôn ngữ (MlSwitch) đổi nhãn theo :root[data-ml]; trang khác chỉ hiện tiếng Việt. */}
      <span className="messenger-label">
        <span className="ml-vi">Chat với {s}</span>
        <span className="ml-en">Chat with {OWNER.shortAscii}</span>
        <span className="ml-zh">和 {s} 聊天</span>
        <span className="ml-hant">和 {s} 聊天</span>
        <span className="ml-es">Chatea con {s}</span>
      </span>
    </a>
  );
}
