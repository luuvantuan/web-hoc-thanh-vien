// Tệp khoá IndexNow: máy tìm kiếm đọc để xác nhận trang này đúng là của mình (lib/seo pingIndexNow).
import { INDEXNOW_KEY } from "@/lib/seo";

export const dynamic = "force-static";
export function GET() {
  return new Response(INDEXNOW_KEY, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
