-- ==============================================================================
-- ENDURECIMIENTO DE SEGURIDAD EN TABLA PEDIDOS (ETAPA 3B)
-- ==============================================================================

revoke all on table public.pedidos from anon, authenticated;

alter table public.pedidos drop constraint if exists pedidos_quantity_max10;
alter table public.pedidos add constraint pedidos_quantity_max10
  check (quantity >= 1 and quantity <= 10);

alter table public.pedidos drop constraint if exists pedidos_total_consistency;
alter table public.pedidos add constraint pedidos_total_consistency
  check (total_clp = (quantity * unit_price_clp) + shipping_cost_clp);

alter table public.pedidos drop constraint if exists pedidos_payment_status_valid;
alter table public.pedidos add constraint pedidos_payment_status_valid
  check (payment_status in ('pending', 'approved', 'rejected', 'cancelled', 'awaiting_gateway', 'failed'));

alter table public.pedidos drop constraint if exists pedidos_fulfillment_status_valid;
alter table public.pedidos add constraint pedidos_fulfillment_status_valid
  check (fulfillment_status in ('nuevo', 'preparando', 'despachado', 'entregado', 'cancelado'));

alter table public.pedidos drop constraint if exists pedidos_courier_valid;
alter table public.pedidos add constraint pedidos_courier_valid
  check (shipping_courier in ('starken', 'chilexpress'));

alter table public.pedidos drop constraint if exists pedidos_shipping_mode_valid;
alter table public.pedidos add constraint pedidos_shipping_mode_valid
  check (shipping_mode in ('por_pagar', 'tarifa_fija'));

create unique index if not exists idx_pedidos_getnet_request_id_unique
  on public.pedidos (getnet_request_id)
  where getnet_request_id is not null;
