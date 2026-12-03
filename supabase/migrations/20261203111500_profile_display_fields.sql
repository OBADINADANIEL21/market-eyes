alter table public.profiles
  add column if not exists display_name text not null default '',
  add column if not exists bio text not null default '';

update public.profiles
set display_name = name
where display_name = ''
  and name is not null;
