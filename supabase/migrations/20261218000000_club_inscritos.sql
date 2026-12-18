-- ==============================================================================
-- INSCRITOS AL CLUB DE LECTURA (lista privada)
-- Solo el servidor (service_role) lee y escribe. Sin acceso para anon/authenticated.
-- ==============================================================================

create table if not exists public.club_inscritos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 100),
  correo text not null check (char_length(correo) between 5 and 150),
  libro text not null default 'Giselle' check (char_length(libro) <= 80),
  estado text not null default 'activo' check (estado in ('activo', 'baja')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Un correo = una inscripción (el servidor lo guarda siempre en minúsculas)
alter table public.club_inscritos drop constraint if exists club_inscritos_correo_key;
alter table public.club_inscritos add constraint club_inscritos_correo_key unique (correo);
alter table public.club_inscritos drop constraint if exists club_inscritos_correo_lower;
alter table public.club_inscritos add constraint club_inscritos_correo_lower check (correo = lower(correo));

alter table public.club_inscritos enable row level security;
revoke all on table public.club_inscritos from anon, authenticated;
grant all on table public.club_inscritos to service_role;

drop trigger if exists set_club_inscritos_updated_at on public.club_inscritos;
create trigger set_club_inscritos_updated_at
  before update on public.club_inscritos
  for each row execute function public.handle_updated_at();
