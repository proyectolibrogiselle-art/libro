/**
 * Configuración centralizada del catálogo y despacho para la tienda oficial
 * de Carmen Ibáñez SpA (Getnet Chile Web Checkout).
 */

export const GETNET_MERCHANT_CODE = '415372';
export const MERCHANT_LEGAL_NAME = 'Carmen Ibáñez SpA';

/** Precio especial de Navidad (hasta el 31-12-2026 23:59:59, hora de Chile). */
export const PRICE_CHRISTMAS_CLP = 19990;
/** Precio regular (desde el 01-01-2027 00:00, hora de Chile). */
export const PRICE_REGULAR_CLP = 22990;
export const PRICE_TIMEZONE = 'America/Santiago';
/** Primer día (fecha local de Chile) en que rige el precio regular. */
export const PRICE_REGULAR_FROM = '2027-01-01';

/** Fecha local de Chile (YYYY-MM-DD) para un instante dado. */
function chileLocalDate(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: PRICE_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Último día (fecha local de Chile) del saludo de Año Nuevo en la portada. */
export const NEW_YEAR_UNTIL = '2027-01-31';

export function isNewYearSeason(now: Date = new Date()): boolean {
  return chileLocalDate(now) <= NEW_YEAR_UNTIL;
}

export interface Pricing {
  phase: 'christmas' | 'regular';
  unitPriceClp: number;
  isChristmas: boolean;
  /** Precio que regirá desde enero (para el mensaje navideño). */
  regularPriceClp: number;
}

/** Precio vigente en `now` según la hora de Chile. Única fuente de verdad (servidor y cliente). */
export function getPricing(now: Date = new Date()): Pricing {
  const isChristmas = chileLocalDate(now) < PRICE_REGULAR_FROM;
  return {
    phase: isChristmas ? 'christmas' : 'regular',
    unitPriceClp: isChristmas ? PRICE_CHRISTMAS_CLP : PRICE_REGULAR_CLP,
    isChristmas,
    regularPriceClp: PRICE_REGULAR_CLP,
  };
}

export function getUnitPriceClp(now: Date = new Date()): number {
  return getPricing(now).unitPriceClp;
}

export interface ShopProduct {
  slug: 'giselle';
  title: string;
  edition: string;
  unitPriceClp: number;
  coverUrl: string;
  maxQuantity: number;
}

export const SHOP_CATALOG: Record<'giselle', ShopProduct> = {
  giselle: {
    slug: 'giselle',
    title: 'Giselle',
    edition: 'Primera edición · Tapa blanda',
    // Precio vigente según fecha: usar getUnitPriceClp() / getPricing() (nunca este campo a mano).
    unitPriceClp: PRICE_REGULAR_CLP,
    coverUrl: '/images/giselle-oficial.jpg',
    maxQuantity: 10,
  },
};

export const CHILE_REGIONS = [
  'Región de Arica y Parinacota',
  'Región de Tarapacá',
  'Región de Antofagasta',
  'Región de Atacama',
  'Región de Coquimbo',
  'Región de Valparaíso',
  'Región Metropolitana de Santiago',
  'Región del Libertador General Bernardo O’Higgins',
  'Región del Maule',
  'Región de Ñuble',
  'Región del Biobío',
  'Región de La Araucanía',
  'Región de Los Ríos',
  'Región de Los Lagos',
  'Región de Aysén del General Carlos Ibáñez del Campo',
  'Región de Magallanes y de la Antártica Chilena',
] as const;

/** Retiro sin costo en la oficina de la autora (Las Condes). */
export const PICKUP_LOCATION = {
  address: 'Los Ilanes 86 B',
  apartment: 'Oficina 409',
  commune: 'Las Condes',
  region: 'Región Metropolitana de Santiago',
  label: 'Los Ilanes 86 B, Oficina 409, Las Condes',
} as const;

export type ShippingCourierId = 'starken' | 'chilexpress' | 'retiro';

export const SHIPPING_COURIERS = [
  {
    id: 'starken' as const,
    name: 'Starken',
    badge: 'Por pagar al recibir — pagado por el comprador',
    detail: 'Despacho a domicilio o sucursal Starken en todo Chile. El valor del envío se paga al recibir.',
  },
  {
    id: 'chilexpress' as const,
    name: 'Chilexpress',
    badge: 'Por pagar al recibir — pagado por el comprador',
    detail: 'Despacho a domicilio o sucursal Chilexpress en todo Chile. El valor del envío se paga al recibir.',
  },
  {
    id: 'retiro' as const,
    name: 'Retiro en oficina',
    badge: 'Sin costo de envío',
    detail: `Retira tu libro en ${PICKUP_LOCATION.label}. Te escribiremos para coordinar el día y la hora.`,
  },
] as const;

export function courierName(id: string): string {
  return id === 'retiro' ? 'Retiro en oficina' : id === 'chilexpress' ? 'Chilexpress' : id === 'starken' ? 'Starken' : id;
}

/** Formato fijo es-CL sin depender del ICU del entorno: 19990 -> $19.990 CLP */
export function formatClp(amount: number): string {
  return `$${String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} CLP`;
}

export function calculateOrderTotals(
  bookSlug: 'giselle',
  quantity: number,
  now: Date = new Date(),
  courier: ShippingCourierId = 'starken'
) {
  const product = SHOP_CATALOG[bookSlug];
  if (!product) {
    throw new Error('Producto no encontrado en el catálogo.');
  }
  const safeQty = Math.trunc(quantity);
  if (!Number.isFinite(safeQty) || safeQty < 1 || safeQty > product.maxQuantity) {
    throw new Error(`La cantidad debe estar entre 1 y ${product.maxQuantity} ejemplares.`);
  }

  // El precio SIEMPRE se calcula en el servidor según la fecha; nunca se acepta del cliente.
  const unitPriceClp = getUnitPriceClp(now);
  const subtotalClp = unitPriceClp * safeQty;
  // Modalidad "por_pagar": el comprador paga el envío directamente al courier al recibir.
  const shippingCostClp = 0;
  const totalClp = subtotalClp + shippingCostClp;

  return {
    product,
    quantity: safeQty,
    unitPriceClp,
    subtotalClp,
    shippingCostClp,
    totalClp,
    // 'retiro': sin envío; 'por_pagar': el comprador paga el courier al recibir.
    shippingMode: (courier === 'retiro' ? 'retiro' : 'por_pagar') as 'retiro' | 'por_pagar',
  };
}
