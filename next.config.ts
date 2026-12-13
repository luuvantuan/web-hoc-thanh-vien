import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { remotePatterns: [{ hostname: "img.vietqr.io" }] },
  // Từ điển Trung – Việt (tuỳ chọn) đọc bằng fs trong /api/tra-han. Bộ mẫu chỉ có file rỗng.
  outputFileTracingIncludes: { "/api/tra-han": ["./data/zh/dict.json"] },
};

export default nextConfig;
