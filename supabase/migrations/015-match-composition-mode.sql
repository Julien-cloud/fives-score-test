-- Preserve the method used to form the teams for each match.
alter table public.matches
  add column if not exists composition_mode text
  check (composition_mode is null or composition_mode in ('fair','human','rotation','random','manual'));
