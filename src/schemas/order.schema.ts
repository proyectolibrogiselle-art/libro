import { z } from 'zod';
import { required } from './helpers';
import { CHILE_REGIONS, PICKUP_LOCATION } from '@/lib/shop-config';

/**
 * Limpia un RUT chileno dejando solo dígitos y K mayúscula (sin puntos ni guión).
 */
export function cleanRutBodyAndDv(raw: string): string {
  if (raw.length > 20) return '';
  return raw.replace(/[^0-9kK]/g, '').toUpperCase();
}

/**
 * Formatea un RUT chileno limpio como 12345678-9 (formato compatible con Getnet CLRUT).
 */
export function normalizeChileanRut(raw: string): string {
  const clean = cleanRutBodyAndDv(raw);
  if (clean.length < 2) return clean;
  return `${clean.slice(0, -1)}-${clean.slice(-1)}`;
}

/**
 * Valida dígito verificador de RUT chileno mediante algoritmo Módulo 11,
 * rechazando RUTs degenerados o de dígitos repetidos.
 */
export function isValidChileanRut(raw: string): boolean {
  if (!raw || raw.length > 20) return false;
  const clean = cleanRutBodyAndDv(raw);
  if (clean.length < 8 || clean.length > 9) return false;

  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);
  if (!/^\d+$/.test(body)) return false;
  if (Number(body) < 1_000_000) return false;
  if (/^(\d)\1+$/.test(body)) return false;

  let sum = 0;
  let factor = 2;
  for (let i = body.length - 1; i >= 0; i--) {
    sum += Number(body[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }

  const remainder = 11 - (sum % 11);
  const expected = remainder === 11 ? '0' : remainder === 10 ? 'K' : String(remainder);
  return dv === expected;
}

const REGION_SET = new Set<string>(CHILE_REGIONS);

/** Si el comprador elige retiro, la «dirección» del pedido es la oficina de retiro (la fija el servidor). */
export function applyPickupAddress<T>(body: T): T {
  if (!body || typeof body !== 'object' || (body as Record<string, unknown>).shippingCourier !== 'retiro') return body;
  return {
    ...(body as Record<string, unknown>),
    shippingRegion: PICKUP_LOCATION.region,
    shippingCommune: PICKUP_LOCATION.commune,
    shippingAddress: PICKUP_LOCATION.address,
    shippingApartment: PICKUP_LOCATION.apartment,
  } as T;
}

export const createCheckoutSchema = z.object({
  bookSlug: z.literal('giselle', { error: 'Libro no disponible para compra en línea.' }),
  quantity: z
    .number(required('La cantidad es obligatoria'))
    .int('La cantidad debe ser un número entero')
    .min(1, 'Debes elegir al menos 1 ejemplar')
    .max(10, 'Máximo 10 ejemplares por compra en línea'),
  buyerName: z
    .string(required('El nombre es obligatorio'))
    .trim()
    .min(2, 'Ingresa tu nombre')
    .max(80, 'El nombre no puede superar 80 caracteres'),
  buyerSurname: z
    .string(required('El apellido es obligatorio'))
    .trim()
    .min(2, 'Ingresa tu apellido')
    .max(80, 'El apellido no puede superar 80 caracteres'),
  buyerRut: z
    .string(required('El RUT es obligatorio'))
    .trim()
    .max(20, 'El RUT no puede superar 20 caracteres')
    .refine(isValidChileanRut, 'Ingresa un RUT chileno válido (ej: 12.345.678-9)')
    .transform(normalizeChileanRut),
  buyerEmail: z
    .string(required('El correo electrónico es obligatorio'))
    .trim()
    .toLowerCase()
    .email('Ingresa un correo electrónico válido')
    .max(160, 'El correo no puede superar 160 caracteres'),
  buyerPhone: z
    .string(required('El teléfono es obligatorio'))
    .trim()
    .max(25, 'El teléfono no puede superar 25 caracteres')
    .regex(/^[+\d\s()-]+$/, 'El teléfono contiene caracteres inválidos')
    .refine((val) => {
      const digits = val.replace(/\D/g, '');
      return digits.length >= 8 && digits.length <= 15;
    }, 'Ingresa un teléfono de contacto válido (ej: +56 9 1234 5678)'),
  shippingCourier: z.enum(['starken', 'chilexpress', 'retiro'], { error: 'Selecciona Starken, Chilexpress o retiro en oficina' }),
  shippingRegion: z
    .string(required('La región es obligatoria'))
    .trim()
    .refine((val) => REGION_SET.has(val), 'Selecciona una región válida de Chile'),
  shippingCommune: z
    .string(required('La comuna es obligatoria'))
    .trim()
    .min(2, 'Ingresa tu comuna')
    .max(80, 'La comuna no puede superar 80 caracteres'),
  shippingAddress: z
    .string(required('La dirección de despacho es obligatoria'))
    .trim()
    .min(5, 'Ingresa calle y número de entrega')
    .max(160, 'La dirección no puede superar 160 caracteres'),
  shippingApartment: z
    .string()
    .trim()
    .max(60, 'Depto/casa no puede superar 60 caracteres')
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  shippingNotes: z
    .string()
    .trim()
    .max(240, 'Las referencias de entrega no pueden superar 240 caracteres')
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  dedicationNote: z
    .string()
    .trim()
    .max(240, 'La dedicatoria no puede superar 240 caracteres')
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  acceptedTerms: z.literal(true, { error: 'Debes aceptar los Términos y Condiciones de despacho' }),
  turnstileToken: z
    .string()
    .trim()
    .max(4096)
    .optional()
    .default(''),
  website_hp: z
    .string()
    .max(200)
    .optional()
    .default(''),
});

export type CreateCheckoutInput = z.infer<typeof createCheckoutSchema>;

export const adminUpdateOrderSchema = z.object({
  fulfillment_status: z.enum(['nuevo', 'preparando', 'despachado', 'entregado', 'cancelado']),
  tracking_code: z
    .string()
    .trim()
    .max(100, 'El código de seguimiento no puede superar 100 caracteres')
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export type AdminUpdateOrderInput = z.infer<typeof adminUpdateOrderSchema>;
