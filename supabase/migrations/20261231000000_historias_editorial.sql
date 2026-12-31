-- ==============================================================================
-- HISTORIAS RECIBIDAS EN «CUÉNTANOS TU HISTORIA» (lista privada de la editorial)
-- Solo el servidor (service_role) lee y escribe. Sin acceso para anon/authenticated.
-- Solo agrega una tabla nueva: no modifica ni borra nada existente.
-- ==============================================================================

create table if not exists public.historias_editorial (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 100),
  correo text not null check (char_length(correo) between 5 and 150),
  linea text check (linea in ('Publicaciones literarias', 'Legados familiares')),
  mensaje text not null check (char_length(mensaje) between 1 and 2000),
  estado text not null default 'nueva' check (estado in ('nueva', 'respondida')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists historias_editorial_created_at_idx
  on public.historias_editorial (created_at desc);

alter table public.historias_editorial enable row level security;
revoke all on table public.historias_editorial from anon, authenticated;
grant all on table public.historias_editorial to service_role;

create trigger set_historias_editorial_updated_at
  before update on public.historias_editorial
  for each row execute function public.handle_updated_at();
