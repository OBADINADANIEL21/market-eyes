alter table public.profiles
  add column if not exists show_intro_on_start boolean not null default true;

alter table public.seller_profiles
  add column if not exists sponsored boolean not null default false,
  add column if not exists status text not null default 'approved';

alter table public.seller_profiles alter column status set default 'pending';
alter table public.seller_profiles drop constraint if exists seller_profiles_status_check;
alter table public.seller_profiles add constraint seller_profiles_status_check
  check (status in ('pending', 'approved', 'rejected'));

create table if not exists public.site_settings (
  id boolean primary key default true check (id),
  intro_enabled boolean not null default true,
  intro_video_url text,
  intro_image_urls text[] not null default '{}',
  ads_enabled boolean not null default true,
  brief_enabled boolean not null default true,
  radio_enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

insert into public.site_settings (id) values (true) on conflict (id) do nothing;

create table if not exists public.market_ads (
  id uuid primary key default gen_random_uuid(),
  placement text not null check (placement in ('popup', 'home', 'price', 'seller')),
  title text not null check (length(trim(title)) > 0),
  body text not null default '',
  image_url text,
  destination_url text,
  seller_id uuid references public.profiles(id) on delete set null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.market_ads enable row level security;

drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
  on public.site_settings for select to anon, authenticated using (true);

drop policy if exists "Admins manage site settings" on public.site_settings;
create policy "Admins manage site settings"
  on public.site_settings for all to authenticated
  using (public.is_market_moderator())
  with check (public.is_market_moderator());

drop policy if exists "Public can read active ads" on public.market_ads;
create policy "Public can read active ads"
  on public.market_ads for select to anon, authenticated using (active);

drop policy if exists "Admins manage ads" on public.market_ads;
create policy "Admins manage ads"
  on public.market_ads for all to authenticated
  using (public.is_market_moderator())
  with check (public.is_market_moderator());

drop policy if exists "Seller profiles are public" on public.seller_profiles;
drop policy if exists "Approved seller profiles are public" on public.seller_profiles;
create policy "Approved seller profiles are public"
  on public.seller_profiles for select to anon, authenticated
  using (status = 'approved' or id = auth.uid() or public.is_market_moderator());

drop policy if exists "Sellers can submit own prices" on public.seller_posts;
create policy "Sellers can submit own prices"
  on public.seller_posts for insert to authenticated
  with check (
    seller_id = auth.uid()
    and status = 'pending'
    and exists (select 1 from public.profiles where id = auth.uid() and role = 'seller')
    and exists (select 1 from public.seller_profiles where id = auth.uid() and status = 'approved')
  );

create index if not exists market_ads_active_placement_idx
  on public.market_ads (placement, created_at) where active = true;
create index if not exists seller_profiles_status_idx on public.seller_profiles (status);

create or replace function public.is_market_moderator()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.admin_review_seller(p_seller_id uuid, p_decision text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_market_moderator() then raise exception 'Admin access required'; end if;
  if p_decision not in ('approve', 'reject') then raise exception 'Invalid review decision'; end if;
  update public.seller_profiles
  set status = case when p_decision = 'approve' then 'approved' else 'rejected' end
  where id = p_seller_id and status = 'pending';
  if not found then raise exception 'Seller application is no longer pending'; end if;
end;
$$;

create or replace function public.create_market_eye_profile()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text;
  v_name text;
  v_phone text;
  v_market text;
  v_store_name text;
  v_whatsapp_number text;
  v_group_link text;
begin
  v_role := case
    when lower(coalesce(new.email, '')) = 'obadinadaniel21@gmail.com' then 'admin'
    when new.raw_user_meta_data ->> 'role' = 'seller' then 'seller'
    else 'buyer'
  end;
  v_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1));
  v_phone := coalesce(new.raw_user_meta_data ->> 'phone', '');
  v_market := coalesce(new.raw_user_meta_data ->> 'market', '');
  v_store_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'store_name'), ''), v_name);
  v_whatsapp_number := coalesce(new.raw_user_meta_data ->> 'whatsapp_number', '');
  v_group_link := coalesce(new.raw_user_meta_data ->> 'group_link', '');
  insert into public.profiles (id, name, phone, role, market, store_name, whatsapp_number, group_link)
  values (new.id, v_name, v_phone, v_role, v_market, v_store_name, v_whatsapp_number, v_group_link)
  on conflict (id) do nothing;
  if v_role = 'seller' then
    insert into public.seller_profiles (id, shop_name, market)
    values (new.id, v_store_name, v_market)
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

update public.profiles p
set role = 'admin'
from auth.users u
where p.id = u.id and lower(u.email) = 'obadinadaniel21@gmail.com';

create or replace function public.auto_review_seller_post()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.pending_reviews (submission_type, submission_id)
  values ('seller_post', new.id::text)
  on conflict (submission_type, submission_id) do nothing;
  return new;
end;
$$;

create or replace view public.public_profiles with (security_barrier = true) as
  select id, name, role, market, last_seen, avatar_url
  from public.profiles;

create or replace view public.seller_public_profiles with (security_barrier = true) as
  select
    p.id,
    coalesce(nullif(trim(p.store_name), ''), sp.shop_name, p.name) as store_name,
    coalesce(nullif(trim(sp.market), ''), p.market) as market,
    sp.verified,
    p.show_whatsapp,
    case when p.show_whatsapp then nullif(trim(p.whatsapp_number), '') else null end as whatsapp_number,
    nullif(trim(p.group_link), '') as group_link,
    p.avatar_url,
    sp.sponsored,
    sp.trust_score,
    sp.total_posts
  from public.profiles p
  join public.seller_profiles sp on sp.id = p.id
  where p.role = 'seller' and sp.status = 'approved';

grant select on public.profiles to authenticated;
grant select (show_intro_on_start) on public.profiles to authenticated;
grant update (show_intro_on_start) on public.profiles to authenticated;
grant select on public.public_profiles to authenticated;
grant select on public.seller_public_profiles to anon, authenticated;
grant select on public.site_settings to anon, authenticated;
grant select on public.market_ads to anon, authenticated;
grant select, update on public.site_settings to authenticated;
grant select on public.market_ads to authenticated;

create or replace function public.admin_dashboard_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
begin
  if not public.is_market_moderator() then raise exception 'Admin access required'; end if;
  return jsonb_build_object(
    'users', (select count(*) from auth.users),
    'prices', (select count(*) from public.prices),
    'sellers', (select count(*) from public.seller_profiles),
    'pending_prices',
      (select count(*) from public.seller_posts where status = 'pending')
      + (select count(*) from public.reports where status = 'pending')
      + (select count(*) from public.seller_profiles where status = 'pending')
  );
end;
$$;

create or replace function public.admin_set_seller_sponsored(p_seller_id uuid, p_sponsored boolean)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_market_moderator() then raise exception 'Admin access required'; end if;
  update public.seller_profiles set sponsored = p_sponsored where id = p_seller_id and status = 'approved';
  if not found then raise exception 'Approved seller not found'; end if;
end;
$$;

create or replace function public.admin_delete_price(p_price_id bigint)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_market_moderator() then raise exception 'Admin access required'; end if;
  delete from public.prices where id = p_price_id;
  if not found then raise exception 'Price listing not found'; end if;
end;
$$;

create or replace function public.admin_delete_seller(p_seller_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
begin
  if not public.is_market_moderator() then raise exception 'Admin access required'; end if;
  if p_seller_id = auth.uid() then raise exception 'You cannot delete your own admin account'; end if;
  if not exists (select 1 from public.seller_profiles where id = p_seller_id) then
    raise exception 'Seller not found';
  end if;
  delete from auth.users where id = p_seller_id;
end;
$$;

create or replace function public.admin_update_site_settings(
  p_intro_enabled boolean,
  p_intro_video_url text,
  p_intro_image_urls text[],
  p_ads_enabled boolean,
  p_brief_enabled boolean,
  p_radio_enabled boolean
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_market_moderator() then raise exception 'Admin access required'; end if;
  insert into public.site_settings (
    id, intro_enabled, intro_video_url, intro_image_urls, ads_enabled, brief_enabled, radio_enabled, updated_at, updated_by
  ) values (
    true, p_intro_enabled, p_intro_video_url, coalesce(p_intro_image_urls, '{}'),
    p_ads_enabled, p_brief_enabled, p_radio_enabled, now(), auth.uid()
  )
  on conflict (id) do update set
    intro_enabled = excluded.intro_enabled,
    intro_video_url = excluded.intro_video_url,
    intro_image_urls = excluded.intro_image_urls,
    ads_enabled = excluded.ads_enabled,
    brief_enabled = excluded.brief_enabled,
    radio_enabled = excluded.radio_enabled,
    updated_at = now(),
    updated_by = auth.uid();
end;
$$;

create or replace function public.admin_save_ad(
  p_ad_id uuid,
  p_placement text,
  p_title text,
  p_body text,
  p_image_url text,
  p_destination_url text,
  p_seller_id uuid,
  p_active boolean
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
begin
  if not public.is_market_moderator() then raise exception 'Admin access required'; end if;
  if p_placement not in ('popup', 'home', 'price', 'seller') then raise exception 'Invalid ad placement'; end if;
  if nullif(trim(p_title), '') is null then raise exception 'Ad title is required'; end if;
  if p_ad_id is null then
    insert into public.market_ads (placement, title, body, image_url, destination_url, seller_id, active)
    values (p_placement, trim(p_title), coalesce(p_body, ''), p_image_url, p_destination_url, p_seller_id, coalesce(p_active, true))
    returning id into v_id;
  else
    update public.market_ads
    set placement = p_placement, title = trim(p_title), body = coalesce(p_body, ''),
        image_url = p_image_url, destination_url = p_destination_url,
        seller_id = p_seller_id, active = coalesce(p_active, true), updated_at = now()
    where id = p_ad_id
    returning id into v_id;
    if not found then raise exception 'Ad not found'; end if;
  end if;
  return v_id;
end;
$$;

create or replace function public.admin_delete_ad(p_ad_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_market_moderator() then raise exception 'Admin access required'; end if;
  delete from public.market_ads where id = p_ad_id;
  if not found then raise exception 'Ad not found'; end if;
end;
$$;

grant execute on function public.admin_dashboard_summary() to authenticated;
grant execute on function public.admin_set_seller_sponsored(uuid, boolean) to authenticated;
grant execute on function public.admin_review_seller(uuid, text) to authenticated;
grant execute on function public.admin_delete_price(bigint) to authenticated;
grant execute on function public.admin_delete_seller(uuid) to authenticated;
grant execute on function public.admin_update_site_settings(boolean, text, text[], boolean, boolean, boolean) to authenticated;
grant execute on function public.admin_save_ad(uuid, text, text, text, text, text, uuid, boolean) to authenticated;
grant execute on function public.admin_delete_ad(uuid) to authenticated;

revoke all on function public.admin_dashboard_summary() from public, anon;
revoke all on function public.admin_set_seller_sponsored(uuid, boolean) from public, anon;
revoke all on function public.admin_review_seller(uuid, text) from public, anon;
revoke all on function public.admin_delete_price(bigint) from public, anon;
revoke all on function public.admin_delete_seller(uuid) from public, anon;
revoke all on function public.admin_update_site_settings(boolean, text, text[], boolean, boolean, boolean) from public, anon;
revoke all on function public.admin_save_ad(uuid, text, text, text, text, text, uuid, boolean) from public, anon;
revoke all on function public.admin_delete_ad(uuid) from public, anon;
