-- Copia de seguridad por usuario: una fila con todos los acuarios y el diario.
create table if not exists public.copias (
  user_id uuid primary key references auth.users(id) on delete cascade,
  datos jsonb not null,
  modificado bigint not null,
  actualizado timestamptz not null default now()
);
alter table public.copias enable row level security;
create policy "ver la mia" on public.copias for select using (auth.uid() = user_id);
create policy "crear la mia" on public.copias for insert with check (auth.uid() = user_id);
create policy "cambiar la mia" on public.copias for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "borrar la mia" on public.copias for delete using (auth.uid() = user_id);
