// Chia nội dung Markdown của bài học / bài blog thành từng khối để admin sửa ngay trên trang (components/BlockEditor).
// Khối = đoạn văn, tiêu đề, danh sách, bảng, ảnh, dòng video, khối bài tập ```...```, cách nhau bằng dòng trống.
// Trang chèn <!--b:N--> trước mỗi khối (vô hình với người đọc); trình duyệt của admin dựa vào đó gắn nút ✎ lên từng khối.
// Dữ liệu vẫn lưu nguyên một chuỗi Markdown như cũ: không đổi cơ sở dữ liệu, không phải chuyển bài cũ.

export type Block = { start: number; end: number; text: string };

const FENCE = /^(```|~~~)/;
const LIST = /^([-*+]|\d+[.)])\s/;
const opens = (s: string) => (s.match(/<(details|div|figure|table|ul|ol)\b/gi)?.length ?? 0) - (s.match(/<\/(details|div|figure|table|ul|ol)>/gi)?.length ?? 0);

/** Các khối của phần nội dung chính, kèm vị trí trong chuỗi gốc. */
export function splitBlocks(md: string): Block[] {
  const out: Block[] = [];
  let cur: Block | null = null;
  let fence = "";
  let blank = false;
  let pos = 0;
  for (const line of md.split("\n")) {
    const lineEnd = pos + line.length;
    const t = line.trim();
    if (fence) {
      if (t.startsWith(fence) && t.slice(fence.length).trim() === "") fence = "";
      cur!.end = lineEnd;
    } else if (!t) {
      blank = true;
    } else {
      const indented = /^[ \t]/.test(line);
      const prevLast = cur ? (cur.text.split("\n").filter((l) => l.trim() && !/^[ \t]/.test(l)).pop() ?? "") : "";
      const curText = cur ? md.slice(cur.start, cur.end) : "";
      const continues = cur && (
        !blank && !/^#{1,6}\s/.test(t) // dòng liền nhau thuộc cùng khối, trừ tiêu đề
        || blank && (indented || (LIST.test(t) && LIST.test(prevLast.trim())) || opens(curText) > 0)
      );
      if (continues && cur) cur.end = lineEnd;
      else {
        cur = { start: pos, end: lineEnd, text: "" };
        out.push(cur);
      }
      if (FENCE.test(t)) fence = t.slice(0, 3);
      blank = false;
    }
    if (cur) cur.text = md.slice(cur.start, cur.end);
    pos = lineEnd + 1;
  }
  return out;
}

/** Chèn dấu <!--b:N--> trước mỗi khối để trang biết khối nào ở đâu. */
export function markBlocks(md: string): string {
  const blocks = splitBlocks(md);
  let out = "", at = 0;
  blocks.forEach((b, i) => {
    out += md.slice(at, b.start) + `\n\n<!--b:${i}-->\n\n`;
    at = b.start;
  });
  return out + md.slice(at);
}

/** Phần nội dung chính (tiếng Việt / bản gốc): trước dấu bản dịch đầu tiên. Bản dịch không sửa theo khối. */
export function mainLength(content: string): number {
  const m = /\n*<!-- (?:ml:(?:en|zh|es)|vi|en) -->/.exec(content);
  return m ? m.index : content.length;
}

export type BlockOp =
  | { op: "edit"; index: number; old: string; text: string }
  | { op: "insert"; index: number; old: string; text: string } // chèn sau khối index (index = -1: lên đầu)
  | { op: "delete"; index: number; old: string }
  | { op: "move"; index: number; old: string; dir: -1 | 1 }
  | { op: "place"; index: number; old: string; to: number }; // kéo thả: đưa khối index tới vị trí to

/** Áp một thao tác lên nội dung. Trả null nếu khối đã đổi (người khác vừa sửa) để không ghi đè. */
export function applyBlockOp(content: string, o: BlockOp): string | null {
  const main = content.slice(0, mainLength(content));
  const rest = content.slice(main.length);
  const bs = splitBlocks(main);
  const b = bs[o.index];
  if (o.op === "insert" && o.index === -1) {
    const t = o.text.trim();
    return t ? (main.trim() ? `${t}\n\n${main.replace(/^\n+/, "")}` : t) + rest : null;
  }
  if (!b || b.text !== o.old) return null;
  let next: string;
  if (o.op === "edit") {
    const t = o.text.trim();
    if (!t) return applyBlockOp(content, { op: "delete", index: o.index, old: o.old });
    next = main.slice(0, b.start) + t + main.slice(b.end);
  } else if (o.op === "insert") {
    const t = o.text.trim();
    if (!t) return null;
    next = main.slice(0, b.end) + `\n\n${t}` + main.slice(b.end);
  } else if (o.op === "delete") {
    const after = bs[o.index + 1];
    next = after ? main.slice(0, b.start) + main.slice(after.start) : main.slice(0, b.start).replace(/\s+$/, "") + main.slice(b.end);
  } else if (o.op === "place") {
    if (!bs[o.to]) return null;
    const texts = bs.map((x) => x.text);
    texts.splice(o.to, 0, ...texts.splice(o.index, 1));
    // Giữ khoảng cách giữa các vị trí; chỗ không có dòng trống thì thêm để hai khối không dính vào nhau.
    const gap = (i: number) => { const g = main.slice(bs[i].end, bs[i + 1].start); return /\n\s*\n/.test(g) ? g : "\n\n"; };
    next = main.slice(0, bs[0].start) + texts.map((t, i) => t + (i < bs.length - 1 ? gap(i) : "")).join("") + main.slice(bs[bs.length - 1].end);
  } else {
    const j = o.index + o.dir;
    const c = bs[j];
    if (!c) return null;
    const [a1, a2] = j < o.index ? [c, b] : [b, c];
    next = main.slice(0, a1.start) + a2.text + main.slice(a1.end, a2.start) + a1.text + main.slice(a2.end);
  }
  return next + rest;
}
