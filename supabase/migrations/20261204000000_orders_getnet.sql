-- ==============================================================================
-- TABLA DE PEDIDOS Y PASARELA GETNET WEB CHECKOUT (ETAPA 3B)
-- ==============================================================================

create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  book_slug text not null default 'giselle',
  book_title text not null default 'Giselle',
  quantity integer not null check (quantity >= 1 and quantity <= 20),
  unit_price_clp integer not null check (unit_price_clp > 0),
  shipping_cost_clp integer not null default 0 check (shipping_cost_clp >= 0),
  total_clp integer not null check (total_clp > 0),
  shipping_mode text not null default 'por_pagar',
  shipping_courier text not null default 'starken',
  buyer_name text not null,
  buyer_surname text not null,
  buyer_rut text not null,
  buyer_email text not null,
  buyer_phone text not null,
  shipping_region text not null,
  shipping_commune text not null,
  shipping_address text not null,
  shipping_apartment text,
  shipping_notes text,
  dedication_note text,
  payment_provider text not null default 'getnet',
  payment_status text not null default 'pending',
  fulfillment_status text not null default 'nuevo',
  tracking_code text,
  getnet_request_id bigint,
  getnet_process_url text,
  getnet_status_reason text,
  getnet_status_message text,
  getnet_authorization text,
  getnet_payment_method text,
  status_token text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- RLS estricta: sin políticas públicas. Solo el backend (service_role) opera sobre pedidos.
alter table public.pedidos enable row level security;

create index if not exists idx_pedidos_order_number on public.pedidos (order_number);
create index if not exists idx_pedidos_getnet_request_id on public.pedidos (getnet_request_id);
create index if not exists idx_pedidos_created_at on public.pedidos (created_at desc);

drop trigger if exists set_pedidos_updated_at on public.pedidos;
create trigger set_pedidos_updated_at
  before update on public.pedidos
  for each row
  execute function public.handle_updated_at();
