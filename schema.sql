-- =====================================================================
-- Poor POS — schema v1 (Supabase / Postgres)
-- รันทั้งไฟล์ใน Supabase → SQL Editor ครั้งเดียวบนฐานข้อมูลเปล่า
-- 6 ตาราง: stores, store_members, staff, products, sales, daily_summaries
-- เงินทั้งหมดเก็บเป็น integer หน่วย "สตางค์" (฿25 = 2500)
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- TABLES
-- ---------------------------------------------------------------------
create table public.stores (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 60),
  categories  text[] not null default array['เครื่องดื่ม','ขนม','อาหารแห้ง','ของใช้','อื่น ๆ']
              check (cardinality(categories) <= 20),
  promptpay_id text check (promptpay_id is null or promptpay_id ~ '^(\d{10}|\d{13}|\d{15})$'),
  plan        smallint not null default 0 check (plan in (0,1,2)),  -- 0=ทดลอง 1=รายเดือน 2=รายปี
  expires_at  timestamptz not null default (now() + interval '30 days'),
  created_at  timestamptz not null default now()
);

create table public.store_members (
  store_id uuid not null references public.stores(id) on delete cascade,
  user_id  uuid not null references auth.users(id) on delete cascade,
  primary key (store_id, user_id)
);
create index on public.store_members (user_id);

-- staff รวมเจ้าของไว้ด้วย (role=1) เพื่อเก็บ PIN ทุกคนในที่เดียว
create table public.staff (
  id               bigint generated always as identity primary key,
  store_id         uuid not null references public.stores(id) on delete cascade,
  name             text not null check (char_length(name) between 1 and 40),
  role             smallint not null default 0 check (role in (0,1)),  -- 0=พนักงาน 1=เจ้าของ
  pin_hash         text not null,
  pin_fails        smallint not null default 0,
  pin_locked_until timestamptz,
  active           boolean not null default true
);
create index on public.staff (store_id);
create unique index staff_one_owner on public.staff (store_id) where role = 1;

create table public.products (
  id       bigint generated always as identity primary key,
  store_id uuid not null references public.stores(id) on delete cascade,
  name     text not null check (char_length(name) between 1 and 80),
  price    int  not null check (price between 0 and 100000000),         -- สตางค์
  category text check (category is null or char_length(category) <= 30),
  icon     text not null default '📦' check (char_length(icon) <= 8)    -- emoji ไม่ใช้ Storage
);
create index on public.products (store_id);

-- บิล: รายการสินค้าเก็บเป็น JSONB ในแถวเดียวกัน (ไม่มีตาราง sale_items)
-- items = [{"i":1,"n":"น้ำดื่ม","p":700,"q":2}]  i=id สินค้า n=ชื่อ p=ราคา(สตางค์) q=จำนวน
-- เงินทอนไม่เก็บ: คำนวณจาก received - total
create table public.sales (
  id         uuid primary key,   -- สร้างจากเครื่อง (crypto.randomUUID) รองรับออฟไลน์ + กัน sync ซ้ำ
  store_id   uuid not null references public.stores(id) on delete cascade,
  created_at timestamptz not null default now(),
  items      jsonb not null,
  total      int not null check (total >= 0),
  received   int not null,
  pay        smallint not null default 0 check (pay in (0,1)),          -- 0=เงินสด 1=QR
  staff_id   bigint references public.staff(id) on delete set null,
  voided_at  timestamptz,
  voided_by  bigint references public.staff(id) on delete set null,
  check (received >= total),
  check (jsonb_typeof(items) = 'array'
         and jsonb_array_length(items) between 1 and 200
         and octet_length(items::text) <= 16000)
);
create index sales_store_time on public.sales (store_id, created_at);

-- สรุปยอดรายวัน 1 แถว/ร้าน/วัน (เก็บถาวร) — เงินสด = total - qr_total
create table public.daily_summaries (
  store_id uuid not null references public.stores(id) on delete cascade,
  day      date not null,
  bills    int  not null,
  total    int  not null,
  qr_total int  not null default 0,
  primary key (store_id, day)
);

-- ---------------------------------------------------------------------
-- HELPERS สำหรับ RLS
-- ---------------------------------------------------------------------
create or replace function public.is_member(p_store uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.store_members m
    where m.store_id = p_store and m.user_id = (select auth.uid())
  );
$$;

-- เขียนได้เฉพาะร้านที่ยังไม่หมดอายุ (หมดอายุ = โหมดอ่านอย่างเดียว)
create or replace function public.is_writable(p_store uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_member(p_store)
     and exists (select 1 from public.stores s where s.id = p_store and s.expires_at > now());
$$;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.stores          enable row level security;
alter table public.store_members   enable row level security;
alter table public.staff           enable row level security;
alter table public.products        enable row level security;
alter table public.sales           enable row level security;
alter table public.daily_summaries enable row level security;

create policy stores_select on public.stores for select to authenticated
  using (public.is_member(id));
create policy stores_update on public.stores for update to authenticated
  using (public.is_member(id)) with check (public.is_member(id));

create policy members_select on public.store_members for select to authenticated
  using (user_id = (select auth.uid()));

create policy staff_select on public.staff for select to authenticated
  using (public.is_member(store_id));

create policy products_select on public.products for select to authenticated
  using (public.is_member(store_id));
create policy products_write on public.products for all to authenticated
  using (public.is_writable(store_id)) with check (public.is_writable(store_id));

create policy sales_select on public.sales for select to authenticated
  using (public.is_member(store_id));
create policy sales_insert on public.sales for insert to authenticated
  with check (public.is_writable(store_id));
-- ไม่มี update/delete policy ของ sales: ยกเลิกบิลผ่าน void_sale(), ลบเก่าผ่าน rollup_and_purge()

create policy summaries_select on public.daily_summaries for select to authenticated
  using (public.is_member(store_id));

-- ---------------------------------------------------------------------
-- สิทธิ์ระดับตาราง/คอลัมน์ (ซ่อน pin_hash, plan/expires_at แก้เองไม่ได้)
-- ---------------------------------------------------------------------
revoke all on public.stores, public.store_members, public.staff,
              public.products, public.sales, public.daily_summaries
  from anon, authenticated;

grant select (id, name, categories, promptpay_id, plan, expires_at, created_at)
  on public.stores to authenticated;
grant update (name, categories, promptpay_id) on public.stores to authenticated;
grant select on public.store_members to authenticated;
grant select (id, store_id, name, role, active) on public.staff to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select, insert on public.sales to authenticated;
grant select on public.daily_summaries to authenticated;
-- หมายเหตุ: stores และ staff ห้าม select('*') ต้องระบุคอลัมน์ (ตรงกับกฎประหยัด egress อยู่แล้ว)

-- ---------------------------------------------------------------------
-- RPC: สร้างร้าน (ร้านละ 1 บัญชี) + ตั้ง PIN เจ้าของ
-- ---------------------------------------------------------------------
create or replace function public.create_store(p_name text, p_owner_pin text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_uid   uuid := auth.uid();
  v_store uuid;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if p_owner_pin !~ '^\d{4,6}$' then raise exception 'bad_pin_format'; end if;
  if exists (select 1 from store_members where user_id = v_uid) then
    raise exception 'already_has_store';
  end if;

  insert into stores (name) values (trim(p_name)) returning id into v_store;
  insert into store_members (store_id, user_id) values (v_store, v_uid);
  insert into staff (store_id, name, role, pin_hash)
    values (v_store, 'เจ้าของ', 1, crypt(p_owner_pin, gen_salt('bf', 8)));
  return v_store;
end $$;

-- ---------------------------------------------------------------------
-- ตรวจ PIN (ภายใน) — คืน text แทนการ raise เพื่อให้ตัวนับพลาดถูกบันทึกจริง
-- ผิด 5 ครั้ง ล็อก 5 นาที
-- ---------------------------------------------------------------------
create or replace function public._check_pin(p_store uuid, p_staff bigint, p_pin text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare s staff%rowtype;
begin
  select * into s from staff
   where id = p_staff and store_id = p_store and active for update;
  if not found then return 'no_staff'; end if;
  if s.pin_locked_until is not null and s.pin_locked_until > now() then return 'locked'; end if;

  if s.pin_hash = crypt(coalesce(p_pin, ''), s.pin_hash) then
    if s.pin_fails > 0 or s.pin_locked_until is not null then
      update staff set pin_fails = 0, pin_locked_until = null where id = s.id;
    end if;
    return 'ok';
  end if;

  update staff set
    pin_locked_until = case when pin_fails + 1 >= 5 then now() + interval '5 minutes' end,
    pin_fails        = case when pin_fails + 1 >= 5 then 0 else pin_fails + 1 end
  where id = s.id;
  return 'bad_pin';
end $$;

-- สลับผู้ใช้ด้วย PIN → 'ok' | 'bad_pin' | 'locked' | 'no_staff' | 'forbidden'
create or replace function public.login_staff(p_store uuid, p_staff bigint, p_pin text) returns text
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not is_member(p_store) then return 'forbidden'; end if;
  return _check_pin(p_store, p_staff, p_pin);
end $$;

-- ยกเลิกบิล: ต้องใส่ PIN เจ้าของ → 'ok' | 'bad_pin' | 'locked' | 'not_found' | 'forbidden'
create or replace function public.void_sale(p_store uuid, p_sale uuid, p_owner_pin text, p_by bigint default null)
returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_owner bigint; v_res text;
begin
  if not is_writable(p_store) then return 'forbidden'; end if;
  select id into v_owner from staff where store_id = p_store and role = 1;
  v_res := _check_pin(p_store, v_owner, p_owner_pin);
  if v_res <> 'ok' then return v_res; end if;

  update sales set voided_at = now(), voided_by = p_by
   where id = p_sale and store_id = p_store and voided_at is null;
  if not found then return 'not_found'; end if;
  return 'ok';
end $$;

-- เพิ่ม/แก้พนักงาน (p_staff = null คือเพิ่มใหม่; p_pin = null คือไม่เปลี่ยน PIN)
create or replace function public.save_staff(
  p_store uuid, p_owner_pin text, p_staff bigint, p_name text, p_pin text, p_active boolean default true
) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_owner bigint; v_res text;
begin
  if not is_writable(p_store) then return 'forbidden'; end if;
  select id into v_owner from staff where store_id = p_store and role = 1;
  v_res := _check_pin(p_store, v_owner, p_owner_pin);
  if v_res <> 'ok' then return v_res; end if;

  if p_pin is not null and p_pin !~ '^\d{4,6}$' then return 'bad_pin_format'; end if;

  if p_staff is null then
    if p_pin is null then return 'bad_pin_format'; end if;
    if (select count(*) from staff where store_id = p_store) >= 10 then return 'too_many'; end if;
    insert into staff (store_id, name, role, pin_hash)
      values (p_store, trim(p_name), 0, crypt(p_pin, gen_salt('bf', 8)));
  else
    update staff set
      name = trim(p_name),
      active = p_active,
      pin_hash = case when p_pin is null then pin_hash else crypt(p_pin, gen_salt('bf', 8)) end,
      pin_fails = 0, pin_locked_until = null
    where id = p_staff and store_id = p_store and role = 0;
    if not found then return 'not_found'; end if;
  end if;
  return 'ok';
end $$;

create or replace function public.change_owner_pin(p_store uuid, p_old text, p_new text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_owner bigint; v_res text;
begin
  if not is_member(p_store) then return 'forbidden'; end if;
  if p_new is null or p_new !~ '^\d{4,6}$' then return 'bad_pin_format'; end if;
  select id into v_owner from staff where store_id = p_store and role = 1;
  v_res := _check_pin(p_store, v_owner, p_old);
  if v_res <> 'ok' then return v_res; end if;
  update staff set pin_hash = crypt(p_new, gen_salt('bf', 8)) where id = v_owner;
  return 'ok';
end $$;

-- ---------------------------------------------------------------------
-- รายงาน (ส่งกลับเฉพาะตัวเลขสรุป ประหยัด egress) — รวมสรุปเก่า + บิลสดที่ยังไม่ถูกลบ
-- ---------------------------------------------------------------------
create or replace function public.report_range(p_store uuid, p_from date, p_to date)
returns table (day date, bills int, total bigint, qr_total bigint)
language sql stable security invoker set search_path = public as $$
  with r as (select p_from as f, least(p_to, p_from + 366) as t)
  select d.day, sum(d.bills)::int, sum(d.total)::bigint, sum(d.qr_total)::bigint
  from (
    select ds.day, ds.bills, ds.total::bigint as total, ds.qr_total::bigint as qr_total
      from daily_summaries ds, r
     where ds.store_id = p_store and ds.day between r.f and r.t
    union all
    select (s.created_at at time zone 'Asia/Bangkok')::date, 1,
           s.total::bigint, (case when s.pay = 1 then s.total else 0 end)::bigint
      from sales s, r
     where s.store_id = p_store and s.voided_at is null
       and s.created_at >= (r.f::timestamp at time zone 'Asia/Bangkok')
       and s.created_at <  ((r.t + 1)::timestamp at time zone 'Asia/Bangkok')
  ) d
  group by d.day order by d.day;
$$;

create or replace function public.top_items(p_store uuid, p_from date, p_to date, p_limit int default 5)
returns table (name text, qty bigint, revenue bigint)
language sql stable security invoker set search_path = public as $$
  select e->>'n',
         sum((e->>'q')::int)::bigint,
         sum((e->>'p')::int * (e->>'q')::int)::bigint
    from sales s cross join lateral jsonb_array_elements(s.items) e
   where s.store_id = p_store and s.voided_at is null
     and s.created_at >= (p_from::timestamp at time zone 'Asia/Bangkok')
     and s.created_at <  ((p_to + 1)::timestamp at time zone 'Asia/Bangkok')
   group by 1 order by 2 desc
   limit least(p_limit, 20);
$$;

-- ---------------------------------------------------------------------
-- นโยบายเก็บข้อมูล: บิลละเอียด 90 วัน → สรุปลง daily_summaries → ลบบิล
-- upsert แบบ "บวกเพิ่ม" จึงถูกต้องแม้มีบิลออฟไลน์ที่ sync มาช้า
-- ---------------------------------------------------------------------
create or replace function public.rollup_and_purge(p_keep_days int default 90) returns int
language plpgsql security definer set search_path = public as $$
declare
  v_cutoff timestamptz :=
    (date_trunc('day', now() at time zone 'Asia/Bangkok') - make_interval(days => p_keep_days))
    at time zone 'Asia/Bangkok';
  v_rows int;
begin
  with gone as (
    delete from sales where created_at < v_cutoff
    returning store_id, created_at, total, pay, voided_at
  ), agg as (
    select store_id,
           (created_at at time zone 'Asia/Bangkok')::date as day,
           count(*) filter (where voided_at is null)::int as bills,
           coalesce(sum(total) filter (where voided_at is null), 0)::int as total,
           coalesce(sum(total) filter (where voided_at is null and pay = 1), 0)::int as qr_total
      from gone
     group by 1, 2
    having count(*) filter (where voided_at is null) > 0
  )
  insert into daily_summaries (store_id, day, bills, total, qr_total)
  select store_id, day, bills, total, qr_total from agg
  on conflict (store_id, day) do update set
    bills    = daily_summaries.bills    + excluded.bills,
    total    = daily_summaries.total    + excluded.total,
    qr_total = daily_summaries.qr_total + excluded.qr_total;

  get diagnostics v_rows = row_count;
  return v_rows;
end $$;

-- ---------------------------------------------------------------------
-- สิทธิ์ execute ของฟังก์ชัน
-- ---------------------------------------------------------------------
revoke all on function public._check_pin(uuid, bigint, text)     from public, anon, authenticated;
revoke all on function public.rollup_and_purge(int)              from public, anon, authenticated;

revoke all on function public.is_member(uuid)                    from public, anon;
revoke all on function public.is_writable(uuid)                  from public, anon;
revoke all on function public.create_store(text, text)           from public, anon;
revoke all on function public.login_staff(uuid, bigint, text)    from public, anon;
revoke all on function public.void_sale(uuid, uuid, text, bigint) from public, anon;
revoke all on function public.save_staff(uuid, text, bigint, text, text, boolean) from public, anon;
revoke all on function public.change_owner_pin(uuid, text, text) from public, anon;
revoke all on function public.report_range(uuid, date, date)     from public, anon;
revoke all on function public.top_items(uuid, date, date, int)   from public, anon;

grant execute on function public.is_member(uuid)                    to authenticated;
grant execute on function public.is_writable(uuid)                  to authenticated;
grant execute on function public.create_store(text, text)           to authenticated;
grant execute on function public.login_staff(uuid, bigint, text)    to authenticated;
grant execute on function public.void_sale(uuid, uuid, text, bigint) to authenticated;
grant execute on function public.save_staff(uuid, text, bigint, text, text, boolean) to authenticated;
grant execute on function public.change_owner_pin(uuid, text, text) to authenticated;
grant execute on function public.report_range(uuid, date, date)     to authenticated;
grant execute on function public.top_items(uuid, date, date, int)   to authenticated;

-- ---------------------------------------------------------------------
-- งานอัตโนมัติทุกคืน (เปิด pg_cron ที่ Dashboard → Database → Extensions ก่อน แล้วค่อยเอา -- ออก)
-- 20:00 UTC = 03:00 เวลาไทย
-- ---------------------------------------------------------------------
-- select cron.schedule('rollup-sales', '0 20 * * *', $$select public.rollup_and_purge(90)$$);

-- ---------------------------------------------------------------------
-- ต่ออายุให้ร้านหลังได้รับเงิน (รันเองใน SQL Editor; แอปแก้ plan/expires_at ไม่ได้)
-- ---------------------------------------------------------------------
-- update public.stores set plan = 1, expires_at = greatest(expires_at, now()) + interval '30 days'  where id = '<store-uuid>'; -- รายเดือน
-- update public.stores set plan = 2, expires_at = greatest(expires_at, now()) + interval '365 days' where id = '<store-uuid>'; -- รายปี
