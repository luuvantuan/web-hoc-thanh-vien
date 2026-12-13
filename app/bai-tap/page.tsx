import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { groupByCourse } from "@/lib/course";
import { SITE } from "@/lib/site";
import Hub, { type HubGroup } from "./Hub";

export const metadata: Metadata = { title: "Tổng hợp bài tập" };

const ITEM = /^(TN|DS|ĐIỀN|DIEN|NỐI|NOI|XẾP|XEP|TL):/gim;

/** Đếm số câu trong các khối ```bai-tap của một bài. */
function countItems(content: string) {
  let n = 0;
  for (const m of content.replace(/\r\n/g, "\n").split("<!-- ml:")[0].matchAll(/^```bai-tap\s*\n([\s\S]*?)^```\s*$/gm)) n += m[1].match(ITEM)?.length ?? 0;
  return n;
}

const load = unstable_cache(loadGroups, ["bai-tap-hub"], { revalidate: 3600 });

async function loadGroups(): Promise<HubGroup[]> {
  // Chỉ lấy số câu, không trả nội dung bài ra ngoài.
  const db = createAdminClient();
  const rows: { slug: string; title: string; content: string | null }[] = [];
  for (let from = 0; ; from += 500) {
    const { data } = await db.from("posts").select("slug, title, content").eq("published", true).like("content", "%```bai-tap%").range(from, from + 499);
    if (!data?.length) break;
    rows.push(...data);
    if (data.length < 500) break;
  }
  const counted = rows.map((r) => ({ slug: r.slug, title: r.title, n: countItems(r.content ?? "") })).filter((r) => r.n > 0);
  return groupByCourse(counted)
    .map((c) => {
      const g = c.lessons[0]?.slug.match(/^pt-lop-(\d+)-/)?.[1];
      const meta = SITE.courses[c.slug];
      const tab = g ? `lop-${g}` : c.name.startsWith("Luyện thi") ? "luyen-thi" : meta?.area === "ngoai-ngu" ? "ngoai-ngu" : "khac";
      return {
        tab,
        name: c.name,
        courseNo: c.courseNo ?? 9999,
        lessons: c.lessons.sort((a, b) => (a.lessonNo ?? 0) - (b.lessonNo ?? 0)).map((l) => ({ slug: l.slug, title: l.shortTitle, n: l.n })),
      };
    })
    .sort((a, b) => a.courseNo - b.courseNo);
}

export default async function BaiTapPage() {
  const groups = await load();
  return (
    <div className="wrap">
      <h1>✍️ Tổng hợp bài tập</h1>
      <p className="muted">Tất cả bài tập trắc nghiệm, điền từ, đúng/sai… của mọi bài học ở một chỗ. Làm xong câu nào có lời giải ngay câu đó; điểm lần làm gần nhất được ghi lại trên máy bạn.</p>
      <Hub groups={groups} />
    </div>
  );
}
