-- AUREVA: Wardrobe items table, indexes, RLS policies, and private storage bucket policies
-- Run this migration in the Supabase Dashboard -> SQL Editor.

create table if not exists public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text,
  category text not null check (category in ('tops', 'jackets', 'bottoms', 'dresses', 'shoes', 'accessories', 'other')),
  subcategory text,
  color text,
  swatch_hex text,
  pattern text,
  style text,
  occasion text[] default '{}',
  brand text,
  season text,
  notes text,
  image_path text not null,
  thumbnail_path text,
  image_mime_type text not null default 'image/webp',
  processing_status text not null default 'processed',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_wardrobe_items_user_id
  on public.wardrobe_items (user_id);

create index if not exists idx_wardrobe_items_category
  on public.wardrobe_items (category);

create index if not exists idx_wardrobe_items_created_at
  on public.wardrobe_items (created_at desc);

create index if not exists idx_wardrobe_items_user_created_at
  on public.wardrobe_items (user_id, created_at desc);

create index if not exists idx_wardrobe_items_user_category_created
  on public.wardrobe_items (user_id, category, created_at desc);

create or replace function public.set_wardrobe_items_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_wardrobe_items_updated_at on public.wardrobe_items;
create trigger trg_wardrobe_items_updated_at
  before update on public.wardrobe_items
  for each row
  execute function public.set_wardrobe_items_updated_at();

alter table public.wardrobe_items
  add column if not exists processing_status text not null default 'processed';

alter table public.wardrobe_items enable row level security;

grant select, insert, update, delete on table public.wardrobe_items to authenticated;

drop policy if exists "Users can read their own wardrobe items" on public.wardrobe_items;
drop policy if exists "Users can insert their own wardrobe items" on public.wardrobe_items;
drop policy if exists "Users can update their own wardrobe items" on public.wardrobe_items;
drop policy if exists "Users can delete their own wardrobe items" on public.wardrobe_items;

create policy "Users can read their own wardrobe items"
  on public.wardrobe_items
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert their own wardrobe items"
  on public.wardrobe_items
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own wardrobe items"
  on public.wardrobe_items
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own wardrobe items"
  on public.wardrobe_items
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- Private Storage bucket for wardrobe garment photographs
insert into storage.buckets (id, name, public)
values ('wardrobe-images', 'wardrobe-images', false)
on conflict (id) do update set public = false;

drop policy if exists "Users can upload their own wardrobe images" on storage.objects;
drop policy if exists "Users can view their own wardrobe images" on storage.objects;
drop policy if exists "Users can update their own wardrobe images" on storage.objects;
drop policy if exists "Users can delete their own wardrobe images" on storage.objects;

create policy "Users can upload their own wardrobe images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'wardrobe-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can view their own wardrobe images"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'wardrobe-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can update their own wardrobe images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'wardrobe-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'wardrobe-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete their own wardrobe images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'wardrobe-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
