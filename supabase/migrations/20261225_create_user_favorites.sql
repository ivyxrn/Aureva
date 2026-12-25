-- AUREVA: Persistent per-user Wardrobe favourites
-- Run this migration in the Supabase Dashboard -> SQL Editor.

create table if not exists public.user_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  created_at timestamptz not null default now(),
  constraint user_favorites_user_item_unique unique (user_id, item_id)
);

create index if not exists idx_user_favorites_user_id
  on public.user_favorites (user_id);

alter table public.user_favorites enable row level security;

-- Required in PostgreSQL alongside RLS so signed-in users can access their own rows.
-- Do NOT grant access to `anon`.
grant select, insert, delete on table public.user_favorites to authenticated;

-- Drop existing policies first so this script is safely re-runnable.
drop policy if exists "Users can read their own favorites" on public.user_favorites;
drop policy if exists "Users can insert their own favorites" on public.user_favorites;
drop policy if exists "Users can delete their own favorites" on public.user_favorites;

create policy "Users can read their own favorites"
  on public.user_favorites
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert their own favorites"
  on public.user_favorites
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can delete their own favorites"
  on public.user_favorites
  for delete
  to authenticated
  using (auth.uid() = user_id);
