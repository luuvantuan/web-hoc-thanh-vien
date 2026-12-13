-- Cài đặt cơ sở dữ liệu cho web học thành viên.
-- Supabase → SQL Editor → dán toàn bộ file này → Run. Chỉ chạy một lần trên dự án Supabase mới.

-- Chạy toàn bộ file này 1 lần trong Supabase > SQL Editor.

-- ========== HỒ SƠ THÀNH VIÊN ==========
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  full_name text,
  is_admin boolean not null default false,
  member_until timestamptz,            -- hết hạn thành viên lúc nào
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

create function public.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select is_admin or coalesce(member_until > now(), false)
       from public.profiles where id = auth.uid()),
    false)
$$;

alter table public.profiles enable row level security;
create policy "xem hồ sơ của mình" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
-- Không có policy UPDATE: người dùng không tự gia hạn được.

-- ========== GÓI THÀNH VIÊN ==========
create table public.plans (
  id text primary key,
  name text not null,
  price integer not null,              -- VND
  days integer not null,
  description text,
  sort integer not null default 0,
  active boolean not null default true
);
alter table public.plans enable row level security;
create policy "ai cũng xem được gói" on public.plans for select using (true);
create policy "admin sửa gói" on public.plans for all
  using (public.is_admin()) with check (public.is_admin());

insert into public.plans (id, name, price, days, description, sort) values
  ('thang', 'Gói tháng', 99000, 30, 'Xem toàn bộ bài học trong 30 ngày', 1),
  ('nam',   'Gói năm',  799000, 365, 'Tiết kiệm ~33% so với gói tháng', 2);

-- ========== ĐƠN HÀNG ==========
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,           -- nội dung chuyển khoản, vd DONA1B2C3
  user_id uuid not null references public.profiles on delete cascade,
  plan_id text not null references public.plans,
  amount integer not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  sepay_id bigint unique,              -- chống xử lý trùng 1 giao dịch
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.orders (user_id);
alter table public.orders enable row level security;
create policy "xem đơn của mình" on public.orders
  for select using (user_id = auth.uid() or public.is_admin());
-- Không có policy INSERT: đơn chỉ được tạo qua create_order() để giá luôn đúng.

create function public.create_order(p_plan text) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare
  v_plan public.plans;
  v_order public.orders;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập'; end if;

  select * into v_plan from public.plans where id = p_plan and active;
  if not found then raise exception 'Gói không tồn tại'; end if;

  -- Dùng lại đơn đang chờ của cùng gói trong 24h (tránh tạo nhiều mã)
  select * into v_order from public.orders
   where user_id = auth.uid() and plan_id = p_plan and status = 'pending'
     and amount = v_plan.price and created_at > now() - interval '24 hours'
   order by created_at desc limit 1;
  if found then return v_order; end if;

  insert into public.orders (code, user_id, plan_id, amount)
  values ('DON' || upper(substr(md5(gen_random_uuid()::text), 1, 6)),
          auth.uid(), p_plan, v_plan.price)
  returning * into v_order;
  return v_order;
end $$;

-- Gọi bởi webhook SePay (service role) hoặc admin duyệt tay.
create function public.confirm_payment(p_code text, p_amount integer, p_sepay_id bigint)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders;
  v_days integer;
begin
  select * into v_order from public.orders where code = upper(p_code) for update;
  if not found then return 'not_found'; end if;
  if v_order.status = 'paid' then return 'already_paid'; end if;
  if p_amount < v_order.amount then return 'insufficient'; end if;

  select days into v_days from public.plans where id = v_order.plan_id;

  update public.orders
     set status = 'paid', paid_at = now(), sepay_id = p_sepay_id
   where id = v_order.id;

  update public.profiles
     set member_until = greatest(coalesce(member_until, now()), now()) + make_interval(days => v_days)
   where id = v_order.user_id;

  return 'ok';
end $$;

revoke execute on function public.confirm_payment(text, integer, bigint) from public, anon, authenticated;
grant execute on function public.confirm_payment(text, integer, bigint) to service_role;

-- ========== BÀI HỌC ==========
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text,
  content text not null default '',    -- Markdown
  video_url text,                      -- YouTube / Vimeo / Bunny embed
  is_free boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.posts enable row level security;
-- Nội dung đầy đủ: chỉ bài miễn phí, hoặc thành viên còn hạn, hoặc admin.
create policy "đọc bài" on public.posts for select using (
  (published and ((is_free and auth.uid() is not null) or public.is_member())) or public.is_admin()
);
create policy "admin quản lý bài" on public.posts for all
  using (public.is_admin()) with check (public.is_admin());

-- Danh sách bài (không có nội dung) cho mọi người xem để biết có gì bên trong.
create view public.post_list as
  select id, slug, title, excerpt, is_free, created_at, (video_url is not null and video_url <> '') as has_video
    from public.posts where published;
grant select on public.post_list to anon, authenticated;

-- ========== SAU KHI ĐĂNG KÝ TÀI KHOẢN CỦA BẠN ==========
-- Chạy dòng này (đổi email) để tự cấp quyền admin:
-- update public.profiles set is_admin = true where email = 'email-cua-ban@gmail.com';

-- ============ BLOG (/blog) ============
-- Bài tiếng Việt ở title/excerpt/content; bản dịch ở ml = {"en":{"title","excerpt","content"},"zh":{…},"es":{…}}.
-- Bài đã đăng ai cũng đọc được (không cần đăng nhập) để Google và người xem từ Facebook/Zalo đọc được.
create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  content text not null default '',
  ml jsonb not null default '{}'::jsonb,
  image text,
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- SEO riêng từng bài (để trống thì dùng tiêu đề và mô tả ngắn); focus_kw = từ khoá chính để chấm điểm SEO.
alter table public.blog_posts add column if not exists seo_title text not null default '',
  add column if not exists seo_desc text not null default '',
  add column if not exists focus_kw text not null default '';
create index if not exists blog_posts_published_at on public.blog_posts (published_at desc) where published;
alter table public.blog_posts enable row level security;
drop policy if exists "đọc blog" on public.blog_posts;
create policy "đọc blog" on public.blog_posts for select using (published or public.is_admin());
drop policy if exists "admin quản lý blog" on public.blog_posts;
create policy "admin quản lý blog" on public.blog_posts for all
  using (public.is_admin()) with check (public.is_admin());
grant select on public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_posts to authenticated;



-- Theo dõi blog (11/12/2026): người đọc để lại email, xác nhận qua thư, nhận email khi có bài mới.
-- Chạy một lần trong Supabase → SQL Editor. Chạy lại không sao (idempotent).
-- Ba bảng chỉ server đọc/ghi bằng service role; người dùng thường không đọc được email của nhau.

create table if not exists public.blog_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,             -- luôn lưu chữ thường
  lang text not null default 'vi',        -- vi | en | zh | hant | es: ngôn ngữ của email gửi đi
  token uuid not null default gen_random_uuid() unique, -- dùng cho link xác nhận và huỷ theo dõi
  confirmed_at timestamptz,               -- null = chưa bấm xác nhận
  unsubscribed_at timestamptz,            -- khác null = đã huỷ
  confirm_sent_at timestamptz,            -- chống gửi thư xác nhận dồn dập
  created_at timestamptz not null default now()
);
alter table public.blog_subscribers enable row level security;
drop policy if exists "admin xem người theo dõi" on public.blog_subscribers;
create policy "admin xem người theo dõi" on public.blog_subscribers for select using (public.is_admin());

-- Mỗi bài một dòng: pending = chờ gửi (bài hẹn giờ chưa tới giờ cũng nằm đây), sending = đang gửi, sent = xong.
create table if not exists public.blog_sends (
  post_id uuid primary key references public.blog_posts(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent')),
  recipients int not null default 0,
  claimed_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.blog_sends enable row level security;
drop policy if exists "admin xem lượt gửi blog" on public.blog_sends;
create policy "admin xem lượt gửi blog" on public.blog_sends for select using (public.is_admin());

-- Ai đã nhận bài nào: lần gửi bị ngắt giữa chừng chạy tiếp mà không gửi trùng.
create table if not exists public.blog_deliveries (
  post_id uuid not null references public.blog_posts(id) on delete cascade,
  subscriber_id uuid not null references public.blog_subscribers(id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (post_id, subscriber_id)
);
alter table public.blog_deliveries enable row level security;


-- ============ NƠI LƯU ẢNH VÀ DỮ LIỆU (Storage) ============
-- lesson-images: ảnh trong bài và ảnh bìa (công khai để ai cũng xem được).
-- site-edits: bố cục, phần sửa trên trang, Thùng rác (riêng tư, chỉ server đọc).
-- the-nho: thẻ nhớ, bài đã học, Vườn của từng người học (riêng tư, chỉ server đọc).
insert into storage.buckets (id, name, public) values
  ('lesson-images', 'lesson-images', true),
  ('site-edits', 'site-edits', false),
  ('the-nho', 'the-nho', false)
on conflict (id) do nothing;

-- ============ XONG ============
-- Đăng ký tài khoản trên web của bạn, rồi chạy dòng dưới (đổi email) để thành admin:
-- update public.profiles set is_admin = true where email = 'email-cua-ban@gmail.com';
