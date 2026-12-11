-- Comunidad: compartir acuarios con otros usuarios. Requiere la cuenta en la nube (Supabase Auth).
-- Ejecutar una vez en el editor SQL del proyecto. Es independiente de schema.sql (sincronización).

create table if not exists public.shared_tanks (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  owner_name text not null default 'Anónimo' check (char_length(owner_name) <= 40),
  local_id text not null,                       -- id del acuario en el dispositivo (para republicar sin duplicar)
  nombre text not null check (char_length(nombre) between 1 and 60),
  data jsonb not null,                          -- solo agua, peces, plantas y mapa; nunca diario, fotos ni avisos
  likes_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner, local_id)
);

create table if not exists public.tank_likes (
  tank_id uuid not null references public.shared_tanks(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  primary key (tank_id, user_id)
);

alter table public.shared_tanks enable row level security;
alter table public.tank_likes enable row level security;

-- Cualquier usuario con sesión puede ver los acuarios compartidos; solo su dueño los crea, edita o borra.
create policy "ver compartidos" on public.shared_tanks for select to authenticated using (true);
create policy "compartir los mios" on public.shared_tanks for insert to authenticated with check (owner = auth.uid());
create policy "editar los mios" on public.shared_tanks for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy "borrar los mios" on public.shared_tanks for delete to authenticated using (owner = auth.uid());

create policy "ver likes" on public.tank_likes for select to authenticated using (true);
create policy "dar like" on public.tank_likes for insert to authenticated with check (user_id = auth.uid());
create policy "quitar like" on public.tank_likes for delete to authenticated using (user_id = auth.uid());

-- Mantiene el contador de "me gusta" sin dejar que el cliente lo escriba.
create or replace function public.tank_likes_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.shared_tanks set likes_count = (select count(*) from public.tank_likes where tank_id = coalesce(new.tank_id, old.tank_id))
  where id = coalesce(new.tank_id, old.tank_id);
  return null;
end $$;
drop trigger if exists tank_likes_count on public.tank_likes;
create trigger tank_likes_count after insert or delete on public.tank_likes for each row execute function public.tank_likes_count();

-- El cliente no puede tocar el contador ni el dueño al actualizar.
revoke update (likes_count, owner, id) on public.shared_tanks from authenticated;

create index if not exists shared_tanks_recent on public.shared_tanks (created_at desc);
