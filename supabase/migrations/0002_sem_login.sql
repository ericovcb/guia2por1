-- acesso só pelo link: sem login, quem tem o link lê e grava em usos
drop policy "membros gerenciam usos" on public.usos;
drop table public.membros;
drop function private.e_membro();
drop schema private;

alter table public.usos
  drop column registrado_por,
  drop constraint usos_usado_por_check,
  add constraint usos_usado_por_check check (usado_por in ('erico', 'patrick', 'juntos')),
  add constraint usos_oferta_id_check check (oferta_id between 1 and 1000),
  add constraint usos_usado_em_check check (usado_em between '2026-12-21' and '2027-12-20'),
  add constraint usos_nota_check check (length(nota) <= 300);

revoke all on public.usos from authenticated;
grant select, insert, update, delete on public.usos to anon;
create policy "quem tem o link" on public.usos for all to anon using (true) with check (true);
