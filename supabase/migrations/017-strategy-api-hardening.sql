-- Les propositions sont désormais validées et limitées par l'API Vercel.
-- Le navigateur ne peut plus écrire directement dans la table.
drop policy if exists "proposition liee a un participant" on public.match_strategies;
revoke insert, update, delete on public.match_strategies from anon;
grant select on public.match_strategies to anon, authenticated;
grant insert, update, delete on public.match_strategies to authenticated;
grant insert, update, delete on public.match_strategies to service_role;
