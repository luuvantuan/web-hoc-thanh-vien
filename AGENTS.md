<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Bộ mã web học thành viên (bộ mẫu)

- Đọc README.md trước. Mọi thông tin riêng của chủ web nằm ở `lib/owner.ts` (tên, chữ ký) và `lib/site.ts` (tên web, mảng, khoá, mạng xã hội, ngân hàng).
- Không đưa mật khẩu, key, token vào code, file hay commit. Key nằm trong biến môi trường Vercel và `.env.local`.
- Không đổi cấu trúc bảng hay dữ liệu thật trên Supabase khi chủ web chưa đồng ý. Cấu trúc bảng đầy đủ ở `supabase/cai-dat.sql`.
- Kiểm trước khi đưa lên: `npm ci` rồi `npm run build`.
- Ảnh chỉ dùng ảnh của chủ web hoặc ảnh có giấy phép tự do (Unsplash, Pexels, Wikimedia).
- Không bao giờ dùng chữ trắng trên nền trắng hoặc nền sáng; kiểm cả giao diện sáng và tối.
- Khi chủ web đồng ý một quy tắc lâu dài, ghi vào file này.
