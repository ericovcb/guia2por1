create schema if not exists private;

create table public.membros (
  user_id uuid primary key references auth.users on delete cascade,
  papel text not null unique check (papel in ('a', 'b')),
  nome text not null
);

-- a chave é a oferta: um guia só, cada voucher é usado uma vez
create table public.usos (
  oferta_id int primary key,
  usado_por text not null check (usado_por in ('a', 'b', 'juntos')),
  usado_em date not null,
  nota text not null default '',
  registrado_por uuid not null default auth.uid() references auth.users
);

create function private.e_membro() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membros where user_id = (select auth.uid()))
$$;
revoke execute on function private.e_membro() from public;
grant usage on schema private to authenticated;
grant execute on function private.e_membro() to authenticated;

alter table public.membros enable row level security;
alter table public.usos enable row level security;

create policy "membros se veem" on public.membros for select to authenticated using ((select private.e_membro()));
create policy "membros gerenciam usos" on public.usos for all to authenticated
  using ((select private.e_membro())) with check ((select private.e_membro()));

revoke all on public.membros, public.usos from anon, authenticated;
grant select on public.membros to authenticated;
grant select, insert, update, delete on public.usos to authenticated;

-- chamada diária que evita a pausa do plano gratuito
create function public.ping() returns timestamptz language sql set search_path = '' as 'select now()';
grant execute on function public.ping() to anon;

alter publication supabase_realtime add table public.usos;
