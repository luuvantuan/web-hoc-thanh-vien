import Anthropic from "@anthropic-ai/sdk";

/** Lỗi gọi AI → câu báo dễ hiểu cho admin (key sai, hết tiền trong tài khoản Anthropic, đang bận). */
export function aiErrorMessage(e: unknown, fallback: string): string {
  if (e instanceof Anthropic.AuthenticationError) return "Key Anthropic không hợp lệ, kiểm tra lại ANTHROPIC_API_KEY trên Vercel.";
  if (e instanceof Anthropic.APIError && /credit balance/i.test(e.message))
    return "Tài khoản Anthropic hết tiền: nạp thêm ở mục Plans & Billing trong Anthropic Console rồi bấm lại.";
  if (e instanceof Anthropic.RateLimitError) return "AI đang bận hoặc hết hạn mức, thử lại sau ít phút.";
  return fallback;
}
