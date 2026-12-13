// Thùng rác của trang quản trị: bài, khoá, mảng bị xoá được cất vào Storage riêng tư "site-edits/trash/"
// trước khi xoá khỏi bảng posts, để khôi phục được trong 30 ngày. Quá 30 ngày thì tự xoá hẳn.
// trash/index.json giữ danh sách món trong thùng và các đường dẫn bài đã xoá có chủ ý ("deleted"),
// để lệnh nhập khoá từ file (scripts/*.mjs) bỏ qua, không đưa bài đã xoá quay lại.
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AreaConf, ExtraArea } from "@/lib/site-config";

const BUCKET = "site-edits";
const INDEX = "trash/index.json";
const KEEP_DAYS = 30;

export type PostRow = {
  id: string; slug: string; title: string; excerpt: string | null; content: string; video_url: string | null;
  is_free: boolean; published: boolean; created_at: string; updated_at: string;
};
export const POST_COLS = "id, slug, title, excerpt, content, video_url, is_free, published, created_at, updated_at";

export type TrashKind = "lesson" | "course" | "area";
export type TrashItem = { id: string; kind: TrashKind; label: string; count: number; deletedAt: string; slugs: string[] };
export type TrashData = { posts?: PostRow[]; area?: { extra: ExtraArea; conf?: AreaConf; courses: string[] } };
type Index = { items: TrashItem[]; deleted: string[] };

const storage = () => createAdminClient().storage.from(BUCKET);
const fileOf = (id: string) => `trash/${id}.json`;

async function readIndex(): Promise<Index> {
  const { data, error } = await storage().download(INDEX);
  if (!data) {
    const status = `${error?.message} ${(error as { status?: number } | null)?.status ?? ""} ${(error as { originalError?: { status?: number } } | null)?.originalError?.status ?? ""}`;
    if (/not.?found|404|400/i.test(status)) return { items: [], deleted: [] };
    throw new Error("Không đọc được thùng rác");
  }
  const x = JSON.parse(await data.text()) as Partial<Index>;
  return { items: Array.isArray(x.items) ? x.items : [], deleted: Array.isArray(x.deleted) ? x.deleted : [] };
}

async function put(path: string, body: unknown) {
  const s = storage();
  const text = JSON.stringify(body);
  let up = await s.upload(path, text, { upsert: true, contentType: "application/json" });
  if (up.error) {
    await createAdminClient().storage.createBucket(BUCKET, { public: false });
    up = await s.upload(path, text, { upsert: true, contentType: "application/json" });
  }
  if (up.error) throw new Error("Không lưu được vào thùng rác");
}

/** Cất một món vào thùng rác. Gọi trước khi xoá thật; lỗi thì không xoá. */
export async function putTrash(kind: TrashKind, label: string, data: TrashData): Promise<TrashItem> {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const slugs = (data.posts ?? []).map((p) => p.slug);
  const item: TrashItem = { id, kind, label: label.slice(0, 200), count: data.posts?.length ?? data.area?.courses.length ?? 0, deletedAt: new Date().toISOString(), slugs };
  await put(fileOf(id), data);
  const idx = await readIndex();
  await put(INDEX, { items: [item, ...idx.items], deleted: idx.deleted });
  return item;
}

/** Danh sách trong thùng, mới nhất trước. Món quá 30 ngày được xoá hẳn luôn lúc đọc. */
export async function listTrash(): Promise<TrashItem[]> {
  const idx = await readIndex();
  const cutoff = Date.now() - KEEP_DAYS * 864e5;
  const old = idx.items.filter((x) => Date.parse(x.deletedAt) < cutoff);
  if (old.length) {
    await storage().remove(old.map((x) => fileOf(x.id)));
    const items = idx.items.filter((x) => !old.includes(x));
    await put(INDEX, { items, deleted: [...new Set([...idx.deleted, ...old.flatMap((x) => x.slugs)])] });
    return items;
  }
  return idx.items;
}

/** Lấy món ra khỏi thùng để khôi phục. Trả về dữ liệu; gọi doneRestore khi khôi phục xong. */
export async function readTrash(id: string): Promise<{ item: TrashItem; data: TrashData }> {
  const idx = await readIndex();
  const item = idx.items.find((x) => x.id === id);
  if (!item) throw new Error("Món này không còn trong thùng rác");
  const { data } = await storage().download(fileOf(id));
  if (!data) throw new Error("Không đọc được món trong thùng rác");
  return { item, data: JSON.parse(await data.text()) as TrashData };
}

/** Bỏ món khỏi thùng. restored = true: bài đã về lại, lệnh nhập khoá lại được cập nhật bài đó.
 *  restored = false (xoá hẳn): đường dẫn bài vẫn ghi là đã xoá, lệnh nhập khoá không đưa lại. */
export async function dropTrash(id: string, restored: boolean) {
  const idx = await readIndex();
  const item = idx.items.find((x) => x.id === id);
  if (!item) return;
  const items = idx.items.filter((x) => x.id !== id);
  const slugs = new Set(item.slugs);
  const deleted = restored ? idx.deleted.filter((s) => !slugs.has(s)) : [...new Set([...idx.deleted, ...item.slugs])];
  await put(INDEX, { items, deleted });
  await storage().remove([fileOf(id)]);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Supa = { from: (table: string) => any };

async function readPosts(supabase: Supa, ids: string[]): Promise<PostRow[]> {
  const out: PostRow[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const { data, error } = await supabase.from("posts").select(POST_COLS).in("id", ids.slice(i, i + 50));
    if (error) throw new Error(error.message);
    out.push(...((data ?? []) as PostRow[]));
  }
  return out;
}

async function deleteIds(supabase: Supa, ids: string[]) {
  for (let i = 0; i < ids.length; i += 200) {
    const { error } = await supabase.from("posts").delete().in("id", ids.slice(i, i + 200));
    if (error) throw new Error(error.message);
  }
}

/** Chuyển các bài vào thùng rác rồi mới xoá khỏi bảng posts. Không cất được thì không xoá. Người gọi tự làm mới trang. */
export async function trashPosts(supabase: Supa, ids: string[], kind: "lesson" | "course", label: string) {
  const posts = await readPosts(supabase, ids);
  if (!posts.length) throw new Error("Không tìm thấy bài để xoá");
  await putTrash(kind, label, { posts });
  await deleteIds(supabase, posts.map((p) => p.id));
  return posts.length;
}
