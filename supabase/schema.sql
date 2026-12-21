-- KelFinance Tracker schema. Already applied to project bzlqnbihnjnznuyzijrd.
-- Run this in the Supabase SQL editor if you point the app at a different project.

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  currency text not null default 'GH₵',
  created_at timestamptz not null default now()
);

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  is_main boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index pages_user_name_uq on public.pages (user_id, lower(name));

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  kind text not null check (kind in ('income','expense')),
  created_at timestamptz not null default now()
);
create unique index categories_user_name_uq on public.categories (user_id, lower(name));

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  page_id uuid not null references public.pages(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  amount numeric(14,2) not null check (amount > 0),
  tx_date date not null,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index transactions_user_date_idx on public.transactions (user_id, tx_date);
create index transactions_page_idx on public.transactions (page_id);
create index transactions_category_idx on public.transactions (category_id);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  note text not null default '',
  target numeric(14,2) not null check (target > 0),
  saved numeric(14,2) not null default 0 check (saved >= 0),
  deadline date,
  created_at timestamptz not null default now()
);
create index goals_user_idx on public.goals (user_id);

alter table public.profiles enable row level security;
alter table public.pages enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.goals enable row level security;

create policy "own profile" on public.profiles for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own pages" on public.pages for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own categories" on public.categories for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own transactions" on public.transactions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own goals" on public.goals for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Seed a profile, a Main page and the default categories for every new user.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, username)
    values (new.id, coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)));
  insert into public.pages (user_id, name, is_main) values (new.id, 'Main', true);
  insert into public.categories (user_id, name, kind) values
    (new.id, 'Salary', 'income'),
    (new.id, 'Money received', 'income'),
    (new.id, 'Money spent', 'expense'),
    (new.id, 'Tithe', 'expense'),
    (new.id, 'Seed', 'expense'),
    (new.id, 'Giving', 'expense'),
    (new.id, 'Offering', 'expense');
  return new;
end $$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
