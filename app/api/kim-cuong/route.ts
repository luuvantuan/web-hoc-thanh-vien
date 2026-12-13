// Tổng kim cương tài khoản đã mua (cộng từ các đơn đã thanh toán). Chưa chạy SQL kim cương thì trả 0.
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Cần đăng nhập" }, { status: 401 });
  // Lọc theo user_id: admin đọc được mọi đơn nên không thể chỉ dựa vào RLS.
  const { data, error } = await supabase.from("orders").select("gems").eq("user_id", user.id).eq("status", "paid").gt("gems", 0);
  const total = error ? 0 : (data ?? []).reduce((a, o) => a + (o.gems as number), 0);
  return NextResponse.json({ uid: user.id, total }, { headers: { "cache-control": "no-store" } });
}
