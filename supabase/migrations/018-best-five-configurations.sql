-- Custom Team A / Team B lineups for each league season.
create table if not exists public.best_five_configurations (
  league_id uuid not null references public.leagues(id) on delete cascade,
  team text not null check (team in ('A', 'B')),
  player_ids uuid[] not null default '{}',
  positions jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (league_id, team),
  constraint best_five_configurations_max_five_players check (cardinality(player_ids) between 1 and 5)
);

alter table public.best_five_configurations enable row level security;

grant select on public.best_five_configurations to anon, authenticated;
grant insert, update, delete on public.best_five_configurations to authenticated, service_role;

create policy "lecture publique equipes type"
  on public.best_five_configurations for select
  to anon, authenticated
  using (true);

create policy "admin gere equipes type"
  on public.best_five_configurations for all
  to authenticated
  using ((select lower(auth.jwt() ->> 'email')) in (
    'juliencannoux@yahoo.com',
    'juliiengravity350@gmail.com',
    'rayanrahou51@gmail.com',
    'lucas.nadreau@gmail.com'
  ))
  with check ((select lower(auth.jwt() ->> 'email')) in (
    'juliencannoux@yahoo.com',
    'juliiengravity350@gmail.com',
    'rayanrahou51@gmail.com',
    'lucas.nadreau@gmail.com'
  ));
