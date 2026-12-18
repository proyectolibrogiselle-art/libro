-- ==============================================================================
-- PEDIDOS: opción «retiro en oficina» (sin costo de envío)
-- Solo amplía los valores permitidos; no modifica pedidos existentes.
-- ==============================================================================

alter table public.pedidos drop constraint if exists pedidos_courier_valid;
alter table public.pedidos add constraint pedidos_courier_valid
  check (shipping_courier in ('starken', 'chilexpress', 'retiro'));

alter table public.pedidos drop constraint if exists pedidos_shipping_mode_valid;
alter table public.pedidos add constraint pedidos_shipping_mode_valid
  check (shipping_mode in ('por_pagar', 'tarifa_fija', 'retiro'));
