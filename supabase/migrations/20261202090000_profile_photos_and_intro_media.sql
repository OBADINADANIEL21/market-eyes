alter table public.profiles
  add column if not exists avatar_url text,
  add column if not exists intro_media_url text,
  add column if not exists intro_media_type text not null default 'image',
  add column if not exists show_intro_media boolean not null default true;

alter table public.profiles
  drop constraint if exists profiles_intro_media_type_check;

alter table public.profiles
  add constraint profiles_intro_media_type_check
  check (intro_media_type in ('image', 'video'));

grant select (avatar_url, intro_media_url, intro_media_type, show_intro_media)
  on public.profiles to authenticated;
grant update (name, avatar_url, intro_media_url, intro_media_type, show_intro_media)
  on public.profiles to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-media',
  'profile-media',
  true,
  26214400,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read profile media" on storage.objects;
create policy "Public can read profile media"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'profile-media');

drop policy if exists "Users can manage their profile media" on storage.objects;
create policy "Users can manage their profile media"
  on storage.objects for all to authenticated
  using (bucket_id = 'profile-media' and split_part(name, '/', 1) = auth.uid()::text)
  with check (bucket_id = 'profile-media' and split_part(name, '/', 1) = auth.uid()::text);
