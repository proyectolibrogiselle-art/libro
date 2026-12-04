import crypto from 'crypto';
import type { PedidoPaymentStatus } from '@/types/database.types';

export type GetnetEnvironment = 'test' | 'production';

export interface GetnetConfig {
  env: GetnetEnvironment;
  baseUrl: string;
  login: string;
  secretKey: string;
}

const TEST_BASE_URL = 'https://checkout.test.getnet.cl';
const PROD_BASE_URL = 'https://checkout.getnet.cl';

const ALLOWED_GETNET_ORIGINS = [TEST_BASE_URL, PROD_BASE_URL] as const;

export function getGetnetConfig(): GetnetConfig {
  const env: GetnetEnvironment =
    process.env.GETNET_ENV?.trim().toLowerCase() === 'production' ? 'production' : 'test';
  const login = process.env.GETNET_LOGIN?.trim() || '';
  const secretKey = process.env.GETNET_SECRET_KEY?.trim() || '';

  const configuredBaseUrl = process.env.GETNET_BASE_URL?.trim();
  const fallbackBaseUrl = env === 'production' ? PROD_BASE_URL : TEST_BASE_URL;
  const baseUrl =
    configuredBaseUrl && ALLOWED_GETNET_ORIGINS.some((o) => configuredBaseUrl.startsWith(o))
      ? configuredBaseUrl.replace(/\/+$/, '')
      : fallbackBaseUrl;

  return { env, baseUrl, login, secretKey };
}

export function isGetnetConfigured(): boolean {
  const { login, secretKey } = getGetnetConfig();
  return Boolean(login && secretKey);
}

/**
 * Genera el bloque auth con firma SHA-256 oficial de Getnet Chile / Placetopay:
 * tranKey = Base64(SHA-256(rawNonce + seed + secretKey))
 */
export function buildGetnetAuth(login: string, secretKey: string) {
  const seed = new Date().toISOString();
  const rawNonce = crypto.randomBytes(16).toString('hex');
  const nonce = Buffer.from(rawNonce).toString('base64');
  const tranKey = crypto
    .createHash('sha256')
    .update(rawNonce + seed + secretKey)
    .digest('base64');

  return { login, tranKey, nonce, seed };
}

/**
 * Elimina caracteres reservados prohibidos por la API de Getnet Web Checkout.
 */
export function sanitizeGetnetText(value: string): string {
  return value.replace(/[\[\]{}|"'\\*=~¡!]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function isApprovedGetnetProcessUrl(rawUrl?: string | null): boolean {
  if (!rawUrl) return false;
  return ALLOWED_GETNET_ORIGINS.some((origin) => rawUrl.startsWith(`${origin}/`));
}

export interface CreateGetnetSessionParams {
  reference: string;
  description: string;
  totalClp: number;
  returnUrl: string;
  cancelUrl: string;
  ipAddress: string;
  userAgent: string;
  buyer: {
    name: string;
    surname: string;
    rut: string;
    email: string;
    phone: string;
    region: string;
    commune: string;
    address: string;
  };
}

export interface GetnetSessionCreateResult {
  requestId: number;
  processUrl: string;
  statusReason?: string;
  statusMessage?: string;
}

export async function createGetnetSession(
  params: CreateGetnetSessionParams
): Promise<GetnetSessionCreateResult> {
  const config = getGetnetConfig();
  if (!config.login || !config.secretKey) {
    throw new Error('Credenciales GETNET_LOGIN / GETNET_SECRET_KEY no configuradas.');
  }

  const expiration = new Date(Date.now() + 30 * 60 * 1000).toISOString();

  const payload = {
    locale: 'es_CL',
    auth: buildGetnetAuth(config.login, config.secretKey),
    buyer: {
      document: params.buyer.rut.replace(/\./g, ''),
      documentType: 'CLRUT',
      name: sanitizeGetnetText(params.buyer.name).slice(0, 60),
      surname: sanitizeGetnetText(params.buyer.surname).slice(0, 60),
      email: params.buyer.email,
      mobile: params.buyer.phone.replace(/[^\d+]/g, '').slice(0, 20),
      address: {
        street: sanitizeGetnetText(params.buyer.address).slice(0, 100),
        city: sanitizeGetnetText(params.buyer.commune).slice(0, 50),
        state: sanitizeGetnetText(params.buyer.region).slice(0, 50),
        country: 'CL',
      },
    },
    payment: {
      reference: sanitizeGetnetText(params.reference).slice(0, 32),
      description: sanitizeGetnetText(params.description).slice(0, 250),
      amount: {
        currency: 'CLP',
        total: Math.trunc(params.totalClp),
      },
      allowPartial: false,
    },
    expiration,
    returnUrl: params.returnUrl,
    cancelUrl: params.cancelUrl,
    ipAddress: params.ipAddress,
    userAgent: sanitizeGetnetText(params.userAgent).slice(0, 200) || 'CarmenIbanezWeb/1.0',
  };

  const response = await fetch(`${config.baseUrl}/api/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    cache: 'no-store',
  });

  const data = await response.json().catch(() => null);
  const statusObj = data?.status;

  if (!response.ok || statusObj?.status !== 'OK' || !data?.requestId || !data?.processUrl) {
    const errMsg = statusObj?.message || `Error HTTP ${response.status} al crear sesión en Getnet.`;
    throw new Error(errMsg);
  }

  if (!isApprovedGetnetProcessUrl(data.processUrl)) {
    throw new Error('La URL de pago devuelta por Getnet no pertenece a un dominio oficial.');
  }

  return {
    requestId: Number(data.requestId),
    processUrl: String(data.processUrl),
    statusReason: statusObj?.reason ? String(statusObj.reason) : undefined,
    statusMessage: statusObj?.message ? String(statusObj.message) : undefined,
  };
}

export interface GetnetSessionStatusResult {
  requestId: number;
  rawStatus: string;
  mappedStatus: PedidoPaymentStatus;
  reason: string | null;
  message: string | null;
  authorization: string | null;
  paymentMethod: string | null;
}

export function mapGetnetStatus(rawStatus?: string | null): PedidoPaymentStatus {
  const normalized = (rawStatus || '').trim().toUpperCase();
  if (normalized === 'APPROVED') return 'approved';
  if (normalized === 'REJECTED') return 'rejected';
  if (normalized === 'FAILED') return 'rejected';
  if (normalized === 'PENDING') return 'pending';
  return 'pending';
}

export async function getGetnetSessionStatus(
  requestId: number
): Promise<GetnetSessionStatusResult> {
  const config = getGetnetConfig();
  if (!config.login || !config.secretKey) {
    throw new Error('Credenciales GETNET_LOGIN / GETNET_SECRET_KEY no configuradas.');
  }

  const response = await fetch(`${config.baseUrl}/api/session/${Math.trunc(requestId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auth: buildGetnetAuth(config.login, config.secretKey),
    }),
    cache: 'no-store',
  });

  const data = await response.json().catch(() => null);
  const statusObj = data?.status;

  if (!response.ok || !statusObj?.status) {
    throw new Error(`No se pudo consultar el estado de la sesión ${requestId} en Getnet.`);
  }

  const paymentEntry = Array.isArray(data?.payment) ? data.payment[0] : null;
  const rawStatus = String(statusObj.status);

  return {
    requestId: Number(data?.requestId ?? requestId),
    rawStatus,
    mappedStatus: mapGetnetStatus(rawStatus),
    reason: statusObj?.reason ? String(statusObj.reason) : null,
    message: statusObj?.message ? String(statusObj.message) : null,
    authorization: paymentEntry?.authorization ? String(paymentEntry.authorization) : null,
    paymentMethod: paymentEntry?.paymentMethodName
      ? String(paymentEntry.paymentMethodName)
      : paymentEntry?.paymentMethod
        ? String(paymentEntry.paymentMethod)
        : null,
  };
}

function safeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a.toLowerCase(), 'utf8');
  const bufB = Buffer.from(b.toLowerCase(), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifica firma de webhook de notificación de Getnet/Placetopay en tiempo constante:
 * soporta SHA-1 (estándar clásico) o SHA-256 sobre requestId + status + date + secretKey.
 */
export function verifyGetnetWebhookSignature(params: {
  requestId: number | string;
  status: string;
  date: string;
  signature: string;
}): boolean {
  const { secretKey } = getGetnetConfig();
  if (!secretKey || !params.signature) return false;

  const base = `${params.requestId}${params.status}${params.date}${secretKey}`;
  const sha1Hex = crypto.createHash('sha1').update(base).digest('hex');
  const sha256Hex = crypto.createHash('sha256').update(base).digest('hex');

  return safeHexEqual(params.signature, sha1Hex) || safeHexEqual(params.signature, sha256Hex);
}
