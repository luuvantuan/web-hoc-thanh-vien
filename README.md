# Web học thành viên (bộ mã mẫu)

Bộ mã để dựng một trang học trực tuyến có tài khoản thành viên, giống trang [Học cùng Tuấn](https://hoc.luuvantuan.com). Bạn tự soạn mảng, khoá học và bài học ngay trên trang, không cần biết lập trình.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/luuvantuan/web-hoc-thanh-vien&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY,SUPABASE_SERVICE_ROLE_KEY,NEXT_PUBLIC_SITE_URL&envDescription=Supabase%20keys%20and%20your%20site%20address&envLink=https://github.com/luuvantuan/web-hoc-thanh-vien%23buoc-2-tao-co-so-du-lieu-supabase)

## Có gì trong bộ mã

- Đăng ký, đăng nhập bằng email; trang tài khoản; gói thành viên và thu tiền qua chuyển khoản (SePay, tuỳ chọn).
- Mảng, khoá học, bài học; bài miễn phí hoặc chỉ thành viên; nhãn FREE / PREMIUM.
- Sửa ngay trên trang (chỉ admin): mỗi khối có nút ✎ và ＋ để thêm ảnh, video YouTube, bài tập, thẻ nhớ, đổi chỗ, xoá.
- Thêm, xoá, kéo thả mảng, khoá, bài; bài nháp; chia chương; ảnh bìa; Thùng rác 30 ngày.
- Blog có công cụ SEO, hẹn giờ đăng, gửi email báo bài mới cho người theo dõi.
- Giao diện kiểu app trên điện thoại (thanh menu dưới màn hình), cài lên màn hình chính như một ứng dụng.
- 5 bộ màu đổi trong Quản trị → Giao diện.
- Người học: đánh dấu bài đã học, thẻ nhớ, bài tập, Vườn và chuỗi ngày học.
- Nút dịch tự động sang tiếng Anh, Trung, Tây Ban Nha (cần khoá Anthropic, tuỳ chọn).

## Cài đặt (khoảng 30 phút)

Bạn cần ba tài khoản miễn phí: [GitHub](https://github.com), [Supabase](https://supabase.com) và [Vercel](https://vercel.com).

### Bước 1. Sửa thông tin của bạn

Mở hai file này trên GitHub (bấm biểu tượng cây bút để sửa):

- `lib/owner.ts`: tên của bạn, chữ ký cuối bài.
- `lib/site.ts`: tên web, khẩu hiệu, các mảng, mạng xã hội, số tài khoản ngân hàng nhận tiền.

Thay ảnh biểu tượng trong `public/icons/` bằng logo của bạn (cùng tên file, cùng kích thước) nếu muốn.

### Bước 2. Tạo cơ sở dữ liệu Supabase

1. Vào Supabase, bấm **New project**, đặt tên và mật khẩu, chọn vùng **Singapore**.
2. Mở **SQL Editor**, dán toàn bộ nội dung file `supabase/cai-dat.sql`, bấm **Run**.
3. Vào **Project Settings → API**, chép ba giá trị: Project URL, `anon` key và `service_role` key.
4. Vào **Authentication → URL Configuration**, điền địa chỉ web của bạn vào **Site URL**.

### Bước 3. Đưa web lên Vercel

Bấm nút **Deploy with Vercel** ở đầu trang, rồi điền:

| Tên biến | Lấy ở đâu |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL ở bước 2 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` key ở bước 2 |
| `SUPABASE_SERVICE_ROLE_KEY` | `service_role` key ở bước 2 (bí mật, không đưa ai) |
| `NEXT_PUBLIC_SITE_URL` | Địa chỉ web, vd. `https://hoc.tenban.com` |

Các biến tuỳ chọn (gửi email, thu tiền, dịch tự động) xem trong `.env.example`. Thiếu biến nào thì tính năng đó tự tắt, web vẫn chạy.

Muốn dùng tên miền riêng: Vercel → dự án → **Settings → Domains**.

### Bước 4. Tự cấp quyền admin

1. Mở web của bạn, đăng ký tài khoản bằng email của bạn.
2. Vào Supabase → SQL Editor, chạy dòng sau (đổi email):

```sql
update public.profiles set is_admin = true where email = 'email-cua-ban@gmail.com';
```

3. Tải lại trang. Bạn sẽ thấy nút ✎ ở các khối và mục **Quản trị**.

### Bước 5. Soạn khoá học đầu tiên

Ở trang chủ, bấm ô **＋** cuối danh sách mảng hoặc khoá để thêm mới. Vào khoá, bấm **＋** để thêm bài, rồi bấm ✎ trên từng khối để viết. Khoá mới là nháp, bấm **Đăng** khi xong.

## Chạy thử trên máy (cho người biết lập trình)

```bash
npm ci
cp .env.example .env.local   # điền các giá trị ở bước 2
npm run dev                   # mở http://localhost:3000
```

## Giấy phép

MIT, xem file `LICENSE`. Bạn được dùng, sửa và bán web dựng từ bộ mã này. Nội dung bài học của bạn là của bạn.

---

**English:** A membership learning site (Next.js + Supabase) with in-page editing, courses, blog, payments by bank transfer and a mobile app layout. Setup: edit `lib/owner.ts` and `lib/site.ts`, run `supabase/cai-dat.sql` in a new Supabase project, deploy to Vercel with the four variables above, then make your account admin with the SQL line in step 4.
