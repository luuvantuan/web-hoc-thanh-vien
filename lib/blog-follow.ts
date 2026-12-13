import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { esc, mailReady, sendMail } from "@/lib/mailer";
import { FOLLOW_UI, FOLLOW_LANGS } from "@/lib/blog-follow-ui";
import { blogTx, type BlogMl } from "@/lib/blog";
import { pick, type MlLang } from "@/lib/ml";
import { SITE } from "@/lib/site";

// Theo dõi blog: đăng ký (xác nhận 2 bước), huỷ, và gửi email khi bài lên.
// Bảng ở supabase/blog-follow.sql. Chưa chạy file đó thì mọi hàm trả về "chưa sẵn sàng", không làm hỏng trang.

type Db = ReturnType<typeof createAdminClient>;
const missing = (e: { code?: string } | null) => !!e && (e.code === "42P01" || e.code === "PGRST205");
const asLang = (l: unknown): MlLang => (FOLLOW_LANGS.includes(l as MlLang) ? (l as MlLang) : "vi");
const page = (a: "xac-nhan" | "huy", token: string) => `${SITE.url}/blog/theo-doi?a=${a}&t=${token}`;

export type FollowResult = "check" | "bad" | "fail" | "off";

export async function subscribe(rawEmail: string, rawLang: unknown): Promise<FollowResult> {
  if (!mailReady()) return "off";
  const email = rawEmail.trim().toLowerCase();
  const lang = asLang(rawLang);
  const db = createAdminClient();
  const { data: ex, error } = await db
    .from("blog_subscribers")
    .select("id, token, confirmed_at, unsubscribed_at, confirm_sent_at")
    .eq("email", email)
    .maybeSingle();
  if (error) return missing(error) ? "off" : "fail";
  // Đã theo dõi, hoặc vừa gửi thư xác nhận trong 10 phút: trả lời như nhau, không gửi thêm (không lộ ai đã đăng ký).
  if (ex?.confirmed_at && !ex.unsubscribed_at) return "check";
  if (ex?.confirm_sent_at && Date.now() - Date.parse(ex.confirm_sent_at) < 10 * 60_000) return "check";
  // Giới hạn chung chống bị dùng để gửi thư hàng loạt: tối đa 60 thư xác nhận mỗi giờ.
  const { count } = await db
    .from("blog_subscribers")
    .select("id", { count: "exact", head: true })
    .gt("confirm_sent_at", new Date(Date.now() - 3_600_000).toISOString());
  if ((count ?? 0) >= 60) return "fail";

  const now = new Date().toISOString();
  const row = ex
    ? await db.from("blog_subscribers").update({ lang, confirm_sent_at: now }).eq("id", ex.id).select("id, token").single()
    : await db.from("blog_subscribers").insert({ email, lang, confirm_sent_at: now }).select("id, token").single();
  if (row.error || !row.data) return "fail";

  const link = page("xac-nhan", row.data.token);
  const t = (k: keyof typeof FOLLOW_UI) => pick(FOLLOW_UI[k], lang);
  try {
    await sendMail({
      to: email,
      subject: `${t("confirmSubject")} · ${SITE.name}`,
      text: `${t("confirmBody")}\n\n${link}`,
      html: shell(lang, `<p>${esc(t("confirmBody"))}</p>${button(link, t("confirmBtn"))}`, ""),
    });
  } catch (e) {
    console.error("blog-follow confirm mail", e);
    await db.from("blog_subscribers").update({ confirm_sent_at: null }).eq("id", row.data.id);
    return "fail";
  }
  return "check";
}

/** Bấm nút trên trang /blog/theo-doi. Trả về false khi token không đúng. */
export async function setFollow(token: string, on: boolean): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return false;
  const now = new Date().toISOString();
  const patch = on ? { confirmed_at: now, unsubscribed_at: null } : { unsubscribed_at: now };
  const { data, error } = await createAdminClient().from("blog_subscribers").update(patch).eq("token", token).select("id");
  return !error && !!data?.length;
}

// ───────────────────────── Phía quản trị ─────────────────────────

export type FollowStats = { ready: boolean; tables: boolean; followers: number };

export async function followStats(): Promise<FollowStats> {
  // Không dùng head:true: yêu cầu HEAD không trả mã lỗi nên không phân biệt được "chưa có bảng".
  const { count, error } = await createAdminClient()
    .from("blog_subscribers")
    .select("id", { count: "exact" })
    .not("confirmed_at", "is", null)
    .is("unsubscribed_at", null)
    .limit(1);
  return { ready: mailReady(), tables: !error, followers: count ?? 0 };
}

export type SendState = { status: "pending" | "sending" | "sent"; recipients: number; sent_at: string | null } | null;

export async function sendState(postId: string): Promise<SendState> {
  const { data } = await createAdminClient().from("blog_sends").select("status, recipients, sent_at").eq("post_id", postId).maybeSingle();
  return (data as SendState) ?? null;
}

/** Đánh dấu bài cần gửi email (một lần cho mỗi bài; bài đã gửi thì sửa lại không gửi nữa). */
export async function queueSend(postId: string) {
  await createAdminClient().from("blog_sends").upsert({ post_id: postId }, { onConflict: "post_id", ignoreDuplicates: true });
}

async function pagedIds(db: Db, build: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: unknown }>) {
  const out: Record<string, string>[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await build(from, from + 999);
    if (error || !data) throw error ?? new Error("query");
    out.push(...(data as Record<string, string>[]));
    if (data.length < 1000) return out;
  }
}

type Post = { id: string; slug: string; title: string; excerpt: string; ml: BlogMl; image: string | null; published: boolean; published_at: string | null };

/**
 * Gửi email cho các bài đã tới giờ đăng mà chưa gửi. Gọi qua after() khi admin đăng bài,
 * khi trang blog được dựng lại, hoặc từ /api/blog-notify. Chạy tối đa ~50 giây mỗi lần;
 * còn người chưa nhận thì lần gọi sau gửi tiếp (bảng blog_deliveries chống gửi trùng).
 */
export async function processDueSends(): Promise<number> {
  if (!mailReady() || process.env.NEXT_PHASE === "phase-production-build") return 0;
  const db = createAdminClient();
  const deadline = Date.now() + 50_000;
  const { data: rows, error } = await db.from("blog_sends").select("post_id, status, claimed_at").in("status", ["pending", "sending"]);
  if (error || !rows?.length) return 0;
  let total = 0;
  for (const row of rows) {
    // Đang có lần khác gửi (trong 15 phút gần đây) thì bỏ qua.
    if (row.status === "sending" && row.claimed_at && Date.now() - Date.parse(row.claimed_at) < 15 * 60_000) continue;
    const { data: post } = await db
      .from("blog_posts")
      .select("id, slug, title, excerpt, ml, image, published, published_at")
      .eq("id", row.post_id)
      .maybeSingle<Post>();
    if (!post?.published || !post.published_at || Date.parse(post.published_at) > Date.now()) continue; // chưa tới giờ

    let claim = db.from("blog_sends").update({ status: "sending", claimed_at: new Date().toISOString() }).eq("post_id", row.post_id).eq("status", row.status);
    claim = row.claimed_at ? claim.eq("claimed_at", row.claimed_at) : claim.is("claimed_at", null);
    const { data: got } = await claim.select("post_id");
    if (!got?.length) continue; // lần gọi khác đã nhận

    const subs = await pagedIds(db, (a, b) =>
      db.from("blog_subscribers").select("id, email, lang, token").not("confirmed_at", "is", null).is("unsubscribed_at", null).order("id").range(a, b),
    );
    const done = new Set(
      (await pagedIds(db, (a, b) => db.from("blog_deliveries").select("subscriber_id").eq("post_id", post.id).order("subscriber_id").range(a, b))).map(
        (r) => r.subscriber_id,
      ),
    );
    let failsInRow = 0;
    let stopped = false;
    for (const s of subs) {
      if (done.has(s.id)) continue;
      if (Date.now() > deadline || failsInRow >= 3) {
        stopped = true;
        break;
      }
      const ins = await db.from("blog_deliveries").insert({ post_id: post.id, subscriber_id: s.id });
      if (ins.error) continue; // đã có (lần khác vừa gửi)
      try {
        await sendMail(postMail(post, s));
        done.add(s.id);
        total++;
        failsInRow = 0;
      } catch (e) {
        console.error("blog-follow send", s.id, e);
        await db.from("blog_deliveries").delete().eq("post_id", post.id).eq("subscriber_id", s.id);
        failsInRow++;
      }
    }
    if (stopped) {
      // Hết giờ hoặc SMTP lỗi liên tục: trả về hàng chờ, lần sau gửi tiếp người còn lại.
      await db.from("blog_sends").update({ status: "pending" }).eq("post_id", post.id);
      break;
    }
    await db.from("blog_sends").update({ status: "sent", sent_at: new Date().toISOString(), recipients: done.size }).eq("post_id", post.id);
  }
  return total;
}

function postMail(p: Post, s: Record<string, string>) {
  const lang = asLang(s.lang);
  const title = pick(blogTx(p, "title", p.title), lang);
  const excerpt = pick(blogTx(p, "excerpt", p.excerpt), lang);
  const url = `${SITE.url}/blog/${p.slug}`;
  const unsub = page("huy", s.token);
  const t = (k: keyof typeof FOLLOW_UI) => pick(FOLLOW_UI[k], lang);
  const img = p.image && /^https:\/\//.test(p.image) ? `<img src="${esc(p.image)}" alt="" style="width:100%;border-radius:8px;margin:8px 0">` : "";
  return {
    to: s.email,
    subject: `${t("newPost")}: ${title}`,
    text: `${title}\n\n${excerpt}\n\n${t("read")}: ${url}\n\n${t("footer")} ${t("unsubBtn")}: ${unsub}`,
    html: shell(
      lang,
      `<h1 style="font-size:22px;margin:0 0 8px">${esc(title)}</h1>${img}${excerpt ? `<p>${esc(excerpt)}</p>` : ""}${button(url, t("read"))}`,
      `${esc(t("footer"))} <a href="${esc(unsub)}" style="color:#6b665c">${esc(t("unsubBtn"))}</a>`,
    ),
    headers: { "List-Unsubscribe": `<${SITE.url}/api/theo-doi/huy?t=${s.token}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  };
}

const button = (href: string, label: string) =>
  `<p style="margin:20px 0"><a href="${esc(href)}" style="background:#e2531b;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">${esc(label)}</a></p>`;

const shell = (lang: MlLang, body: string, foot: string) =>
  `<!doctype html><html lang="${lang === "hant" ? "zh-Hant" : lang}"><body style="margin:0;background:#fbfaf7;font-family:Arial,sans-serif;color:#1d1b16">` +
  `<div style="max-width:560px;margin:0 auto;padding:24px"><p style="font-weight:700;color:#e2531b;margin:0 0 16px">${esc(SITE.name)}</p>` +
  `${body}<p style="font-size:12px;color:#6b665c;margin-top:28px">${foot}</p></div></body></html>`;
