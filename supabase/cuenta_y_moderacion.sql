-- Borrado de cuenta + denunciar y bloquear en la comunidad (requisitos de App Store: guidelines 5.1.1(v) y 1.2).
-- Ejecutar UNA vez en el editor SQL de Supabase, DESPUÉS de schema.sql y comunidad.sql.

-- 1) Borrado de cuenta ------------------------------------------------------------------------------
-- El cliente no puede borrar filas de auth.users, así que lo hace esta función (security definer) y solo
-- para el propio usuario. Todo lo que cuelga de auth.users tiene "on delete cascade" (copias, shared_tanks,
-- tank_likes, reports, blocked_users), pero se borra explícitamente por claridad y por si cambia el esquema.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  delete from public.shared_tanks where owner = uid;   -- sus likes y las denuncias sobre ellos caen en cascada
  delete from public.tank_likes where user_id = uid;
  delete from public.copias where user_id = uid;
  delete from public.reports where reporter = uid;
  delete from public.blocked_users where blocker = uid or blocked = uid;
  delete from auth.users where id = uid;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 2) Denuncias ----------------------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tank_id uuid not null references public.shared_tanks(id) on delete cascade,
  reason text not null check (reason in ('ofensivo','spam','falso','otro')),
  details text check (details is null or char_length(details) <= 500),
  created_at timestamptz not null default now(),
  unique (reporter, tank_id)
);
alter table public.reports enable row level security;
create policy "denunciar" on public.reports for insert to authenticated with check (reporter = auth.uid());
create policy "ver mis denuncias" on public.reports for select to authenticated using (reporter = auth.uid());
-- Las denuncias las revisas tú desde el panel de Supabase (Table editor → reports). Nadie más puede leerlas.

-- 3) Bloqueos ------------------------------------------------------------------------------------------
create table if not exists public.blocked_users (
  blocker uuid not null default auth.uid() references auth.users(id) on delete cascade,
  blocked uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
alter table public.blocked_users enable row level security;
create policy "ver mis bloqueos" on public.blocked_users for select to authenticated using (blocker = auth.uid());
create policy "bloquear" on public.blocked_users for insert to authenticated with check (blocker = auth.uid());
create policy "desbloquear" on public.blocked_users for delete to authenticated using (blocker = auth.uid());

-- 4) Qué ve cada usuario en la comunidad ---------------------------------------------------------------
-- Se oculta lo de usuarios bloqueados, lo que yo he denunciado, y lo que acumula 3 denuncias o más
-- (moderación automática hasta que lo revises). Lo propio siempre se ve.
create or replace function public.tank_reports_count(t uuid) returns bigint
language sql security definer stable set search_path = public as $$
  select count(*) from public.reports where tank_id = t
$$;
revoke all on function public.tank_reports_count(uuid) from public, anon;
grant execute on function public.tank_reports_count(uuid) to authenticated;

drop policy if exists "ver compartidos" on public.shared_tanks;
create policy "ver compartidos visibles" on public.shared_tanks for select to authenticated using (
  owner = auth.uid() or (
    not exists (select 1 from public.blocked_users b where b.blocker = auth.uid() and b.blocked = shared_tanks.owner)
    and not exists (select 1 from public.reports r where r.reporter = auth.uid() and r.tank_id = shared_tanks.id)
    and public.tank_reports_count(shared_tanks.id) < 3
  )
);
