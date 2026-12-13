// Đồng bộ thẻ nhớ (bộ thẻ tự tạo + tiến độ ôn) giữa các máy của cùng một tài khoản.
// Máy gửi bản của mình lên -> server gộp với bản đã lưu (Storage riêng tư "the-nho/<user id>.json") -> trả bản đã gộp.
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { emptySnap, merge, sanitize, type Snapshot } from "@/lib/deck-sync";

const BUCKET = "the-nho";
const MAX = 8 * 1024 * 1024;

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Cần đăng nhập để đồng bộ" }, { status: 401 });

  const text = await req.text();
  if (text.length > MAX) return NextResponse.json({ error: "Dữ liệu quá lớn" }, { status: 413 });
  let local: Snapshot;
  try { local = sanitize(JSON.parse(text)); } catch { return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 }); }

  const admin = createAdminClient();
  const path = `${user.id}.json`;
  let remote = emptySnap();
  const { data: file, error } = await admin.storage.from(BUCKET).download(path);
  if (file) {
    try { remote = sanitize(JSON.parse(await file.text())); } catch { /* hỏng thì coi như trống */ }
  } else if (error && !/not.?found|404/i.test(`${error.message} ${(error as { status?: number }).status ?? ""}`)) {
    return NextResponse.json({ error: "Không đọc được dữ liệu đã lưu" }, { status: 502 });
  }

  const merged = merge(remote, local);
  const body = JSON.stringify(merged);
  if (body !== JSON.stringify(remote)) {
    const up = await admin.storage.from(BUCKET).upload(path, body, { upsert: true, contentType: "application/json" });
    if (up.error) return NextResponse.json({ error: "Không lưu được" }, { status: 502 });
  }
  return new NextResponse(body, { headers: { "content-type": "application/json", "cache-control": "no-store" } });
}
