// Trang xác nhận / huỷ theo dõi blog. Link trong email chỉ mở trang này; phải bấm nút mới đổi
// (để máy quét link của hộp thư không tự xác nhận hay tự huỷ thay người đọc).
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { M, MlBoot } from "@/components/Ml";
import { FOLLOW_UI } from "@/lib/blog-follow-ui";
import { setFollow } from "@/lib/blog-follow";
import { BLOG_UI } from "@/lib/blog";

export const metadata: Metadata = { title: "Theo dõi blog", robots: { index: false } };

async function act(formData: FormData) {
  "use server";
  const t = String(formData.get("t") ?? "");
  const on = formData.get("a") === "xac-nhan";
  const ok = await setFollow(t, on);
  redirect(`/blog/theo-doi?xong=${ok ? (on ? "xac-nhan" : "huy") : "loi"}`);
}

export default async function FollowPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const a = sp.a === "huy" ? "huy" : sp.a === "xac-nhan" ? "xac-nhan" : null;
  const done = sp.xong;
  return (
    <div className="wrap narrow" style={{ paddingTop: 32 }}>
      <MlBoot />
      <div className="card">
        {done === "xac-nhan" && <p className="alert ok"><M f={FOLLOW_UI.confirmed} /></p>}
        {done === "huy" && <p className="alert ok"><M f={FOLLOW_UI.unsubbed} /></p>}
        {done === "loi" && <p className="alert"><M f={FOLLOW_UI.badLink} /></p>}
        {!done && a && sp.t && (
          <form action={act}>
            <h1 style={{ fontSize: "1.3rem" }}><M f={a === "huy" ? FOLLOW_UI.unsubQ : FOLLOW_UI.confirmQ} /></h1>
            <input type="hidden" name="t" value={sp.t} />
            <input type="hidden" name="a" value={a} />
            <button className={a === "huy" ? "btn ghost" : "btn"}><M f={a === "huy" ? FOLLOW_UI.unsubBtn : FOLLOW_UI.confirmBtn} /></button>
          </form>
        )}
        {!done && !(a && sp.t) && <p><M f={FOLLOW_UI.badLink} /></p>}
        <p style={{ marginTop: 16 }}><Link href="/blog"><M f={BLOG_UI.back} /></Link></p>
      </div>
    </div>
  );
}
