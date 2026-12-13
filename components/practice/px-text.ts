"use client";
// Chữ giao diện của bài tập và thẻ nhớ theo ngôn ngữ đang chọn trên trang (nút chuyển ngữ của khoá/bài học).
// Trang không có nút chuyển ngữ (Phổ thông, Ôn tập, Thi thử…) luôn dùng tiếng Việt.
import { useOptionalCourseLanguage } from "@/components/CourseLanguage";
import { useMlLang } from "@/lib/use-ml-lang";

export type PxLocale = "vi" | "en" | "es" | "zh" | "hant";

const vi = {
  kinds: { tn: "Trắc nghiệm", ds: "Đúng / Sai", dien: "Điền vào chỗ trống", noi: "Nối", xep: "Sắp xếp", tl: "Tự luận", tlAi: "Tự luận · AI chấm" },
  q: (n: number) => `Câu ${n}`,
  right: "✓ Đúng", wrong: "✗ Chưa đúng", pct: (p: number) => `${p}% đúng`,
  multi: "(chọn nhiều đáp án)", t: "Đúng", f: "Sai", blank: (n: number) => `Ô trống ${n}`, choose: "— chọn —",
  sortHint: "(dùng ▲ ▼ để sắp xếp)", up: "Lên", down: "Xuống", order: "Thứ tự đúng:",
  errGrade: "Chưa chấm được, thử lại sau.", errNet: "Mất kết nối, thử lại sau.", essay: "Viết câu trả lời của bạn…",
  aiBusy: "AI đang chấm…", aiAsk: "🤖 Nhờ AI chấm", showKey: "Viết xong, xem đáp án mẫu", hideKey: "Ẩn đáp án mẫu",
  good: "Làm tốt:", fix: "Cần bổ sung, sửa:", aiNote: "AI có thể chấm chưa chính xác. Hãy so với đáp án mẫu và hỏi thầy cô khi cần.",
  key: "Đáp án mẫu", selfCompare: " — tự so sánh với bài của bạn",
  title1: "✍️ Bài tập thực hành", titleNow: "✍️ Luyện tập ngay", titleMore: "✍️ Luyện tập thêm",
  check: "Kiểm tra", redo: "Làm lại", redoAll: "Làm lại tất cả", submitAll: "Nộp và chấm cả bài",
  result: (t: number, n: number, p: number) => `Kết quả: ${t}/${n} câu · điểm ${p}/10`,
  checked: (d: number, n: number) => `Đã kiểm tra ${d}/${n} câu`,
  ratings: ["Quên", "Khó", "Nhớ", "Dễ"],
  done: (c: number) => `🎉 Xong phiên ôn (${c} lượt). Thẻ sẽ tự quay lại đúng lúc bạn sắp quên.`,
  undoLast: "↶ Hoàn tác thẻ cuối", close: "Đóng", left: (n: number) => `Còn ${n} thẻ`, read: "Đọc to mặt trước",
  undo: "↶ Hoàn tác", undoTitle: "Hoàn tác (phím Z)", back: "Mặt sau", flip: "Bấm để lật (phím cách)",
  tapHint: "👆 Chạm vào từ để xem nghĩa · chạm chỗ trống để lật",
  fcTitle: "🃏 Thẻ nhớ ôn tập", fcIntro: (n: number) => `${n} thẻ · ôn theo lặp lại ngắt quãng: thẻ khó gặp lại sớm, thẻ dễ giãn dần.`,
  fcAdded: (n: number) => `Đã thêm ${n} thẻ vào`, fcToday: "Ôn tập hôm nay", fcStart: "▶ Học bộ thẻ này",
};
export type PxText = typeof vi;

const en: PxText = {
  kinds: { tn: "Multiple choice", ds: "True / False", dien: "Fill in the blanks", noi: "Matching", xep: "Ordering", tl: "Open answer", tlAi: "Open answer · AI feedback" },
  q: (n) => `Question ${n}`,
  right: "✓ Correct", wrong: "✗ Not quite", pct: (p) => `${p}% correct`,
  multi: "(choose all that apply)", t: "True", f: "False", blank: (n) => `Blank ${n}`, choose: "— choose —",
  sortHint: "(use ▲ ▼ to reorder)", up: "Up", down: "Down", order: "Correct order:",
  errGrade: "Couldn't grade this yet, please try again later.", errNet: "Connection lost, please try again later.", essay: "Write your answer…",
  aiBusy: "AI is grading…", aiAsk: "🤖 Ask AI to grade", showKey: "Done — show the model answer", hideKey: "Hide the model answer",
  good: "Done well:", fix: "To add or fix:", aiNote: "AI grading can be wrong. Compare with the model answer and ask a teacher if needed.",
  key: "Model answer", selfCompare: " — compare it with yours",
  title1: "✍️ Practice", titleNow: "✍️ Practice now", titleMore: "✍️ More practice",
  check: "Check", redo: "Try again", redoAll: "Try all again", submitAll: "Submit and grade all",
  result: (t, n, p) => `Result: ${t}/${n} · score ${p}/10`,
  checked: (d, n) => `Checked ${d}/${n}`,
  ratings: ["Forgot", "Hard", "Good", "Easy"],
  done: (c) => `🎉 Session done (${c} reviews). Cards come back right before you'd forget them.`,
  undoLast: "↶ Undo last card", close: "Close", left: (n) => `${n} cards left`, read: "Read the front aloud",
  undo: "↶ Undo", undoTitle: "Undo (Z key)", back: "Back", flip: "Tap to flip (space bar)",
  tapHint: "👆 Tap a word to see its meaning · tap empty space to flip",
  fcTitle: "🃏 Flashcards", fcIntro: (n) => `${n} cards · spaced repetition: hard cards come back sooner, easy ones later.`,
  fcAdded: (n) => `${n} cards added to`, fcToday: "Today's review", fcStart: "▶ Study this deck",
};

const es: PxText = {
  kinds: { tn: "Opción múltiple", ds: "Verdadero / Falso", dien: "Completa los huecos", noi: "Relacionar", xep: "Ordenar", tl: "Respuesta abierta", tlAi: "Respuesta abierta · corrección con IA" },
  q: (n) => `Pregunta ${n}`,
  right: "✓ Correcto", wrong: "✗ Todavía no", pct: (p) => `${p}% correcto`,
  multi: "(elige todas las correctas)", t: "Verdadero", f: "Falso", blank: (n) => `Hueco ${n}`, choose: "— elige —",
  sortHint: "(usa ▲ ▼ para ordenar)", up: "Subir", down: "Bajar", order: "Orden correcto:",
  errGrade: "No se pudo corregir, inténtalo más tarde.", errNet: "Sin conexión, inténtalo más tarde.", essay: "Escribe tu respuesta…",
  aiBusy: "La IA está corrigiendo…", aiAsk: "🤖 Corregir con IA", showKey: "Listo, ver respuesta modelo", hideKey: "Ocultar respuesta modelo",
  good: "Bien hecho:", fix: "Para completar o corregir:", aiNote: "La IA puede equivocarse. Compara con la respuesta modelo y pregunta a tu profesor si hace falta.",
  key: "Respuesta modelo", selfCompare: " — compárala con la tuya",
  title1: "✍️ Practica", titleNow: "✍️ Practica ahora", titleMore: "✍️ Más práctica",
  check: "Comprobar", redo: "Repetir", redoAll: "Repetir todo", submitAll: "Entregar y corregir todo",
  result: (t, n, p) => `Resultado: ${t}/${n} · nota ${p}/10`,
  checked: (d, n) => `Comprobadas ${d}/${n}`,
  ratings: ["Olvidé", "Difícil", "Bien", "Fácil"],
  done: (c) => `🎉 Sesión terminada (${c} repasos). Las tarjetas volverán justo antes de que las olvides.`,
  undoLast: "↶ Deshacer la última", close: "Cerrar", left: (n) => `Quedan ${n} tarjetas`, read: "Leer en voz alta",
  undo: "↶ Deshacer", undoTitle: "Deshacer (tecla Z)", back: "Reverso", flip: "Toca para girar (barra espaciadora)",
  tapHint: "👆 Toca una palabra para ver su significado · toca un espacio vacío para girar",
  fcTitle: "🃏 Tarjetas de repaso", fcIntro: (n) => `${n} tarjetas · repetición espaciada: las difíciles vuelven antes, las fáciles después.`,
  fcAdded: (n) => `${n} tarjetas añadidas a`, fcToday: "Repaso de hoy", fcStart: "▶ Estudiar estas tarjetas",
};

const zh: PxText = {
  kinds: { tn: "选择题", ds: "判断题", dien: "填空题", noi: "连线题", xep: "排序题", tl: "问答题", tlAi: "问答题 · AI 批改" },
  q: (n) => `第 ${n} 题`,
  right: "✓ 正确", wrong: "✗ 还不对", pct: (p) => `正确 ${p}%`,
  multi: "（多选）", t: "对", f: "错", blank: (n) => `第 ${n} 空`, choose: "— 选择 —",
  sortHint: "（用 ▲ ▼ 排序）", up: "上移", down: "下移", order: "正确顺序：",
  errGrade: "暂时无法批改，请稍后再试。", errNet: "网络断开，请稍后再试。", essay: "写下你的答案……",
  aiBusy: "AI 正在批改……", aiAsk: "🤖 请 AI 批改", showKey: "写完了，看参考答案", hideKey: "隐藏参考答案",
  good: "做得好：", fix: "需要补充或修改：", aiNote: "AI 批改可能不准确，请对照参考答案，必要时请教老师。",
  key: "参考答案", selfCompare: " — 和你的答案对照",
  title1: "✍️ 练习", titleNow: "✍️ 马上练习", titleMore: "✍️ 更多练习",
  check: "检查", redo: "重做", redoAll: "全部重做", submitAll: "提交并批改全部",
  result: (t, n, p) => `结果：${t}/${n} 题 · ${p}/10 分`,
  checked: (d, n) => `已检查 ${d}/${n} 题`,
  ratings: ["忘了", "难", "记得", "容易"],
  done: (c) => `🎉 本轮复习完成（${c} 次）。卡片会在你快忘记时再出现。`,
  undoLast: "↶ 撤销上一张", close: "关闭", left: (n) => `还剩 ${n} 张`, read: "朗读正面",
  undo: "↶ 撤销", undoTitle: "撤销（Z 键）", back: "背面", flip: "点击翻面（空格键）",
  tapHint: "👆 点词语查看释义 · 点空白处翻面",
  fcTitle: "🃏 记忆卡", fcIntro: (n) => `${n} 张 · 间隔重复：难的卡片更早出现，容易的间隔越来越长。`,
  fcAdded: (n) => `已将 ${n} 张卡片加入`, fcToday: "今日复习", fcStart: "▶ 学习这组卡片",
};

const hant: PxText = {
  ...zh,
  kinds: { tn: "選擇題", ds: "判斷題", dien: "填空題", noi: "連線題", xep: "排序題", tl: "問答題", tlAi: "問答題 · AI 批改" },
  q: (n) => `第 ${n} 題`,
  right: "✓ 正確", wrong: "✗ 還不對", pct: (p) => `正確 ${p}%`,
  multi: "（多選）", t: "對", f: "錯", blank: (n) => `第 ${n} 空`, choose: "— 選擇 —",
  sortHint: "（用 ▲ ▼ 排序）", up: "上移", down: "下移", order: "正確順序：",
  errGrade: "暫時無法批改，請稍後再試。", errNet: "網路中斷，請稍後再試。", essay: "寫下你的答案……",
  aiBusy: "AI 正在批改……", aiAsk: "🤖 請 AI 批改", showKey: "寫完了，看參考答案", hideKey: "隱藏參考答案",
  good: "做得好：", fix: "需要補充或修改：", aiNote: "AI 批改可能不準確，請對照參考答案，必要時請教老師。",
  key: "參考答案", selfCompare: " — 和你的答案對照",
  title1: "✍️ 練習", titleNow: "✍️ 馬上練習", titleMore: "✍️ 更多練習",
  check: "檢查", redo: "重做", redoAll: "全部重做", submitAll: "提交並批改全部",
  result: (t, n, p) => `結果：${t}/${n} 題 · ${p}/10 分`,
  checked: (d, n) => `已檢查 ${d}/${n} 題`,
  ratings: ["忘了", "難", "記得", "容易"],
  done: (c) => `🎉 本輪複習完成（${c} 次）。卡片會在你快忘記時再出現。`,
  undoLast: "↶ 撤銷上一張", close: "關閉", left: (n) => `還剩 ${n} 張`, read: "朗讀正面",
  undo: "↶ 撤銷", undoTitle: "撤銷（Z 鍵）", back: "背面", flip: "點擊翻面（空白鍵）",
  tapHint: "👆 點詞語查看釋義 · 點空白處翻面",
  fcTitle: "🃏 記憶卡", fcIntro: (n) => `${n} 張 · 間隔重複：難的卡片更早出現，容易的間隔越來越長。`,
  fcAdded: (n) => `已將 ${n} 張卡片加入`, fcToday: "今日複習", fcStart: "▶ 學習這組卡片",
};

const TEXT: Record<PxLocale, PxText> = { vi, en, es, zh, hant };

/** Ngôn ngữ đang chọn trên trang (giống ShareBar); không có nút chuyển ngữ → tiếng Việt. */
export function usePxLocale(): PxLocale {
  const l = useOptionalCourseLanguage();
  const ml = useMlLang();
  if (!l?.medium) return ml ?? "vi";
  if (l.view === "vi") return "vi";
  if (l.view === "hant") return "hant";
  if (l.view === "en") return "en";
  return l.medium === "es" ? "es" : l.medium === "zh" ? "zh" : "en";
}

export function usePxText(): PxText {
  return TEXT[usePxLocale()];
}
