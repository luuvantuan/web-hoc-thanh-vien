// Bài tập tương tác và thẻ nhớ viết ngay trong nội dung bài học bằng hai khối:
//
// ```bai-tap                      ```the-nho
// TN: Câu hỏi trắc nghiệm          Mặt trước :: Mặt sau
// - phương án sai                  Mặt trước :: Mặt sau
// * phương án đúng (nhiều * = chọn nhiều)
// > giải thích (tuỳ chọn)
//
// DS: Đề chung cho câu đúng/sai
// + mệnh đề đúng
// - mệnh đề sai
//
// ĐIỀN: 2 + 3 = [[5]]; nhiều đáp án chấp nhận: [[0,5|1/2]]
//
// NỐI: Đề           XẾP: Đề (viết các dòng theo thứ tự đúng)
// Trái = Phải       bước 1
//                   bước 2
//
// TL: Câu tự luận (AI chấm)
// > đáp án mẫu / tiêu chí chấm
// ```
// Các câu cách nhau bằng một dòng trống.
import { marked } from "marked";

export type Item =
  | { id: string; kind: "tn"; q: string; options: string[]; correct: number[]; explain?: string }
  | { id: string; kind: "ds"; q: string; statements: string[]; truth: boolean[]; explain?: string }
  | { id: string; kind: "dien"; parts: string[]; blanks: string[][]; explain?: string }
  | { id: string; kind: "noi"; q: string; left: string[]; right: string[]; explain?: string }
  | { id: string; kind: "xep"; q: string; steps: string[]; explain?: string }
  | { id: string; kind: "tl"; q: string; key: string; explain?: string };

export type Card = { id: string; front: string; back: string };

const inline = (s: string) => marked.parseInline(s.trim(), { async: false }) as string;

function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

function parseItem(raw: string, ns: string): Item | null {
  const lines = raw.split("\n").map((l) => l.trimEnd()).filter((l) => l.trim());
  if (!lines.length) return null;
  const m = lines[0].match(/^(TN|DS|ĐIỀN|DIEN|NỐI|NOI|XẾP|XEP|TL):\s*(.*)$/i);
  if (!m) return null;
  const type = m[1].toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace("Đ", "D");
  const head = m[2];
  const body = lines.slice(1);
  const explainLines = body.filter((l) => l.startsWith(">")).map((l) => l.slice(1).trim());
  const explain = explainLines.length ? inline(explainLines.join("<br>")) : undefined;
  const rest = body.filter((l) => !l.startsWith(">"));
  const id = `${ns}-${hash(raw)}`;
  switch (type) {
    case "TN": {
      const opts = rest.filter((l) => /^[-*]\s/.test(l));
      return {
        id, kind: "tn", q: inline(head), explain,
        options: opts.map((l) => inline(l.slice(2))),
        correct: opts.flatMap((l, i) => (l.startsWith("*") ? [i] : [])),
      };
    }
    case "DS": {
      const st = rest.filter((l) => /^[-+]\s/.test(l));
      return { id, kind: "ds", q: inline(head), explain, statements: st.map((l) => inline(l.slice(2))), truth: st.map((l) => l.startsWith("+")) };
    }
    case "DIEN": {
      const text = [head, ...rest].join("\n");
      const segs = text.split(/\[\[(.+?)\]\]/);
      return {
        id, kind: "dien", explain,
        parts: segs.filter((_, i) => i % 2 === 0).map((s) => inline(s).replace(/\n/g, "<br>")),
        blanks: segs.filter((_, i) => i % 2 === 1).map((s) => s.split("|").map((x) => x.trim())),
      };
    }
    case "NOI": {
      const pairs = rest.filter((l) => l.includes(" = ")).map((l) => l.split(" = "));
      return { id, kind: "noi", q: inline(head), explain, left: pairs.map((p) => inline(p[0])), right: pairs.map((p) => inline(p.slice(1).join(" = "))) };
    }
    case "XEP":
      return { id, kind: "xep", q: inline(head), explain, steps: rest.map((l) => inline(l.replace(/^\d+[.)]\s*/, ""))) };
    case "TL":
      return { id, kind: "tl", q: inline(head), key: explainLines.join("\n"), explain };
  }
  return null;
}

/** Tách các khối bài tập / thẻ nhớ ra khỏi nội dung bài (phần còn lại vẫn hiển thị như cũ). */
export function extractPractice(content: string, ns: string) {
  const items: Item[] = [];
  const groups: Item[][] = [];
  const cards: Card[] = [];
  // Bản dịch nối sau <!-- ml:xx --> có khối bài tập riêng: chỉ đọc phần đứng trước để không đếm trùng.
  const rest = content.replace(/\r\n/g, "\n").split(/\n*<!-- ml:(?:en|zh|es) -->/)[0].replace(/^```(bai-tap|the-nho)\s*\n([\s\S]*?)^```\s*$/gm, (_, kind: string, body: string) => {
    if (kind === "bai-tap") {
      const g: Item[] = [];
      for (const raw of body.split(/\n\s*\n/)) {
        const it = parseItem(raw.trim(), ns);
        if (it) { items.push(it); g.push(it); }
      }
      if (!g.length) return "";
      groups.push(g);
      // Đánh dấu chỗ của khối để trang bài học hiện bài tập ngay sau phần lí thuyết tương ứng.
      return `\n\n<!--px:${groups.length - 1}-->\n\n`;
    } else {
      for (const line of body.split("\n")) {
        const i = line.indexOf("::");
        if (i < 0) continue;
        const front = line.slice(0, i).trim();
        // Trường thứ 3 (tuỳ chọn): hình minh hoạ — emoji hoặc đường dẫn ảnh. "Lửa :: fire :: 🔥"
        const [back, art] = line.slice(i + 2).split("::").map((x) => x.trim());
        const pic = !art ? "" : /^(https?:)?\/\/|^\//.test(art) ? `<img class="fc-art" src="${art.replace(/"/g, "&quot;")}" alt="">` : `<span class="fc-art">${art}</span>`;
        cards.push({ id: `${ns}-${hash(front)}`, front: inline(front), back: pic + inline(back) });
      }
    }
    return "";
  });
  return { content: rest, items, groups, cards };
}

/** Câu chấm tự động được (dùng cho đề thi thử). */
export const autoGradable = (it: Item) => it.kind !== "tl";
