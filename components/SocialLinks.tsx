// Các ô Theo dõi: trang chủ và mạng xã hội trong SITE.social (lib/site.ts).
// Dùng ở trang chủ, chân trang và thanh chia sẻ (ShareBar). Không dùng hook nên chạy được cả server lẫn client.
import { SITE } from "@/lib/site";

/** Các icon có sẵn (nền màu đặt trong globals.css: .social-<tên> và .ic-<tên>). Admin đổi icon tại chỗ bằng "✏️ Sửa trang". */
export const ICONS: Record<string, React.ReactNode> = {
  home: (
    <>
      <path fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" d="M4.5 11.5 12 5l7.5 6.5" />
      <path fill="#fff" d="M6.8 10.6 12 6.2l5.2 4.4V18a1 1 0 0 1-1 1h-2.7v-4.2h-3V19H7.8a1 1 0 0 1-1-1z" />
    </>
  ),
  facebook: <path fill="#fff" d="M13.5 21v-7.2h2.4l.4-2.9h-2.8V9.1c0-.8.3-1.4 1.4-1.4h1.5V5.1c-.3 0-1.2-.1-2.2-.1-2.2 0-3.6 1.3-3.6 3.7v2.2H8.2v2.9h2.4V21h2.9z" />,
  youtube: (
    <>
      <rect x="3.5" y="6.5" width="17" height="11" rx="3.2" fill="#fff" />
      <path fill="#ff0000" d="M10.4 9.4v5.2l4.5-2.6z" />
    </>
  ),
  tiktok: (
    <>
      <path fill="#25f4ee" d="M14.6 4.6h-2.3v9.9a2 2 0 1 1-1.4-1.9v-2.4a4.4 4.4 0 1 0 3.7 4.3V9.4a5.6 5.6 0 0 0 3.3 1V8.1a3.3 3.3 0 0 1-3.3-3.5z" transform="translate(-.5 -.4)" />
      <path fill="#fe2c55" d="M14.6 4.6h-2.3v9.9a2 2 0 1 1-1.4-1.9v-2.4a4.4 4.4 0 1 0 3.7 4.3V9.4a5.6 5.6 0 0 0 3.3 1V8.1a3.3 3.3 0 0 1-3.3-3.5z" transform="translate(.5 .4)" />
      <path fill="#fff" d="M14.6 4.6h-2.3v9.9a2 2 0 1 1-1.4-1.9v-2.4a4.4 4.4 0 1 0 3.7 4.3V9.4a5.6 5.6 0 0 0 3.3 1V8.1a3.3 3.3 0 0 1-3.3-3.5z" />
    </>
  ),
  instagram: (
    <>
      <rect x="5" y="5" width="14" height="14" rx="4.2" fill="none" stroke="#fff" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="3.3" fill="none" stroke="#fff" strokeWidth="1.8" />
      <circle cx="16.2" cy="7.8" r="1.1" fill="#fff" />
    </>
  ),
  threads: (
    <path fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round"
      d="M17.6 8.6C16.7 6.3 14.7 5 12.1 5 8.2 5 6 7.8 6 12s2.2 7 6.1 7c3 0 5.3-1.7 5.3-4.4 0-2.6-2.3-3.8-5.1-3.6-1.9.1-3 1.1-3 2.4 0 1.2 1.1 2 2.5 1.9 2.2-.1 3-2 2.9-5.3" />
  ),
  linkedin: (
    <>
      <rect x="6" y="9.6" width="2.6" height="8.4" fill="#fff" />
      <circle cx="7.3" cy="6.9" r="1.55" fill="#fff" />
      <path fill="#fff" d="M10.6 9.6h2.5v1.2c.4-.8 1.4-1.4 2.7-1.4 2.2 0 2.9 1.4 2.9 3.4V18h-2.6v-4.6c0-1.1-.3-1.8-1.3-1.8s-1.6.7-1.6 1.8V18h-2.6z" />
    </>
  ),
  shopee: (
    <>
      <path fill="#fff" d="M5.2 8.2h13.6l-.9 10.4a1.6 1.6 0 0 1-1.6 1.4H7.7a1.6 1.6 0 0 1-1.6-1.4z" />
      <path fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" d="M9 8.2V7a3 3 0 0 1 6 0v1.2" />
      <path fill="none" stroke="#ee4d2d" strokeWidth="1.6" strokeLinecap="round" d="M14 11.2c-.4-.6-1.1-.9-2-.9-1.1 0-1.9.6-1.9 1.4 0 1.9 4 1 4 3 0 .9-.9 1.5-2.1 1.5-.9 0-1.7-.4-2.1-1" />
    </>
  ),
  zalo: (
    <>
      <path fill="#fff" d="M12 4.6c-4.6 0-8.2 3.1-8.2 7 0 2.2 1.1 4.1 2.9 5.4l-.6 2.6 2.9-1.4c.9.3 1.9.4 3 .4 4.6 0 8.2-3.1 8.2-7s-3.6-7-8.2-7z" />
      <text x="12" y="13.9" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight="700" fontSize="5.6" fill="#0068ff">Zalo</text>
    </>
  ),
  x: (
    <>
      <path fill="#fff" d="M6 5.5h3.7l8.3 13h-3.7z" />
      <path fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" d="M17.4 5.5l-4.6 5.3M11.2 13.1l-4.8 5.4" />
    </>
  ),
  email: (
    <>
      <rect x="4.5" y="6.5" width="15" height="11" rx="2" fill="none" stroke="#fff" strokeWidth="1.8" />
      <path fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" d="m5 7.5 7 5.5 7-5.5" />
    </>
  ),
  phone: <path fill="#fff" d="M8.2 4.8c.4-.2.9 0 1.1.4l1.4 2.9c.2.4.1.8-.2 1.1l-1.2 1.1a9.5 9.5 0 0 0 4.4 4.4l1.1-1.2c.3-.3.7-.4 1.1-.2l2.9 1.4c.4.2.6.7.4 1.1l-.7 1.8c-.3.7-1 1.1-1.7 1A13 13 0 0 1 5.3 7.7c-.1-.7.3-1.4 1-1.7z" />,
  web: (
    <>
      <circle cx="12" cy="12" r="7" fill="none" stroke="#fff" strokeWidth="1.7" />
      <path fill="none" stroke="#fff" strokeWidth="1.5" d="M5 12h14M12 5c2.2 2 2.2 12 0 14M12 5c-2.2 2-2.2 12 0 14" />
    </>
  ),
  telegram: <path fill="#fff" d="m4.8 11.6 12.6-4.9c.6-.2 1.1.1.9 1l-2.1 10c-.2.7-.6.8-1.2.5l-3.3-2.4-1.6 1.5c-.2.2-.3.3-.7.3l.2-3.4 6.2-5.6c.3-.2-.1-.4-.4-.2l-7.7 4.8-3.3-1c-.7-.2-.7-.7.4-1.1z" />,
  messenger: (
    <>
      <path fill="#fff" d="M12 4.5c-4.3 0-7.6 3.1-7.6 7.3 0 2.2.9 4.1 2.4 5.4v2.6l2.4-1.3c.9.2 1.8.4 2.8.4 4.3 0 7.6-3.1 7.6-7.2S16.3 4.5 12 4.5z" />
      <path fill="#0084ff" d="m7.5 14.1 2.4-3.8c.4-.6 1.2-.7 1.7-.3l1.9 1.4c.2.1.4.1.6 0l2.6-2c.3-.3.8.1.5.5l-2.4 3.8c-.4.6-1.2.7-1.7.3l-1.9-1.4a.5.5 0 0 0-.6 0l-2.6 2c-.3.2-.8-.1-.5-.5z" />
    </>
  ),
  pinterest: <path fill="#fff" d="M12.3 4.5c-4.4 0-6.6 3.1-6.6 5.7 0 1.6.6 3 1.9 3.5.2.1.4 0 .5-.2l.2-.8c.1-.2 0-.3-.1-.5-.4-.5-.7-1.1-.7-2 0-2.5 1.9-4.8 5-4.8 2.7 0 4.2 1.7 4.2 3.9 0 2.9-1.3 5.4-3.2 5.4-1.1 0-1.8-.9-1.6-1.9.3-1.3.9-2.6.9-3.5 0-.8-.4-1.5-1.3-1.5-1.1 0-1.9 1.1-1.9 2.6 0 .9.3 1.6.3 1.6l-1.3 5.5c-.4 1.6-.1 3.6 0 3.8 0 .1.2.2.3.1.1-.2 1.4-1.8 1.8-3.4l.7-2.8c.4.7 1.4 1.3 2.6 1.3 3.4 0 5.6-3.1 5.6-7.2 0-3.1-2.6-6-6.6-6z" />,
  spotify: (
    <>
      <circle cx="12" cy="12" r="7.5" fill="#fff" />
      <path fill="none" stroke="#1db954" strokeWidth="1.6" strokeLinecap="round" d="M8 9.8c2.8-.8 5.7-.6 8.2.8M8.5 12.6c2.3-.6 4.6-.4 6.6.7M9 15.2c1.8-.4 3.5-.3 5 .5" />
    </>
  ),
};

/** Tên hiện cho admin khi chọn icon. */
export const ICON_LABELS: Record<string, string> = {
  home: "Trang chủ", facebook: "Facebook", youtube: "YouTube", tiktok: "TikTok", instagram: "Instagram", threads: "Threads",
  x: "X", linkedin: "LinkedIn", shopee: "Shopee", zalo: "Zalo", email: "Email", phone: "Điện thoại", web: "Trang web",
  telegram: "Telegram", messenger: "Messenger", pinterest: "Pinterest", spotify: "Spotify",
};

export default function SocialLinks({ label, size = 32 }: { label?: React.ReactNode; size?: number }) {
  return (
    <span className="social-links" data-no-wordtap>
      {label && <span className="social-label">{label}</span>}
      {SITE.social.map((s) => (
        <a key={s.key} href={s.url} target="_blank" rel="noopener noreferrer"
          className={`social-icon social-${s.key}`} data-social={s.key} aria-label={`${s.name} ${s.handle}`} title={`${s.name} ${s.handle}`}>
          <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">{ICONS[s.key]}</svg>
        </a>
      ))}
    </span>
  );
}
