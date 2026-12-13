"use server";
// Lưu giao diện cả trang (lib/site-config.ts SKINS) vào site-edits/layout.json.
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { SKINS } from "@/lib/site-config";
import { readSiteConfigRaw, writeSiteConfig } from "@/lib/site-config-server";

export async function saveSkin(form: FormData) {
  await requireAdmin();
  const skin = String(form.get("skin") ?? "");
  if (!SKINS.some((k) => k.key === skin)) redirect("/admin/giao-dien?error=1");
  const cfg = await readSiteConfigRaw();
  if (cfg === null) redirect("/admin/giao-dien?error=1");
  await writeSiteConfig({ ...cfg, skin });
  updateTag("site-config");
  revalidatePath("/", "layout");
  redirect(`/admin/giao-dien?saved=${skin}`);
}
