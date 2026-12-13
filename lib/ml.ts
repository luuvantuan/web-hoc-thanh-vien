// Đa ngôn ngữ cho mọi mảng ngoài Phổ thông và Ngoại ngữ (luật 06/12/2026):
// tiếng Việt là ngôn ngữ chính, tiếng Anh, tiếng Trung giản thể, tiếng Trung phồn thể và tiếng Tây Ban Nha là ngôn ngữ phụ,
// đổi bằng nút chuyển ngữ (components/MlSwitch.tsx). Phồn thể sinh tự động từ giản thể (opencc) — không viết tay.
// Mọi chữ đổi theo nút: <M f={...} /> in đủ 5 bản, CSS (.ml-*) hiện bản đang chọn theo :root[data-ml].
import * as OpenCC from "opencc-js/cn2t";
import { LANG_ML, NN_AREA, NN_COURSES } from "@/lib/ml-ngoai-ngu";
import { OWNER } from "@/lib/owner";
export { LANG_ML };

export type MlLang = "vi" | "en" | "zh" | "hant" | "es";
export const ML_LANGS: [MlLang, string][] = [
  ["vi", "Tiếng Việt"],
  ["en", "English"],
  ["zh", "简体中文"],
  ["hant", "繁體中文"],
  ["es", "Español"],
];
/** Một chữ ở 4 ngôn ngữ viết tay; phồn thể đổi từ zh. Thiếu bản nào thì hiện tiếng Việt. */
export type Tx = { vi: string; en?: string; zh?: string; es?: string };

export const ML_AREAS = new Set<string>([]); // mảng có nút đổi ngôn ngữ, vd. ["ky-nang"]
export const isMlArea = (area?: string) => !!area && ML_AREAS.has(area);

const cn2t = OpenCC.Converter({ from: "cn", to: "tw" });
export const toHant = (s: string) => cn2t(s);

/** Bản của một ngôn ngữ (phồn thể đổi từ giản thể), thiếu thì lấy tiếng Việt. */
export function pick(f: Tx, lang: MlLang): string {
  if (lang === "hant") return f.zh ? toHant(f.zh) : f.vi;
  return f[lang] ?? f.vi;
}

const tx = (vi: string, en: string, zh: string, es: string): Tx => ({ vi, en, zh, es });

// ───────────────────────────── Mảng ─────────────────────────────
// Bản dịch phần giới thiệu mảng, tên mảng và thông tin khoá sang en / zh / es (mảng trong ML_AREAS).
export const AREA_ML: Record<string, { name: Tx; desc: Tx; who: Tx; points: Tx[] }> = {};

export const AREA_NAME_ML: Record<string, Tx> = {};

export const COURSE_ML: Record<string, { name: Tx; subtitle: Tx; level: Tx; learn: Tx[] }> = {};

export const UI = {
  langLabel: tx("Ngôn ngữ:", "Language:", "语言：", "Idioma:"),
  chooseOtherArea: tx("← Chọn mảng khác", "← Choose another area", "← 选择其他领域", "← Elegir otra área"),
  courses: tx("Các khoá học", "Courses", "课程", "Cursos"),
  learnTitle: tx("Bạn sẽ học được gì", "What you'll learn", "你会学到什么", "Qué aprenderás"),
  noCourses: tx("Mảng này chưa có khoá học nào.", "There are no courses in this area yet.", "这个领域还没有课程。", "Todavía no hay cursos en esta área."),
  wantMore: tx("Muốn học thêm?", "Want to learn more?", "想学更多？", "¿Quieres aprender más?"),
  start: tx("Vào học", "Start learning", "开始学习", "Empezar"),
  plan: tx("📅 Lập kế hoạch học", "📅 Study plan", "📅 制定学习计划", "📅 Plan de estudio"),
  unlock: tx("Mở khoá toàn bộ", "Unlock all courses", "解锁全部课程", "Desbloquear todos los cursos"),
  shareCourse: tx("Chia sẻ khoá học này với bạn bè:", "Share this course with friends:", "把这门课程分享给朋友：", "Comparte este curso con tus amigos:"),
  shareLesson: tx("Thấy bài hay? Chia sẻ:", "Found this lesson useful? Share it:", "觉得这篇有帮助？分享给朋友：", "¿Te ha servido esta lección? Compártela:"),
  curriculum: tx("Nội dung khoá học", "Course curriculum", "课程目录", "Contenido del curso"),
  free: tx("Miễn phí", "Free", "免费", "Gratis"),
  flashcards: tx("🃏 Thẻ nhớ", "🃏 Flashcards", "🃏 记忆卡", "🃏 Tarjetas"),
  practice: tx("✍️ Luyện tập", "✍️ Practice", "✍️ 练习", "✍️ Practicar"),
  prev: tx("← Bài trước", "← Previous lesson", "← 上一篇", "← Lección anterior"),
  next: tx("Bài tiếp theo →", "Next lesson →", "下一篇 →", "Siguiente lección →"),
  copy: tx("Sao chép liên kết", "Copy link", "复制链接", "Copiar enlace"),
  copied: tx("Đã chép", "Copied", "已复制", "Copiado"),
  follow: tx("Theo dõi fanpage", "Follow fanpage", "关注主页", "Seguir la página"),
  practiceNote: tx(
    "Bài tập và thẻ nhớ đang viết bằng tiếng Việt.",
    "Exercises and flashcards are currently in Vietnamese.",
    "练习和记忆卡目前是越南语。",
    "Los ejercicios y las tarjetas están por ahora en vietnamita.",
  ),
  locked: tx("Bài này dành cho thành viên", "This lesson is for members", "本课仅限会员", "Esta lección es para miembros"),
  lockedFree: tx(
    "Đăng ký thành viên miễn phí (chỉ cần email) để học bài này cùng bài tập, thẻ nhớ và thi thử của mọi khoá.",
    "Sign up for a free membership (just an email) to study this lesson along with the exercises, flashcards and practice tests of every course.",
    "免费注册会员（只需邮箱），即可学习本课以及所有课程的练习、记忆卡和模拟测试。",
    "Regístrate gratis como miembro (solo necesitas un correo) para estudiar esta lección junto con los ejercicios, tarjetas y exámenes de práctica de todos los cursos.",
  ),
  lockedPaid: tx("Tham gia để học bài này và toàn bộ các khoá khác.", "Join to study this lesson and every other course.", "加入即可学习本课和所有其他课程。", "Únete para estudiar esta lección y todos los demás cursos."),
  register: tx("Đăng ký miễn phí", "Sign up for free", "免费注册", "Regístrate gratis"),
  registerPaid: tx("Nâng cấp tài khoản để học ngay", "Upgrade your account to start learning", "升级账户，立即学习", "Mejora tu cuenta para empezar ya"),
  choosePlan: tx("Chọn gói thành viên", "Choose a membership plan", "选择会员方案", "Elegir un plan de membresía"),
  haveAccount: tx("Đã là thành viên?", "Already a member?", "已经是会员？", "¿Ya eres miembro?"),
  login: tx("Đăng nhập", "Log in", "登录", "Iniciar sesión"),
  reviewCourse: tx("🔁 Ôn tập tổng hợp cả khoá", "🔁 Review the whole course", "🔁 全课程综合复习", "🔁 Repasar todo el curso"),
  chooseLang: tx("Bạn muốn học ngôn ngữ nào?", "Which language do you want to learn?", "你想学哪种语言？", "¿Qué idioma quieres aprender?"),
  otherLangs: tx("Ngôn ngữ khác:", "Other languages:", "其他语言：", "Otros idiomas:"),
  choose: tx("Chọn", "Choose", "选择", "Elegir"),
  noCoursesYet: tx("Chưa có khoá học nào.", "No courses yet.", "还没有课程。", "Todavía no hay cursos."),
  wordTapHint: tx(
    "Mẹo: bấm vào một từ trong bài để nghe đọc và xem nghĩa.",
    "Tip: tap a word in the lesson to hear it and see its meaning.",
    "提示：点击课文中的单词即可听发音、看释义。",
    "Consejo: toca una palabra de la lección para oírla y ver su significado.",
  ),
  reviewToday: tx("🃏 Ôn tập hôm nay", "🃏 Today's review", "🃏 今日复习", "🃏 Repaso de hoy"),
};

export const lessonsN = (n: number): Tx => tx(`${n} bài`, n === 1 ? "1 lesson" : `${n} lessons`, `${n} 课`, n === 1 ? "1 lección" : `${n} lecciones`);
export const coursesN = (n: number): Tx => tx(`${n} khoá`, n === 1 ? "1 course" : `${n} courses`, `${n} 门课程`, n === 1 ? "1 curso" : `${n} cursos`);
export const forWho = (who: Tx): Tx => ({
  vi: `Dành cho: ${who.vi}`,
  en: `For: ${who.en ?? who.vi}`,
  zh: `适合：${who.zh ?? who.vi}`,
  es: `Para: ${who.es ?? who.vi}`,
});
export const authorLine = tx(`Người soạn: ${OWNER.short}`, `Author: ${OWNER.shortAscii}`, `编写：${OWNER.short}`, `Autor: ${OWNER.short}`);
export const allFree = tx("miễn phí toàn bộ", "all free", "全部免费", "todo gratis");
export const practiceN = (n: number): Tx => tx(`✍️ Làm bài tập · ${n} câu`, `✍️ Practice · ${n} questions`, `✍️ 练习 · ${n} 题`, `✍️ Practicar · ${n} preguntas`);
/** Nối nhiều bản Tx bằng dấu " · ". */
export function join(parts: Tx[], sep = " · "): Tx {
  const g = (k: "vi" | "en" | "zh" | "es") => parts.map((p) => p[k] ?? p.vi).join(sep);
  return { vi: g("vi"), en: g("en"), zh: g("zh"), es: g("es") };
}
