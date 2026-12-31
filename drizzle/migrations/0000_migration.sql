create table public.ideas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  title text not null,
  niche text not null,
  platform text not null,
  score integer not null,
  verdict text not null,
  reasons text[] not null default '{}',
  hook text not null default '',
  format text not null default '',
  created_at timestamptz not null default now()
);

create index ideas_user_score_idx on public.ideas (user_id, score desc, created_at desc);

grant select, insert, update, delete on public.ideas to authenticated;
grant all on public.ideas to service_role;

alter table public.ideas enable row level security;

create policy "Users read own ideas" on public.ideas
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add own ideas" on public.ideas
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own ideas" on public.ideas
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own ideas" on public.ideas
  for delete to authenticated using ((select auth.uid()) = user_id);