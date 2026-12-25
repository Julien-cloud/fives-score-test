-- Version générée par Supabase après application sur TEST.
alter table public.matches
  add column if not exists own_goals_a integer not null default 0 check (own_goals_a >= 0),
  add column if not exists own_goals_b integer not null default 0 check (own_goals_b >= 0);
comment on column public.matches.own_goals_a is 'Buts contre son camp de l’adversaire crédités au score de Team A, non attribués aux buteurs A';
comment on column public.matches.own_goals_b is 'Buts contre son camp de l’adversaire crédités au score de Team B, non attribués aux buteurs B';
