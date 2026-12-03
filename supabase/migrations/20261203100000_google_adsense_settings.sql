alter table public.site_settings
  add column if not exists adsense_enabled boolean not null default false,
  add column if not exists adsense_client text not null default 'ca-pub-1435628486359925',
  add column if not exists adsense_slot text not null default '6180842374',
  add column if not exists adsense_label text not null default 'Daniel',
  add column if not exists adsense_position text not null default 'top',
  add column if not exists adsense_show_on text not null default 'home',
  add column if not exists adsense_status text not null default 'paused';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'site_settings_adsense_client_check'
      and conrelid = 'public.site_settings'::regclass
  ) then
    alter table public.site_settings
      add constraint site_settings_adsense_client_check
      check (adsense_client = '' or adsense_client ~ '^ca-pub-[0-9]{16}$');
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'site_settings_adsense_slot_check'
      and conrelid = 'public.site_settings'::regclass
  ) then
    alter table public.site_settings
      add constraint site_settings_adsense_slot_check
      check (adsense_slot = '' or adsense_slot ~ '^[0-9]{1,20}$');
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'site_settings_adsense_label_check'
      and conrelid = 'public.site_settings'::regclass
  ) then
    alter table public.site_settings
      add constraint site_settings_adsense_label_check
      check (length(trim(adsense_label)) between 1 and 80);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'site_settings_adsense_position_check'
      and conrelid = 'public.site_settings'::regclass
  ) then
    alter table public.site_settings
      add constraint site_settings_adsense_position_check
      check (adsense_position in ('top', 'middle', 'bottom', 'top-bottom'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'site_settings_adsense_show_on_check'
      and conrelid = 'public.site_settings'::regclass
  ) then
    alter table public.site_settings
      add constraint site_settings_adsense_show_on_check
      check (adsense_show_on in ('home', 'all'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'site_settings_adsense_status_check'
      and conrelid = 'public.site_settings'::regclass
  ) then
    alter table public.site_settings
      add constraint site_settings_adsense_status_check
      check (adsense_status in ('active', 'paused'));
  end if;
end
$$;
