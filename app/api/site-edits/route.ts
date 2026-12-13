// Đọc (mọi người) và lưu (chỉ admin) các chỉnh sửa tại chỗ. Lưu ở Storage riêng tư "site-edits/edits.json".
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { MAX_EDITS, cleanEdit, editKey, type Edit } from "@/lib/site-edits";

const BUCKET = "site-edits";
const FILE = "edits.json";

/** Danh sách đã lưu; null = đọc lỗi (không được ghi đè khi đó). */
async function read(): Promise<Edit[] | null> {
  const { data, error } = await createAdminClient().storage.from(BUCKET).download(FILE);
  if (data) {
    try { return (JSON.parse(await data.text()) as unknown[]).map(cleanEdit).filter((e): e is Edit => !!e); } catch { return null; }
  }
  const status = `${error?.message} ${(error as { status?: number } | null)?.status ?? ""} ${(error as { originalError?: { status?: number } } | null)?.originalError?.status ?? ""}`;
  return /not.?found|404|400/i.test(status) ? [] : null;
}

export async function GET() {
  const list = await read().catch(() => null);
  return NextResponse.json(list ?? [], { headers: { "cache-control": "no-store" } });
}

export async function POST(req: Request) {
  // Chặn gửi chéo trang: chỉ nhận yêu cầu từ chính trang web này.
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host")) return NextResponse.json({ error: "Nguồn không hợp lệ" }, { status: 403 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Cần đăng nhập" }, { status: 401 });
  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
  if (!profile?.is_admin) return NextResponse.json({ error: "Chỉ quản trị viên được sửa" }, { status: 403 });

  const body = (await req.json().catch(() => null)) as { edit?: unknown; remove?: boolean } | null;
  const edit = cleanEdit(body?.edit);
  if (!edit) return NextResponse.json({ error: "Dữ liệu không hợp lệ (đường dẫn phải bắt đầu bằng https://, / , mailto: hoặc tel:)" }, { status: 400 });

  const list = await read();
  if (!list) return NextResponse.json({ error: "Không đọc được dữ liệu đã lưu" }, { status: 502 });
  const next = list.filter((e) => editKey(e) !== editKey(edit));
  if (!body?.remove) next.push(edit);
  if (next.length > MAX_EDITS) return NextResponse.json({ error: "Quá nhiều chỉnh sửa" }, { status: 413 });

  const storage = createAdminClient().storage;
  const put = () => storage.from(BUCKET).upload(FILE, JSON.stringify(next), { upsert: true, contentType: "application/json" });
  let up = await put();
  if (up.error) {
    await storage.createBucket(BUCKET, { public: false });
    up = await put();
  }
  if (up.error) return NextResponse.json({ error: "Không lưu được" }, { status: 502 });
  return NextResponse.json(next);
}
