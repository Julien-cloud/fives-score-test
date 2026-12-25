-- Schéma complet pour une nouvelle installation. Les quatre administrateurs
-- correspondent à la liste publique déclarée dans admin-emails.js.
create table public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 24),
  active boolean not null default true,
  last_name text,
  position text not null default 'polyvalent' check (position in ('attaque','milieu','defense','gardien','polyvalent')),
  avatar_url text,
  fut_card_url text,
  injured boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.player_private_indices (
  player_id uuid primary key references public.players(id) on delete cascade,
  indice smallint not null default 3 check (indice between 1 and 5),
  updated_at timestamptz not null default now()
);
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  kickoff_time time without time zone,
  shirt_a text,
  shirt_b text,
  reservation_url text,
  address text check (char_length(address) <= 200),
  result text not null check (result in ('A','B','N','P')),
  motm_id uuid references public.players(id),
  score_a int not null default 0 check (score_a >= 0),
  score_b int not null default 0 check (score_b >= 0),
  youtube_url text,
  stats_complete boolean,
  duration_minutes integer check (duration_minutes is null or duration_minutes between 1 and 300),
  forecast jsonb,
  prediction_a smallint check (prediction_a is null or prediction_a between 0 and 100),
  composition_mode text check (composition_mode is null or composition_mode in ('fair','human','rotation','random','manual')),
  created_at timestamptz not null default now()
);
create table public.participations (
  match_id uuid not null references public.matches(id) on delete cascade,
  player_id uuid not null references public.players(id),
  team text not null check (team in ('A','B')),
  goals int not null default 0 check (goals >= 0),
  assists int not null default 0 check (assists >= 0),
  primary key (match_id, player_id)
);

-- Invités sur un seul match : volontairement séparés de public.players.
create table public.external_participations (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  team text not null check (team in ('A','B')),
  goals integer not null default 0 check (goals >= 0),
  assists integer not null default 0 check (assists >= 0),
  created_at timestamptz not null default now()
);
create table public.app_settings (
  id text primary key default 'global' check (id = 'global'),
  mystery_mode boolean not null default false,
  composer_for_visitors boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.players enable row level security;
alter table public.player_private_indices enable row level security;
alter table public.matches enable row level security;
alter table public.participations enable row level security;
alter table public.external_participations enable row level security;
alter table public.app_settings enable row level security;
grant select on public.players, public.matches, public.participations, public.app_settings to anon;
grant select on public.external_participations to anon;
revoke all on public.player_private_indices from anon;
grant select, insert, update, delete on public.players, public.matches, public.participations, public.app_settings to authenticated;
grant select, insert, update, delete on public.external_participations to authenticated;
grant select, insert, update, delete on public.player_private_indices to authenticated;
grant select, insert, update, delete on public.players, public.matches, public.participations, public.app_settings to service_role;
grant select, insert, update, delete on public.external_participations to service_role;
grant select, insert, update, delete on public.player_private_indices to service_role;
create policy "lecture publique joueurs" on public.players for select using (true);
create policy "lecture publique matchs" on public.matches for select using (true);
create policy "lecture publique participations" on public.participations for select using (true);
create policy "lecture publique joueurs externes" on public.external_participations for select using (true);
create policy "lecture publique reglages" on public.app_settings for select using (true);
create policy "admin gere joueurs" on public.players for all to authenticated using (lower(auth.jwt() ->> 'email') = any(array['juliencannoux@yahoo.com','juliiengravity350@gmail.com','rayanrahou51@gmail.com','lucas.nadreau@gmail.com'])) with check (lower(auth.jwt() ->> 'email') = any(array['juliencannoux@yahoo.com','juliiengravity350@gmail.com','rayanrahou51@gmail.com','lucas.nadreau@gmail.com']));
create policy "julien gere indices prives joueurs" on public.player_private_indices for all to authenticated using (lower(auth.jwt() ->> 'email') = 'juliencannoux@yahoo.com') with check (lower(auth.jwt() ->> 'email') = 'juliencannoux@yahoo.com');
create policy "admin gere matchs" on public.matches for all to authenticated using (lower(auth.jwt() ->> 'email') = any(array['juliencannoux@yahoo.com','juliiengravity350@gmail.com','rayanrahou51@gmail.com','lucas.nadreau@gmail.com'])) with check (lower(auth.jwt() ->> 'email') = any(array['juliencannoux@yahoo.com','juliiengravity350@gmail.com','rayanrahou51@gmail.com','lucas.nadreau@gmail.com']));
create policy "admin gere participations" on public.participations for all to authenticated using (lower(auth.jwt() ->> 'email') = any(array['juliencannoux@yahoo.com','juliiengravity350@gmail.com','rayanrahou51@gmail.com','lucas.nadreau@gmail.com'])) with check (lower(auth.jwt() ->> 'email') = any(array['juliencannoux@yahoo.com','juliiengravity350@gmail.com','rayanrahou51@gmail.com','lucas.nadreau@gmail.com']));
create policy "admin gere joueurs externes" on public.external_participations for all to authenticated using (lower(auth.jwt() ->> 'email') = any(array['juliencannoux@yahoo.com','juliiengravity350@gmail.com','rayanrahou51@gmail.com','lucas.nadreau@gmail.com'])) with check (lower(auth.jwt() ->> 'email') = any(array['juliencannoux@yahoo.com','juliiengravity350@gmail.com','rayanrahou51@gmail.com','lucas.nadreau@gmail.com']));
create policy "admin gere reglages" on public.app_settings for all to authenticated using (lower(auth.jwt() ->> 'email') = any(array['juliencannoux@yahoo.com','juliiengravity350@gmail.com','rayanrahou51@gmail.com','lucas.nadreau@gmail.com'])) with check (lower(auth.jwt() ->> 'email') = any(array['juliencannoux@yahoo.com','juliiengravity350@gmail.com','rayanrahou51@gmail.com','lucas.nadreau@gmail.com']));
insert into public.app_settings (id, mystery_mode, composer_for_visitors) values ('global', false, false);
