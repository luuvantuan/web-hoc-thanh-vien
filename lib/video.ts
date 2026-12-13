import { marked } from "marked";

// Lấy ID video YouTube từ mọi dạng link (watch, youtu.be, shorts, live, embed). Không phải YouTube → null.
export function youtubeId(url: string): string | null {
  try {
    const u = new URL(url.trim());
    const host = u.hostname.replace(/^(www|m)\./, "");
    let id: string | null = null;
    if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      id = u.searchParams.get("v");
      const m = u.pathname.match(/^\/(shorts|live|embed)\/([^/?#]+)/);
      if (!id && m) id = m[2];
    }
    return id && /^[\w-]{6,20}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

// Đổi link YouTube/Vimeo thường thành link nhúng. Link khác (Bunny...) giữ nguyên.
export function toEmbedUrl(url: string): string {
  const yt = youtubeId(url);
  if (yt) return `https://www.youtube.com/embed/${yt}`;
  try {
    const u = new URL(url);
    if (u.hostname === "vimeo.com") return `https://player.vimeo.com/video${u.pathname}`;
  } catch {}
  return url;
}

const videoBox = (src: string) =>
  `<div class="video"><iframe src="${src}" title="Video" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>`;

// Markdown bài học → HTML. Một dòng chỉ chứa link YouTube/Vimeo sẽ thành video nhúng ngay tại chỗ.
export function lessonHtml(md: string): string {
  // Khối ```viet-chu (chữ Hán cần tập viết) → ô viết chữ, được gắn hoạt hình phía trình duyệt (HanziTap).
  md = md.replace(/^```viet-chu[ \t]*\n([\s\S]*?)^```[ \t]*$/gm, (_m, chars: string) =>
    `\n<div class="hz-block" data-chars="${chars.replace(/[^\p{Script=Han}]/gu, "")}"></div>\n`);
  const withVideos = md.replace(/^[ \t]*(https?:\/\/\S+)[ \t]*$/gm, (line, url: string) => {
    const isVimeo = /^https?:\/\/(www\.)?vimeo\.com\/\d+/.test(url);
    return youtubeId(url) || isVimeo ? `\n${videoBox(toEmbedUrl(url))}\n` : line;
  });
  // **…** có chữ Hán: CommonMark không nhận in đậm khi dấu câu toàn khổ (）“：…) sát chữ Hán, nên đổi thẳng sang <strong>.
  const cjkBold = withVideos.replace(/\*\*(?=\S)([^*\n]*?\p{Script=Han}[^*\n]*?)\*\*/gu, "<strong>$1</strong>");
  const html = marked.parse(cjkBold, { async: false, breaks: true }) as string;
  // Bảng nhiều cột: cho cuộn ngang trong khung riêng để không làm vỡ trang trên điện thoại.
  return foldAnswers(html.replace(/<table>/g, '<div class="table-scroll"><table>').replace(/<\/table>/g, "</table></div>"));
}

// Đoạn bắt đầu bằng "**Đáp án…**" (tới tiêu đề ## kế tiếp, đường kẻ ngang hoặc hết bài)
// được gói vào khung Hiện/Ẩn để học sinh tự làm trước rồi mới xem lời giải.
function foldAnswers(html: string): string {
  return html.replace(/<p><strong>(Đáp án[^<]*)<\/strong>:?\s*([\s\S]*?)(?=(?:<!--b:\d+-->\s*)?(?:<h2|<hr)|$)/g, (_m, label: string, rest: string) => {
    const body = rest.startsWith("</p>") ? rest.slice(4) : `<p>${rest}`;
    const title = label.replace(/:\s*$/, "").trim();
    return `<details class="dap-an"><summary><span class="dap-an-show">Hiện ${title.toLowerCase()}</span><span class="dap-an-hide">Ẩn ${title.toLowerCase()}</span></summary><div class="dap-an-body">${body}</div></details>`;
  });
}
