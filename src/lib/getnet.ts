import crypto from 'crypto';
import type { PedidoPaymentStatus } from '@/types/database.types';

export type GetnetEnvironment = 'test' | 'production';

export interface GetnetConfig {
  env: GetnetEnvironment;
  envAllowed: boolean;
  baseUrl: string;
  login: string;
  secretKey: string;
}

const TEST_BASE_URL = 'https://checkout.test.getnet.cl';
const PROD_BASE_URL = 'https://checkout.getnet.cl';

/**
 * Obtiene la configuración activa de Getnet Chile.
 * En producción exige GETNET_ENV=production a menos que ALLOW_GETNET_TEST_IN_PROD=true.
 */
export function getGetnetConfig(): GetnetConfig {
  const rawEnv = process.env.GETNET_ENV?.trim().toLowerCase() || '';
  const isProdNode = process.env.NODE_ENV === 'production';
  const allowTestInProd = process.env.ALLOW_GETNET_TEST_IN_PROD === 'true';

  const env: GetnetEnvironment = rawEnv === 'production' ? 'production' : 'test';
  const envAllowed = !isProdNode || rawEnv === 'production' || allowTestInProd;

  const login = process.env.GETNET_LOGIN?.trim() || '';
  const secretKey = process.env.GETNET_SECRET_KEY?.trim() || '';

  const fallbackBaseUrl = env === 'production' ? PROD_BASE_URL : TEST_BASE_URL;
  let baseUrl = fallbackBaseUrl;

  const configuredBaseUrl = process.env.GETNET_BASE_URL?.trim();
  if (configuredBaseUrl) {
    try {
      const parsed = new URL(configuredBaseUrl);
      if (parsed.origin === fallbackBaseUrl) {
        baseUrl = parsed.origin;
      }
    } catch {
      // Ignorar URL inválida y conservar origen oficial del entorno
    }
  }

  return { env, envAllowed, baseUrl, login, secretKey };
}

export function isGetnetConfigured(): boolean {
  const { envAllowed, login, secretKey } = getGetnetConfig();
  return Boolean(envAllowed && login && secretKey);
}

/**
 * El webhook solo necesita credenciales para verificar la firma y consultar el estado.
 * No depende de envAllowed: así Getnet puede validar la URL de notificación mientras
 * el comercio sigue con credenciales de prueba. No abre compras: crear pedidos sigue
 * exigiendo isGetnetConfigured(), y solo se actualizan pedidos ya existentes con firma válida.
 */
export function isGetnetWebhookReady(): boolean {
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

/**
 * Valida estrictamente que la URL de redirección coincida con el origen oficial del entorno activo.
 */
export function isApprovedGetnetProcessUrl(rawUrl?: string | null): boolean {
  if (!rawUrl) return false;
  const { envAllowed, baseUrl } = getGetnetConfig();
  if (!envAllowed) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.origin === baseUrl && parsed.protocol === 'https:';
  } catch {
    return false;
  }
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
  if (!config.envAllowed || !config.login || !config.secretKey) {
    throw new Error('Pasarela Getnet no habilitada para el entorno actual.');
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
    signal: AbortSignal.timeout(15000),
  });

  const data = await response.json().catch(() => null);
  const statusObj = data?.status;

  if (!response.ok || statusObj?.status !== 'OK' || !data?.requestId || !data?.processUrl) {
    const errMsg = statusObj?.message || `Error HTTP ${response.status} al crear sesión en Getnet.`;
    throw new Error(errMsg);
  }

  if (!isApprovedGetnetProcessUrl(data.processUrl)) {
    throw new Error('La URL de pago devuelta por Getnet no pertenece al dominio oficial activo.');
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
  reference: string | null;
  rawStatus: string;
  mappedStatus: PedidoPaymentStatus;
  isPartial: boolean;
  hasApprovedPayment: boolean;
  paidTotal: number;
  paidCurrency: string;
  reason: string | null;
  message: string | null;
  authorization: string | null;
  paymentMethod: string | null;
}

export function mapGetnetStatus(rawStatus?: string | null): PedidoPaymentStatus {
  const normalized = (rawStatus || '').trim().toUpperCase();
  if (normalized === 'APPROVED') return 'approved';
  if (normalized === 'REJECTED' || normalized === 'FAILED') return 'rejected';
  return 'pending';
}

/**
 * Verifica que el pago aprobado reportado por Getnet coincida exactamente
 * con la referencia, moneda CLP y monto total CLP del pedido local (C1).
 */
export function isVerifiedApprovedPayment(
  remote: GetnetSessionStatusResult,
  expectedOrderNumber: string,
  expectedTotalClp: number
): boolean {
  return (
    remote.mappedStatus === 'approved' &&
    !remote.isPartial &&
    remote.hasApprovedPayment &&
    remote.reference === expectedOrderNumber &&
    remote.paidCurrency === 'CLP' &&
    Number.isFinite(remote.paidTotal) &&
    remote.paidTotal === expectedTotalClp
  );
}

export async function getGetnetSessionStatus(
  requestId: number
): Promise<GetnetSessionStatusResult> {
  const config = getGetnetConfig();
  // Consulta de solo lectura: basta con credenciales (la usa el webhook aunque el entorno aún sea de prueba).
  if (!config.login || !config.secretKey) {
    throw new Error('Pasarela Getnet no habilitada para el entorno actual.');
  }

  const response = await fetch(`${config.baseUrl}/api/session/${Math.trunc(requestId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auth: buildGetnetAuth(config.login, config.secretKey),
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });

  const data = await response.json().catch(() => null);
  const statusObj = data?.status;

  if (!response.ok || !statusObj?.status) {
    throw new Error(`No se pudo consultar el estado de la sesión ${requestId} en Getnet.`);
  }

  const payments = Array.isArray(data?.payment) ? data.payment : [];
  const approvedPayment = payments.find(
    (p: any) => String(p?.status?.status || '').toUpperCase() === 'APPROVED'
  );
  const primaryPayment = approvedPayment || payments[0] || null;
  const rawStatus = String(statusObj.status);
  const isPartial = rawStatus.trim().toUpperCase() === 'APPROVED_PARTIAL';

  let mappedStatus = mapGetnetStatus(rawStatus);
  let reason = statusObj?.reason ? String(statusObj.reason) : null;
  let message = statusObj?.message ? String(statusObj.message) : null;

  // Cuando la sesión Getnet sigue PENDING (30 min activos) pero el intento de tarjeta fue rechazado o falló,
  // reflejar ese rechazo en la tienda mientras no exista un pago aprobado.
  if (mappedStatus === 'pending' && !approvedPayment && primaryPayment) {
    const attemptStatus = String(primaryPayment?.status?.status || '').trim().toUpperCase();
    if (attemptStatus === 'REJECTED' || attemptStatus === 'FAILED') {
      mappedStatus = 'rejected';
      if (primaryPayment?.status?.reason) {
        reason = String(primaryPayment.status.reason);
      }
      if (primaryPayment?.status?.message) {
        message = String(primaryPayment.status.message);
      }
    }
  }

  const paidTotalRaw =
    approvedPayment?.amount?.to?.total ?? approvedPayment?.amount?.from?.total ?? 0;
  const paidCurrencyRaw =
    approvedPayment?.amount?.to?.currency ?? approvedPayment?.amount?.from?.currency ?? '';

  return {
    requestId: Number(data?.requestId ?? requestId),
    reference: data?.request?.payment?.reference
      ? String(data.request.payment.reference)
      : null,
    rawStatus,
    mappedStatus,
    isPartial,
    hasApprovedPayment: Boolean(approvedPayment),
    paidTotal: Number(paidTotalRaw),
    paidCurrency: String(paidCurrencyRaw).trim().toUpperCase(),
    reason,
    message,
    authorization: primaryPayment?.authorization ? String(primaryPayment.authorization) : null,
    paymentMethod: primaryPayment?.paymentMethodName
      ? String(primaryPayment.paymentMethodName)
      : primaryPayment?.paymentMethod
        ? String(primaryPayment.paymentMethod)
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

  // Placetopay/Getnet puede anteponer el algoritmo ("sha256:<hex>" / "sha1:<hex>").
  const raw = params.signature.trim();
  const match = /^(sha1|sha256):(.+)$/i.exec(raw);
  if (match) {
    const algo = match[1].toLowerCase();
    return safeHexEqual(match[2], algo === 'sha256' ? sha256Hex : sha1Hex);
  }
  return safeHexEqual(raw, sha1Hex) || safeHexEqual(raw, sha256Hex);
}
