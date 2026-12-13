import type { Metadata } from "next";
import SocialLinks from "@/components/SocialLinks";
import SiteEdits from "@/components/SiteEdits";
import { M } from "@/components/Ml";
import Link from "next/link";
import Script from "next/script";
import { SITE } from "@/lib/site";
import { getSession } from "@/lib/auth";
import { loadSiteConfig } from "@/lib/site-config-server";
import { skinOf } from "@/lib/site-config";
import { signOut } from "@/app/auth/actions";
import ThemeToggle from "@/components/ThemeToggle";
import AppTabs from "@/components/AppTabs";
import MessengerButton from "@/components/MessengerButton";
import DeckSync from "@/components/DeckSync";
import EarnToast from "@/components/EarnToast";
import GardenSync from "@/components/GardenSync";
import DoneSync from "@/components/DoneSync";
import StreakFire from "@/components/StreakFire";
import WordTap from "@/components/en-dict/WordTap";
import MobileMenu from "@/components/MobileMenu";
import InstallApp from "@/components/InstallApp";
import "./globals.css";
import { OWNER } from "@/lib/owner";

// Google Tag Manager: mã ở lib/owner.ts (để trống thì không gắn)
const GTM_ID = OWNER.gtmId;

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: SITE.seoTitle,
  description: SITE.seoDescription,
  applicationName: SITE.name,
  authors: [{ name: OWNER.name, url: OWNER.url }],
  keywords: OWNER.keywords,
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  openGraph: {
    siteName: SITE.name, locale: "vi_VN", alternateLocale: ["en_US", "zh_CN", "zh_TW", "es_ES"],
    type: "website", title: SITE.seoTitle, description: SITE.seoDescription, url: "/",
  },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-180.png" },
  appleWebApp: { capable: true, title: SITE.name, statusBarStyle: "default" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [{ user, profile }, cfg] = await Promise.all([getSession(), loadSiteConfig()]);
  return (
    <html lang="vi" data-skin={skinOf(cfg)} suppressHydrationWarning>
      <head>
        {/* Đặt chế độ ngày/đêm trước khi trang hiện ra, để không bị chớp trắng */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("theme");if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`,
          }}
        />
      </head>
      <body>
        {GTM_ID && (
          <noscript>
            <iframe src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} />
          </noscript>
        )}
        <header className="top">
          <div className="wrap">
            <Link href="/" className="logo">{SITE.name}</Link>
            <MobileMenu>
              <Link href="/posts"><M f={{ vi: "📚 Khoá học", en: "📚 Courses", zh: "📚 课程", es: "📚 Cursos" }} /></Link>
              <Link href="/bai-tap"><M f={{ vi: "✍️ Bài tập", en: "✍️ Exercises", zh: "✍️ 练习", es: "✍️ Ejercicios" }} /></Link>
              <Link href="/thach-dau"><M f={{ vi: "⚔️ Thách đấu", en: "⚔️ Challenge", zh: "⚔️ 挑战", es: "⚔️ Desafío" }} /></Link>
              <Link href="/on-tap"><M f={{ vi: "🃏 Ôn tập", en: "🃏 Review", zh: "🃏 复习", es: "🃏 Repaso" }} /></Link>
              <Link href="/luyen-thi"><M f={{ vi: "🎯 Luyện thi", en: "🎯 Exam prep", zh: "🎯 备考", es: "🎯 Exámenes" }} /></Link>
              <Link href="/vuon"><M f={{ vi: "🌳 Vườn", en: "🌳 Garden", zh: "🌳 花园", es: "🌳 Jardín" }} /></Link>
              <Link href="/blog">✏️ Blog</Link>
              {user ? (
                <>
                  {profile?.is_admin && <Link href="/admin"><M f={{ vi: "⚙️ Quản trị", en: "⚙️ Admin", zh: "⚙️ 管理", es: "⚙️ Administración" }} /></Link>}
                  <Link href="/account"><M f={{ vi: "👤 Tài khoản", en: "👤 Account", zh: "👤 账户", es: "👤 Cuenta" }} /></Link>
                  <form action={signOut}>
                    <button className="btn ghost small"><M f={{ vi: "🚪 Đăng xuất", en: "🚪 Sign out", zh: "🚪 退出登录", es: "🚪 Cerrar sesión" }} /></button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/login"><M f={{ vi: "🔑 Đăng nhập", en: "🔑 Sign in", zh: "🔑 登录", es: "🔑 Iniciar sesión" }} /></Link>
                  <Link href="/register" className="btn small"><M f={{ vi: "✨ Tham gia", en: "✨ Join", zh: "✨ 加入", es: "✨ Únete" }} /></Link>
                </>
              )}
            </MobileMenu>
            <InstallApp />
            <StreakFire />
            <ThemeToggle />
          </div>
        </header>
        <main>{children}</main>
        {GTM_ID && <Script id="google-tag-manager" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`}
        </Script>}
        <footer>
          <div className="wrap">
            © {new Date().getFullYear()} {SITE.name} · <Link href="/mien-tru-trach-nhiem"><M f={{ vi: "Miễn trừ trách nhiệm", en: "Disclaimer", zh: "免责声明", es: "Aviso legal" }} /></Link> ·{" "}
            <SocialLinks label={<M f={{ vi: "Theo dõi:", en: "Follow:", zh: "关注：", es: "Síguenos:" }} />} size={26} />
          </div>
        </footer>
        <AppTabs />
        <MessengerButton />
        <DeckSync />
        <GardenSync />
        <DoneSync />
        <WordTap />
        <EarnToast />
        <SiteEdits admin={!!profile?.is_admin} />
      </body>
    </html>
  );
}
