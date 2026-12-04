-- Joueurs invités ponctuels : ils appartiennent uniquement à un match.
-- Aucun enregistrement n'est créé dans public.players, donc aucune statistique
-- individuelle ou apparition dans les classements ne peut leur être attribuée.
create table if not exists public.external_participations (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  team text not null check (team in ('A','B')),
  goals integer not null default 0 check (goals >= 0),
  assists integer not null default 0 check (assists >= 0),
  created_at timestamptz not null default now()
);

create index if not exists external_participations_match_id_idx
  on public.external_participations(match_id);

alter table public.external_participations enable row level security;

grant select on public.external_participations to anon;
grant select, insert, update, delete on public.external_participations to authenticated;
grant select, insert, update, delete on public.external_participations to service_role;

create policy "lecture publique joueurs externes"
  on public.external_participations for select using (true);

create policy "admin gere joueurs externes"
  on public.external_participations for all to authenticated
  using (lower(auth.jwt() ->> 'email') = any(array[
    'juliencannoux@yahoo.com',
    'juliiengravity350@gmail.com',
    'rayanrahou51@gmail.com',
    'lucas.nadreau@gmail.com'
  ]))
  with check (lower(auth.jwt() ->> 'email') = any(array[
    'juliencannoux@yahoo.com',
    'juliiengravity350@gmail.com',
    'rayanrahou51@gmail.com',
    'lucas.nadreau@gmail.com'
  ]));
