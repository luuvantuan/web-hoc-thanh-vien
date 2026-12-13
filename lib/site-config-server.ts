// Đọc và ghi bố cục admin (lib/site-config.ts) trong Storage riêng tư "site-edits/layout.json".
// Bản đọc được lưu đệm 10 phút; lưu trong trang quản trị làm mới ngay (tag "site-config").
import "server-only";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { cleanConfig, type SiteConfig } from "@/lib/site-config";

const BUCKET = "site-edits";
const FILE = "layout.json";

/** null = đọc lỗi (không được ghi đè khi đó); {} = chưa có file. */
export async function readSiteConfigRaw(): Promise<SiteConfig | null> {
  const { data, error } = await createAdminClient().storage.from(BUCKET).download(FILE);
  if (data) {
    try { return cleanConfig(JSON.parse(await data.text())); } catch { return null; }
  }
  const status = `${error?.message} ${(error as { status?: number } | null)?.status ?? ""} ${(error as { originalError?: { status?: number } } | null)?.originalError?.status ?? ""}`;
  return /not.?found|404|400/i.test(status) ? {} : null;
}

const cached = unstable_cache(async () => (await readSiteConfigRaw()) ?? {}, ["site-config-v1"], { revalidate: 600, tags: ["site-config"] });

/** Bố cục hiện tại cho trang công khai. Lỗi đọc thì dùng bố cục mặc định trong code. */
export async function loadSiteConfig(): Promise<SiteConfig> {
  try { return await cached(); } catch { return {}; }
}

export async function writeSiteConfig(cfg: SiteConfig) {
  const storage = createAdminClient().storage;
  const body = JSON.stringify(cleanConfig(cfg));
  const put = () => storage.from(BUCKET).upload(FILE, body, { upsert: true, contentType: "application/json" });
  let up = await put();
  if (up.error) {
    await storage.createBucket(BUCKET, { public: false });
    up = await put();
  }
  if (up.error) throw new Error("Không lưu được bố cục");
}
