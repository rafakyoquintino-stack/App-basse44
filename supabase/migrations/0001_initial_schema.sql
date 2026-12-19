-- AVKI: schema inicial para Supabase (PostgreSQL + Auth + Storage).
-- Aplicar somente em um projeto Supabase novo; não altera nem apaga dados Base44.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.ebooks (
  id uuid primary key default gen_random_uuid(),
  legacy_base44_id text unique,
  title text not null,
  author text,
  description text,
  category text,
  price_cents integer not null default 0 check (price_cents >= 0),
  pages integer,
  cover_url text,
  cover_tone text,
  language text default 'pt-BR',
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ebook_files (
  id uuid primary key default gen_random_uuid(),
  ebook_id uuid not null references public.ebooks(id) on delete cascade,
  legacy_base44_id text unique,
  storage_path text not null,
  file_name text,
  created_at timestamptz not null default now(),
  unique (ebook_id, storage_path)
);

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  legacy_base44_id text unique,
  ebook_id uuid not null references public.ebooks(id),
  ebook_title text not null,
  buyer_user_id uuid not null references auth.users(id),
  buyer_email text,
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null default 'brl',
  status text not null default 'pending' check (status in ('pending','paid','failed','refunded')),
  provider text,
  session_id text unique,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.reading_progress (
  id uuid primary key default gen_random_uuid(),
  ebook_id uuid not null references public.ebooks(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  page integer not null default 1 check (page >= 1),
  total_pages integer check (total_pages is null or total_pages >= 1),
  percent numeric(5,2) not null default 0 check (percent between 0 and 100),
  last_read_at timestamptz not null default now(),
  unique (ebook_id, user_id)
);

create index if not exists purchases_buyer_idx on public.purchases(buyer_user_id, status);
create index if not exists progress_user_idx on public.reading_progress(user_id, last_read_at desc);
create index if not exists ebook_files_ebook_idx on public.ebook_files(ebook_id);

create or replace function public.is_admin()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function public.owns_ebook(target_ebook_id uuid)
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.purchases p
    where p.ebook_id = target_ebook_id
      and p.buyer_user_id = auth.uid()
      and p.status = 'paid'
  );
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', new.email))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.ebooks enable row level security;
alter table public.ebook_files enable row level security;
alter table public.purchases enable row level security;
alter table public.reading_progress enable row level security;

drop policy if exists "profile read own or admin" on public.profiles;
create policy "profile read own or admin" on public.profiles
for select to authenticated using (id = auth.uid() or public.is_admin());
-- Role changes are intentionally not allowed from the client. Promote the first admin
-- manually in the Supabase SQL editor after creating the account.

drop policy if exists "published ebooks are public" on public.ebooks;
create policy "published ebooks are public" on public.ebooks
for select to anon, authenticated using (status = 'published' or public.is_admin());
drop policy if exists "admins manage ebooks" on public.ebooks;
create policy "admins manage ebooks" on public.ebooks
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "ebook files admin only" on public.ebook_files;
create policy "ebook files admin only" on public.ebook_files
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "buyers and admins read purchases" on public.purchases;
create policy "buyers and admins read purchases" on public.purchases
for select to authenticated using (buyer_user_id = auth.uid() or public.is_admin());
-- Purchase creation/status changes must come from trusted server code using service role.

drop policy if exists "users manage own reading progress" on public.reading_progress;
create policy "users manage own reading progress" on public.reading_progress
for all to authenticated using (user_id = auth.uid() or public.is_admin())
with check (user_id = auth.uid() or public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ebook-files', 'ebook-files', false, 52428800, array['application/pdf'])
on conflict (id) do nothing;

drop policy if exists "admins and paid buyers read ebook PDFs" on storage.objects;
create policy "admins and paid buyers read ebook PDFs" on storage.objects
for select to authenticated using (
  bucket_id = 'ebook-files'
  and (
    public.is_admin()
    or exists (
      select 1
      from public.ebook_files ef
      join public.purchases p on p.ebook_id = ef.ebook_id
      where ef.storage_path = storage.objects.name
        and p.buyer_user_id = auth.uid()
        and p.status = 'paid'
    )
  )
);
drop policy if exists "admins manage ebook PDFs" on storage.objects;
create policy "admins manage ebook PDFs" on storage.objects
for all to authenticated using (bucket_id = 'ebook-files' and public.is_admin())
with check (bucket_id = 'ebook-files' and public.is_admin());

grant select on public.ebooks to anon, authenticated;
grant select on public.profiles, public.purchases to authenticated;
grant select, insert, update, delete on public.reading_progress to authenticated;
grant all on public.ebooks, public.ebook_files, public.purchases to service_role;
grant all on public.profiles, public.ebook_files, public.reading_progress to service_role;
