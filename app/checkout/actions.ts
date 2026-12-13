"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { GEM_SALES_OPEN } from "@/lib/site";

export async function createOrder(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/register?next=${encodeURIComponent("/#gia")}`);

  // Gói kim cương có mã "kc-…": chưa mở bán thì không tạo đơn.
  if (!GEM_SALES_OPEN && String(formData.get("plan")).startsWith("kc-")) redirect("/vuon");

  // Giá lấy từ database trong hàm create_order, người dùng không sửa được.
  const { data, error } = await supabase.rpc("create_order", { p_plan: String(formData.get("plan")) });
  if (error || !data) redirect(`/account?error=${encodeURIComponent(error?.message ?? "Không tạo được đơn")}`);
  redirect(`/checkout/${data.code}`);
}
