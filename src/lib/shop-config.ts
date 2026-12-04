/**
 * Configuración centralizada del catálogo y despacho para la tienda oficial
 * de Carmen Ibáñez SpA (Getnet Chile Web Checkout).
 */

export const GETNET_MERCHANT_CODE = '415372';
export const MERCHANT_LEGAL_NAME = 'Carmen Ibáñez SpA';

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
    unitPriceClp: 19990,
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
] as const;

export function formatClp(amount: number): string {
  return `$${amount.toLocaleString('es-CL')} CLP`;
}

export function calculateOrderTotals(bookSlug: 'giselle', quantity: number) {
  const product = SHOP_CATALOG[bookSlug];
  if (!product) {
    throw new Error('Producto no encontrado en el catálogo.');
  }
  const safeQty = Math.trunc(quantity);
  if (!Number.isFinite(safeQty) || safeQty < 1 || safeQty > product.maxQuantity) {
    throw new Error(`La cantidad debe estar entre 1 y ${product.maxQuantity} ejemplares.`);
  }

  const subtotalClp = product.unitPriceClp * safeQty;
  // Modalidad "por_pagar": el comprador paga el envío directamente al courier al recibir.
  const shippingCostClp = 0;
  const totalClp = subtotalClp + shippingCostClp;

  return {
    product,
    quantity: safeQty,
    unitPriceClp: product.unitPriceClp,
    subtotalClp,
    shippingCostClp,
    totalClp,
    shippingMode: 'por_pagar' as const,
  };
}
