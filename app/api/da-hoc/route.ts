// Đồng bộ các bài "đã học xong" giữa các máy của cùng một tài khoản: gộp từng bài, lần đổi sau thắng.
// Lưu ở Storage riêng tư "the-nho/da-hoc/<user id>.json" (cùng bucket với thẻ nhớ và Vườn).
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { cleanDone, mergeDone, type DoneMap } from "@/lib/da-hoc";

const BUCKET = "the-nho";
const MAX = 1024 * 1024;

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Cần đăng nhập để đồng bộ" }, { status: 401 });

  const text = await req.text();
  if (text.length > MAX) return NextResponse.json({ error: "Dữ liệu quá lớn" }, { status: 413 });
  let local: DoneMap;
  try { local = cleanDone(JSON.parse(text)); } catch { return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 }); }

  const admin = createAdminClient();
  const path = `da-hoc/${user.id}.json`;
  let remote: DoneMap = {};
  const { data: file, error } = await admin.storage.from(BUCKET).download(path);
  if (file) {
    try { remote = cleanDone(JSON.parse(await file.text())); } catch { /* hỏng thì coi như trống */ }
  } else if (error && !/not.?found|404|400/i.test(`${error.message} ${(error as { status?: number }).status ?? ""}`)) {
    return NextResponse.json({ error: "Không đọc được dữ liệu đã lưu" }, { status: 502 });
  }

  const merged = mergeDone(remote, local);
  if (JSON.stringify(merged) !== JSON.stringify(remote)) {
    const up = await admin.storage.from(BUCKET).upload(path, JSON.stringify(merged), { upsert: true, contentType: "application/json" });
    if (up.error) return NextResponse.json({ error: "Không lưu được" }, { status: 502 });
  }
  return NextResponse.json(merged, { headers: { "cache-control": "no-store" } });
}
