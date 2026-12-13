import { createClient } from "@supabase/supabase-js";
import type { Tx } from "@/lib/ml";
import { OWNER } from "@/lib/owner";

export type BlogLang = "en" | "zh" | "es";
export const BLOG_LANGS: BlogLang[] = ["en", "zh", "es"];
export type BlogMl = Partial<Record<BlogLang, { title?: string; excerpt?: string; content?: string }>>;

export type BlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  ml: BlogMl;
  image: string | null;
  /** SEO riêng (để trống thì dùng tiêu đề, mô tả ngắn). focus_kw: từ khoá chính để chấm điểm SEO. */
  seo_title?: string;
  seo_desc?: string;
  focus_kw?: string;
  published: boolean;
  published_at: string | null;
  updated_at: string;
};

// Blog công khai: đọc bằng khoá anon, không cần cookie đăng nhập.
const anon = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

const LIST = "id, slug, title, excerpt, ml, image, published, published_at, updated_at";

export async function listBlogPosts(): Promise<Omit<BlogPost, "content">[]> {
  const { data } = await anon()
    .from("blog_posts")
    .select(LIST)
    .eq("published", true)
    .lte("published_at", new Date().toISOString()) // bài lên lịch chỉ hiện khi tới giờ
    .order("published_at", { ascending: false });
  return (data ?? []) as Omit<BlogPost, "content">[];
}

export async function getBlogPost(slug: string): Promise<BlogPost | null> {
  const { data } = await anon().from("blog_posts").select("*").eq("slug", slug).eq("published", true).lte("published_at", new Date().toISOString()).maybeSingle();
  return data as BlogPost | null;
}

export const blogTx = (p: Pick<BlogPost, "ml">, field: "title" | "excerpt", vi: string): Tx => ({
  vi,
  en: p.ml?.en?.[field] || undefined,
  zh: p.ml?.zh?.[field] || undefined,
  es: p.ml?.es?.[field] || undefined,
});

export const BLOG_UI = {
  title: { vi: "Blog", en: "Blog", zh: "博客", es: "Blog" },
  sub: OWNER.blogSub,
  empty: {
    vi: "Chưa có bài viết nào. Trong lúc chờ, bạn có thể học các khoá miễn phí.",
    en: "No posts yet. In the meantime, you can take the free courses.",
    zh: "还没有文章。现在可以先学习免费课程。",
    es: "Todavía no hay artículos. Mientras tanto, puedes hacer los cursos gratis.",
  },
  courses: { vi: "Xem các khoá học →", en: "See the courses →", zh: "查看课程 →", es: "Ver los cursos →" },
  read: { vi: "Đọc bài →", en: "Read →", zh: "阅读 →", es: "Leer →" },
  back: { vi: "← Tất cả bài viết", en: "← All posts", zh: "← 全部文章", es: "← Todos los artículos" },
  share: { vi: "Thấy bài hay? Chia sẻ", en: "Enjoyed it? Share", zh: "觉得有用？分享", es: "¿Te gustó? Comparte" },
  cta: {
    vi: "Muốn học bài bản? Mọi khoá học trên trang đều miễn phí.",
    en: "Want to learn step by step? Every course on this site is free.",
    zh: "想系统地学习？本站所有课程都免费。",
    es: "¿Quieres aprender paso a paso? Todos los cursos del sitio son gratis.",
  },
} satisfies Record<string, Tx>;

export const BLOG_NOTE: Record<"en" | "zh" | "hant" | "es", string> = {
  en: "The English version of this post is being written. Showing the Vietnamese version for now.",
  zh: "本文的中文版正在编写中，暂时显示越南语版本。",
  hant: "本文的中文版正在編寫中，暫時顯示越南語版本。",
  es: "La versión en español de este artículo se está preparando. Por ahora se muestra la versión en vietnamita.",
};

const DATE_LOCALE = { vi: "vi-VN", en: "en-GB", zh: "zh-CN", es: "es-ES" } as const;
export const blogDate = (iso: string | null): Tx => {
  const d = iso ? new Date(iso) : new Date();
  const f = (l: keyof typeof DATE_LOCALE) => d.toLocaleDateString(DATE_LOCALE[l], { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });
  return { vi: f("vi"), en: f("en"), zh: f("zh"), es: f("es") };
};
