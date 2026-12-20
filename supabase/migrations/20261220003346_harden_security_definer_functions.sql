-- Applied to Supabase project AVKI (qsneiuzrwrvaenpevcvm).
-- Move SECURITY DEFINER helpers out of the exposed public schema and narrow execution.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

alter function public.handle_new_user() set schema private;
alter function public.is_admin() set schema private;
alter function public.owns_ebook(uuid) set schema private;

alter function private.handle_new_user() set search_path = '';
alter function private.is_admin() set search_path = '';
alter function private.owns_ebook(uuid) set search_path = '';

revoke all on function private.handle_new_user() from public, anon, authenticated;
revoke all on function private.is_admin() from public, anon, authenticated;
revoke all on function private.owns_ebook(uuid) from public, anon, authenticated;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.owns_ebook(uuid) to authenticated;

drop policy if exists "published ebooks are public" on public.ebooks;
drop policy if exists "published ebooks are public to anon" on public.ebooks;
drop policy if exists "published ebooks and admin view" on public.ebooks;
create policy "published ebooks are public to anon" on public.ebooks
for select to anon using (status = 'published');
create policy "published ebooks and admin view" on public.ebooks
for select to authenticated using (status = 'published' or private.is_admin());

drop policy if exists "profile read own or admin" on public.profiles;
create policy "profile read own or admin" on public.profiles
for select to authenticated using (id = auth.uid() or private.is_admin());

drop policy if exists "admins manage ebooks" on public.ebooks;
create policy "admins manage ebooks" on public.ebooks
for all to authenticated using (private.is_admin()) with check (private.is_admin());

drop policy if exists "ebook files admin only" on public.ebook_files;
create policy "ebook files admin only" on public.ebook_files
for all to authenticated using (private.is_admin()) with check (private.is_admin());

drop policy if exists "buyers and admins read purchases" on public.purchases;
create policy "buyers and admins read purchases" on public.purchases
for select to authenticated using (buyer_user_id = auth.uid() or private.is_admin());

drop policy if exists "admins and paid buyers read ebook PDFs" on storage.objects;
create policy "admins and paid buyers read ebook PDFs" on storage.objects
for select to authenticated using (
  bucket_id = 'ebook-files'
  and (
    private.is_admin()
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
for all to authenticated using (bucket_id = 'ebook-files' and private.is_admin())
with check (bucket_id = 'ebook-files' and private.is_admin());
