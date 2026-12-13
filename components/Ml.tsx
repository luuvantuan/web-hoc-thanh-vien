// Chữ đa ngôn ngữ (lib/ml.ts): in đủ 5 bản, CSS chỉ hiện bản đang chọn theo :root[data-ml] (mặc định tiếng Việt).
// Dùng được trong server component lẫn client component (không có state).
import type { ReactNode } from "react";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { pick, type MlLang, type Tx } from "@/lib/ml";

const LANGS: MlLang[] = ["vi", "en", "zh", "hant", "es"];

export function M({ f }: { f: Tx }) {
  return (
    <>
      {LANGS.map((l) => (
        <span key={l} className={`ml-${l}`} lang={l === "zh" ? "zh-Hans" : l === "hant" ? "zh-Hant" : l}>
          {pick(f, l)}
        </span>
      ))}
    </>
  );
}

/** Bản React tự dựng cho từng ngôn ngữ (khi cần chèn link, chữ đậm…). */
export function MR({ r }: { r: (l: MlLang) => ReactNode }) {
  return (
    <>
      {LANGS.map((l) => (
        <span key={l} className={`ml-${l}`}>
          {r(l)}
        </span>
      ))}
    </>
  );
}

/** Script chạy ngay khi trang tải: áp ngôn ngữ đã chọn trước khi hiện, tránh nháy chữ tiếng Việt. */
export function MlBoot() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html:
          "try{var l=localStorage.getItem('ml-lang');if(l&&l!=='vi')document.documentElement.dataset.ml=l}catch(e){}",
      }}
    />
  );
}

/** Thông báo miễn phí / học thử cho khách chưa là thành viên trên các trang đa ngôn ngữ. */
export function MlFreeAlert({ free }: { free: boolean }) {
  return (
    <div className={free ? "alert ok" : "alert"}>
      <MR r={(l) => free ? {
        vi: <>Toàn bộ khoá học <b>đang miễn phí</b> — chỉ cần <Link href="/register">đăng ký thành viên</Link> là học được.</>,
        en: <>All courses are <b>free</b> — <Link href="/register">register for a free account</Link> to start learning.</>,
        zh: <>全部课程均为<b>免费</b>。请<Link href="/register">注册免费账号</Link>开始学习。</>,
        hant: <>全部課程均為<b>免費</b>。請<Link href="/register">註冊免費帳號</Link>開始學習。</>,
        es: <>Todos los cursos son <b>gratis</b>: <Link href="/register">regístrate gratis</Link> para empezar.</>,
      }[l] : {
        vi: <>Mỗi khoá có bài học thử miễn phí. <Link href="/#gia"><b>Xem các gói thành viên →</b></Link></>,
        en: <>Every course has free trial lessons. <Link href="/#gia"><b>See membership plans →</b></Link></>,
        zh: <>每门课程都有免费试听课。<Link href="/#gia"><b>查看会员方案 →</b></Link></>,
        hant: <>每門課程都有免費試聽課。<Link href="/#gia"><b>查看會員方案 →</b></Link></>,
        es: <>Cada curso tiene lecciones de prueba gratis. <Link href="/#gia"><b>Ver planes de membresía →</b></Link></>,
      }[l]} />
    </div>
  );
}
