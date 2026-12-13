// Đồng bộ Vườn học tập giữa các máy của cùng một tài khoản: bản nào sửa sau (mt lớn hơn) thì thắng.
// Lưu ở Storage riêng tư "the-nho/vuon/<user id>.json".
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { mergeFirst, validGarden, type Garden } from "@/lib/garden";

const BUCKET = "the-nho";
const MAX = 256 * 1024;

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Cần đăng nhập để đồng bộ" }, { status: 401 });

  const text = await req.text();
  if (text.length > MAX) return NextResponse.json({ error: "Dữ liệu quá lớn" }, { status: 413 });
  let local: Garden | null = null;
  try { const x = JSON.parse(text); local = x === null ? null : validGarden(x) ? x : undefined as never; } catch { /* bỏ qua */ }
  if (local === undefined) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });

  const admin = createAdminClient();
  const path = `vuon/${user.id}.json`;
  let remote: Garden | null = null;
  const { data: file, error } = await admin.storage.from(BUCKET).download(path);
  if (file) {
    try { const x = JSON.parse(await file.text()); if (validGarden(x)) remote = x; } catch { /* hỏng thì coi như trống */ }
  } else if (error && !/not.?found|404/i.test(`${error.message} ${(error as { status?: number }).status ?? ""}`)) {
    return NextResponse.json({ error: "Không đọc được dữ liệu đã lưu" }, { status: 502 });
  }

  // ?first=1: máy này chưa từng đồng bộ -> không ghi đè vườn có sẵn, chỉ cộng thêm phần vừa kiếm.
  const first = new URL(req.url).searchParams.get("first") === "1";
  const win = remote && local && first ? mergeFirst(remote, local)
    : !remote || (local && (local.mt ?? 0) > (remote.mt ?? 0)) ? local : remote;
  if (win && win !== remote) {
    const up = await admin.storage.from(BUCKET).upload(path, JSON.stringify(win), { upsert: true, contentType: "application/json" });
    if (up.error) return NextResponse.json({ error: "Không lưu được" }, { status: 502 });
  }
  return NextResponse.json(win, { headers: { "cache-control": "no-store" } });
}
