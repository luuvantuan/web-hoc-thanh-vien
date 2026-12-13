import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

// SePay gọi vào đây mỗi khi tài khoản ngân hàng có giao dịch.
// Cấu hình trong SePay: URL = https://<web-cua-ban>/api/sepay-webhook, Kiểu chứng thực = API Key.
type SepayPayload = {
  id: number;
  transferType: "in" | "out";
  transferAmount: number;
  content?: string;
  code?: string | null;
  description?: string;
};

function authorized(req: Request) {
  const expected = `Apikey ${process.env.SEPAY_API_KEY ?? ""}`;
  const got = req.headers.get("authorization") ?? "";
  const a = Buffer.from(got);
  const b = Buffer.from(expected);
  return !!process.env.SEPAY_API_KEY && a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ success: false }, { status: 401 });

  const tx = (await req.json()) as SepayPayload;
  if (tx.transferType !== "in") return NextResponse.json({ success: true, skipped: "out" });

  // Tìm mã đơn (DON + 6 ký tự) trong nội dung chuyển khoản.
  const text = `${tx.code ?? ""} ${tx.content ?? ""} ${tx.description ?? ""}`.toUpperCase();
  const code = text.match(/DON[A-Z0-9]{6}/)?.[0];
  if (!code) return NextResponse.json({ success: true, skipped: "no_code" });

  const { data, error } = await createAdminClient().rpc("confirm_payment", {
    p_code: code,
    p_amount: Math.round(tx.transferAmount),
    p_sepay_id: tx.id,
  });
  if (error) {
    // Trùng sepay_id = SePay gửi lại giao dịch đã xử lý -> coi như thành công.
    if (error.code === "23505") return NextResponse.json({ success: true, result: "duplicate" });
    console.error("confirm_payment", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
  return NextResponse.json({ success: true, result: data });
}
