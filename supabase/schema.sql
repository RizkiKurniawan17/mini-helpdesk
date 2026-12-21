-- ============================================================================
-- Mini IT Helpdesk & Ticketing — Supabase PostgreSQL Schema & RLS Policies
-- Salin dan jalankan seluruh file ini di Supabase Dashboard -> SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TABLES
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null
    constraint profiles_full_name_length_check
    check (char_length(btrim(full_name)) between 1 and 100),
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null
    constraint tickets_title_length_check
    check (char_length(btrim(title)) between 3 and 140),
  description text not null
    constraint tickets_description_length_check
    check (char_length(btrim(description)) between 5 and 4000),
  category text not null check (category in ('Hardware', 'Software', 'Network', 'Account')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint tickets_user_id_fkey
    foreign key (user_id) references public.profiles (id) on delete cascade
);

create table if not exists public.ticket_comments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null,
  user_id uuid not null,
  message text not null
    constraint ticket_comments_message_length_check
    check (char_length(btrim(message)) between 1 and 2000),
  created_at timestamptz not null default timezone('utc', now()),
  constraint ticket_comments_ticket_id_fkey
    foreign key (ticket_id) references public.tickets (id) on delete cascade,
  constraint ticket_comments_user_id_fkey
    foreign key (user_id) references public.profiles (id) on delete cascade
);

create table if not exists public.app_settings (
  id integer primary key default 1 check (id = 1),
  telegram_enabled boolean not null default false,
  telegram_bot_token text not null default ''
    constraint app_settings_bot_token_length_check
    check (char_length(telegram_bot_token) <= 256),
  telegram_chat_id text not null default ''
    constraint app_settings_chat_id_length_check
    check (char_length(telegram_chat_id) <= 64),
  notify_on_new_ticket boolean not null default true,
  notify_on_status_change boolean not null default true,
  notify_on_comment boolean not null default true,
  updated_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================

create index if not exists idx_tickets_user_id
  on public.tickets (user_id);

create index if not exists idx_tickets_status
  on public.tickets (status);

create index if not exists idx_tickets_priority
  on public.tickets (priority);

create index if not exists idx_tickets_created_at
  on public.tickets (created_at desc);

create index if not exists idx_ticket_comments_ticket_id_created_at
  on public.ticket_comments (ticket_id, created_at asc);

-- ============================================================================
-- 3. HELPER FUNCTIONS & TRIGGERS
-- ============================================================================

-- Helper SECURITY DEFINER untuk mengecek apakah user aktif adalah admin.
-- Karena berjalan sebagai pemilik fungsi (bypass RLS pada public.profiles),
-- pemanggilan public.is_admin() di policy profiles/tickets/ticket_comments
-- tidak akan memicu infinite recursion.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Auto-create row di public.profiles setiap kali user baru mendaftar di auth.users.
-- Role selalu dipaksa 'user' untuk mencegah privilege escalation dari metadata client.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  extracted_name text;
begin
  extracted_name := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');

  if extracted_name is null then
    extracted_name := coalesce(nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'User');
  end if;

  extracted_name := left(extracted_name, 100);

  insert into public.profiles (id, full_name, role)
  values (new.id, extracted_name, 'user')
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Auto-update kolom updated_at saat tiket diubah.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists on_tickets_updated on public.tickets;
create trigger on_tickets_updated
  before update on public.tickets
  for each row
  execute function public.set_updated_at();

drop trigger if exists on_app_settings_updated on public.app_settings;
create trigger on_app_settings_updated
  before update on public.app_settings
  for each row
  execute function public.set_updated_at();

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_comments enable row level security;
alter table public.app_settings enable row level security;

-- ---------- PROFILES ----------
-- User boleh melihat profilnya sendiri serta profil teknisi (role = 'admin')
-- agar nama & badge Teknisi tampil pada komentar tiketnya.
-- Admin boleh melihat semua profil (misal pembuat tiket & pengirim komentar).
drop policy if exists "profiles_select_policy" on public.profiles;
create policy "profiles_select_policy"
  on public.profiles
  for select
  to authenticated
  using (
    auth.uid() = id
    or role = 'admin'
    or public.is_admin()
  );

-- User hanya boleh mengubah profil sendiri dan dilarang menaikkan role menjadi 'admin'.
drop policy if exists "profiles_update_own_policy" on public.profiles;
create policy "profiles_update_own_policy"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and (role = 'user' or public.is_admin())
  );

-- ---------- TICKETS ----------
-- User hanya melihat tiket miliknya sendiri; admin melihat semua tiket.
drop policy if exists "tickets_select_policy" on public.tickets;
create policy "tickets_select_policy"
  on public.tickets
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
  );

-- User (termasuk admin) hanya boleh membuat tiket atas namanya sendiri dengan status awal 'open'.
drop policy if exists "tickets_insert_policy" on public.tickets;
create policy "tickets_insert_policy"
  on public.tickets
  for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and status = 'open'
  );

-- Hanya admin yang boleh mengubah tiket (misal status open -> in_progress -> resolved).
drop policy if exists "tickets_update_admin_policy" on public.tickets;
create policy "tickets_update_admin_policy"
  on public.tickets
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- TICKET COMMENTS ----------
-- User hanya melihat komentar pada tiket miliknya sendiri; admin melihat semua komentar.
drop policy if exists "ticket_comments_select_policy" on public.ticket_comments;
create policy "ticket_comments_select_policy"
  on public.ticket_comments
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.tickets
      where tickets.id = ticket_comments.ticket_id
        and tickets.user_id = auth.uid()
    )
  );

-- User hanya boleh berkomentar pada tiket miliknya sendiri; admin boleh berkomentar di semua tiket.
drop policy if exists "ticket_comments_insert_policy" on public.ticket_comments;
create policy "ticket_comments_insert_policy"
  on public.ticket_comments
  for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and (
      public.is_admin()
      or exists (
        select 1
        from public.tickets
        where tickets.id = ticket_comments.ticket_id
          and tickets.user_id = auth.uid()
      )
    )
  );

-- ---------- APP SETTINGS ----------
-- Hanya admin yang boleh membaca & mengubah pengaturan aplikasi (termasuk token bot Telegram).
drop policy if exists "app_settings_select_admin_policy" on public.app_settings;
create policy "app_settings_select_admin_policy"
  on public.app_settings
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "app_settings_insert_admin_policy" on public.app_settings;
create policy "app_settings_insert_admin_policy"
  on public.app_settings
  for insert
  to authenticated
  with check (public.is_admin() and id = 1);

drop policy if exists "app_settings_update_admin_policy" on public.app_settings;
create policy "app_settings_update_admin_policy"
  on public.app_settings
  for update
  to authenticated
  using (public.is_admin() and id = 1)
  with check (public.is_admin() and id = 1);

-- Pastikan batasan panjang input tetap terpasang di database yang sudah ada
-- (mencegah bypass validasi aplikasi melalui panggilan langsung ke PostgREST).
alter table public.profiles
  drop constraint if exists profiles_full_name_length_check,
  add constraint profiles_full_name_length_check
    check (char_length(btrim(full_name)) between 1 and 100);

alter table public.tickets
  drop constraint if exists tickets_title_length_check,
  add constraint tickets_title_length_check
    check (char_length(btrim(title)) between 3 and 140),
  drop constraint if exists tickets_description_length_check,
  add constraint tickets_description_length_check
    check (char_length(btrim(description)) between 5 and 4000);

alter table public.ticket_comments
  drop constraint if exists ticket_comments_message_length_check,
  add constraint ticket_comments_message_length_check
    check (char_length(btrim(message)) between 1 and 2000);

-- ============================================================================
-- 5. CATATAN PROMOSI ADMIN MANUAL (Jalankan terpisah jika diperlukan)
-- ============================================================================
-- update public.profiles
-- set role = 'admin'
-- where id = (
--   select id from auth.users where email = 'teknisi@contoh.com'
-- );
