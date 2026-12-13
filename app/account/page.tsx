import Link from "next/link";
import { SITE } from "@/lib/site";
import Pricing, { type Plan } from "@/components/Pricing";
import { requireUser } from "@/lib/auth";
import { fmtDate, vnd, AREAS } from "@/lib/site";
import { signOut } from "@/app/auth/actions";
import SetPasswordCard from "@/components/SetPasswordCard";
import Quote from "@/components/Quote";
import { freeModeNow } from "@/lib/free-mode";

const STATUS: Record<string, string> = { paid: "Đã thanh toán", pending: "Chờ thanh toán", cancelled: "Đã huỷ" };

export default async function Account({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const freeNow = await freeModeNow();
  const { paid, error, notice } = await searchParams;
  const { supabase, user, profile, isMember } = await requireUser("/account");
  const [{ data: orders }, { data: plans }] = await Promise.all([
    supabase.from("orders").select("code, amount, status, created_at, plans(name)").eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase.from("plans").select("*").eq("active", true).order("sort"),
  ]);

  // Tài khoản chỉ đăng nhập bằng Google (chưa có mật khẩu) -> gợi ý tạo mật khẩu dự phòng.
  const providers = (user.app_metadata?.providers as string[] | undefined) ?? [String(user.app_metadata?.provider ?? "")];
  const needsPassword = !providers.includes("email") && !user.user_metadata?.has_password;

  // Đang miễn phí: hiện trang chào mừng, dẫn người học tới chỗ chọn khoá học (không nói chuyện gói, thành viên).
  if (freeNow && !paid) {
    const name = profile?.full_name?.trim();
    const AREA_ICON: Record<string, string> = { "pho-thong": "📚", "ngoai-ngu": "🌏", marketing: "📣", "duong-sinh": "🌿", "gym-yoga": "💪", "tu-duy-ky-nang-song": "🧠", "thien-vipassana": "🧘" };
    return (
      <div className="wrap narrow welcome">
        <h1>Chào mừng{name ? ` ${name}` : " bạn"} đến với {SITE.name}! 🎉</h1>
        <Quote />
        {notice && <div className="alert ok">{notice}</div>}
        {error && <div className="alert">{error}</div>}
        <div className="alert ok">
          Tài khoản của bạn đã sẵn sàng. Hiện <b>toàn bộ khoá học đều miễn phí</b>, bạn có thể học ngay mọi bài, làm bài tập, ôn thẻ nhớ và thi thử.
        </div>
        {needsPassword && <SetPasswordCard email={user.email ?? ""} />}

        <h2>Bạn muốn học gì hôm nay?</h2>
        <div className="welcome-areas">
          {AREAS.map((a) => (
            <Link key={a.key} href={`/mang/${a.key}`} className="card welcome-area">
              <span className="welcome-icon">{AREA_ICON[a.key] ?? "📘"}</span>
              <b>{a.name}</b>
              <span className="muted small">{a.desc}</span>
            </Link>
          ))}
        </div>

        <h2>Đi thẳng tới lớp học</h2>
        <div className="welcome-grades">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
            <Link key={g} href={`/mang/pho-thong/lop-${g}`} className="welcome-grade">Lớp {g}</Link>
          ))}
        </div>

        <h2>Công cụ học tập</h2>
        <div className="welcome-tools">
          <Link href="/luyen-thi" className="card welcome-tool"><b>🎯 Luyện thi</b><span className="muted small">Đề tốt nghiệp, đánh giá năng lực, vào 10 có lời giải</span></Link>
          <Link href="/on-tap" className="card welcome-tool"><b>🃏 Ôn tập hôm nay</b><span className="muted small">Thẻ nhớ quay lại đúng lúc bạn sắp quên</span></Link>
          <Link href="/posts" className="card welcome-tool"><b>📖 Tất cả khoá học</b><span className="muted small">Xem danh sách đầy đủ các khoá</span></Link>
        </div>
        <p className="muted small">Mẹo: cuối mỗi bài học có phần <b>Bài tập thực hành</b>, <b>Thẻ nhớ</b> và nút <b>Ôn tập cả khoá</b>.</p>

        <div className="card welcome-me">
          <span>Đăng nhập với <b>{user.email}</b></span>
          <form action={signOut}><button className="btn ghost small">Đăng xuất</button></form>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap narrow">
      <h1>Xin chào{profile?.full_name ? `, ${profile.full_name}` : ""} 👋</h1>
      <Quote />
      {paid && <div className="alert ok">🎉 Thanh toán thành công! Tài khoản của bạn đã được mở khoá.</div>}
      {notice && <div className="alert ok">{notice}</div>}
      {error && <div className="alert">{error}</div>}

      <div className="card">
        {isMember ? (
          <>
            <span className="badge paid">Thành viên</span>
            <p>
              {profile.is_admin ? "Bạn là quản trị viên." : <>Hạn dùng đến <b>{fmtDate(profile.member_until!)}</b>.</>}
            </p>
            <Link href="/posts" className="btn">Vào học</Link>
          </>
        ) : (
          <>
            <span className="badge">Chưa là thành viên</span>
            <p>
              {profile?.member_until
                ? `Gói của bạn đã hết hạn ngày ${fmtDate(profile.member_until)}.`
                : "Chọn một gói bên dưới để mở khoá toàn bộ bài học."}
            </p>
          </>
        )}
      </div>

      {needsPassword && <SetPasswordCard email={user.email ?? ""} />}

      <h2>{isMember ? "Gia hạn (cộng dồn thời gian)" : "Chọn gói"}</h2>
      {!freeNow && <Pricing plans={((plans ?? []) as (Plan & { gems?: number })[]).filter((p) => !p.gems)} />}

      {!!orders?.length && (
        <>
          <h2>Lịch sử đơn hàng</h2>
          <table>
            <thead>
              <tr><th>Mã</th><th>Gói</th><th>Số tiền</th><th>Ngày</th><th>Trạng thái</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.code}>
                  <td>{o.code}</td>
                  <td>{(o.plans as unknown as { name: string } | null)?.name}</td>
                  <td>{vnd(o.amount)}</td>
                  <td>{fmtDate(o.created_at)}</td>
                  <td>
                    {o.status === "pending" ? (
                      <Link href={`/checkout/${o.code}`} className="badge pending">Chờ thanh toán →</Link>
                    ) : (
                      <span className={`badge ${o.status}`}>{STATUS[o.status]}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
