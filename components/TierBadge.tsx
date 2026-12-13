// Nhãn FREE / PREMIUM theo nút "Miễn phí / Chỉ thành viên" ở /admin/bo-cuc.
// Khoá: FREE khi mọi bài miễn phí, còn một bài chỉ thành viên là PREMIUM.
export default function TierBadge({ free, className = "" }: { free: boolean; className?: string }) {
  return <span className={`badge tier ${free ? "free" : "premium"} ${className}`.trim()}>{free ? "FREE" : "PREMIUM"}</span>;
}
