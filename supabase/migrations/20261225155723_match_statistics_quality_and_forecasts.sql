-- Appliquée sur TEST ; version retournée par Supabase.
alter table public.matches
  add column if not exists stats_complete boolean,
  add column if not exists duration_minutes integer,
  add column if not exists forecast jsonb;
alter table public.matches add constraint matches_duration_minutes_check
  check (duration_minutes is null or duration_minutes between 1 and 300);
comment on column public.matches.stats_complete is 'NULL: historique non vérifié, false: incomplet, true: validé par administrateur';
comment on column public.matches.forecast is 'Instantané avant résultat: probabilités A/N/B et version du modèle';
