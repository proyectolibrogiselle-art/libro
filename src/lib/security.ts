import crypto from 'crypto';
import net from 'net';
import { NextRequest } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';

export const NO_STORE_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store, private, max-age=0',
};

const ALLOWED_TURNSTILE_HOSTNAMES = new Set([
  'carmenibanez.cl',
  'www.carmenibanez.cl',
  // localhost solo se acepta fuera de producción
  ...(process.env.NODE_ENV === 'production' ? [] : ['localhost', '127.0.0.1']),
]);

/**
 * Extrae y valida la IP cliente priorizando cabeceras fijadas por Vercel/proxy.
 */
export function resolveClientIp(req: NextRequest): string {
  const candidates = [
    req.headers.get('x-real-ip')?.trim(),
    req.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim(),
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim(),
  ];

  for (const candidate of candidates) {
    if (candidate && net.isIP(candidate) !== 0) {
      return candidate;
    }
  }

  return '127.0.0.1';
}

/**
 * Lee y parsea JSON acotando tamaño máximo de bytes para evitar DoS/agotamiento de memoria.
 */
export async function readBoundedJson(
  req: NextRequest,
  maxBytes = 16384
): Promise<{ ok: true; data: unknown } | { ok: false; status: 400 | 413; error: string }> {
  let raw = '';
  try {
    raw = await req.text();
  } catch {
    return { ok: false, status: 400, error: 'Cuerpo de solicitud inválido.' };
  }

  if (Buffer.byteLength(raw, 'utf8') > maxBytes) {
    return { ok: false, status: 413, error: 'La solicitud excede el tamaño máximo permitido.' };
  }

  if (!raw.trim()) {
    return { ok: false, status: 400, error: 'Cuerpo de solicitud vacío.' };
  }

  try {
    return { ok: true, data: JSON.parse(raw) };
  } catch {
    return { ok: false, status: 400, error: 'Formato JSON inválido.' };
  }
}

/**
 * Verifica rate limit atómico en Supabase por HMAC-SHA256 de IP y namespace.
 */
export async function checkRateLimit(
  req: NextRequest,
  namespace: string,
  maxAttempts: number,
  windowHours: number
): Promise<{ allowed: boolean; status?: 429 | 503; error?: string }> {
  const isProd = process.env.NODE_ENV === 'production';
  const hmacSecret =
    process.env.CONTACT_RATE_LIMIT_SECRET ||
    process.env.TURNSTILE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    (!isProd ? 'carmenibanez-dev-rate-limit-salt' : '');

  if (!hmacSecret) {
    return {
      allowed: false,
      status: 503,
      error: 'Configuración de seguridad temporalmente incompleta.',
    };
  }

  const clientIp = resolveClientIp(req);
  const ipHash = crypto
    .createHmac('sha256', hmacSecret)
    .update(`${namespace}:${clientIp}`)
    .digest('hex');

  try {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin.rpc('check_and_consume_contact_rate_limit', {
      p_ip_hash: ipHash,
      p_max_attempts: maxAttempts,
      p_window_hours: windowHours,
    });

    if (error) {
      if (isProd) {
        return {
          allowed: false,
          status: 503,
          error: 'No fue posible validar el control de seguridad en este momento.',
        };
      }
      console.warn(`[Security] Rate limit no disponible en dev (${namespace}):`, error.message);
      return { allowed: true };
    }

    const result = data as { allowed?: boolean } | null;
    if (result && result.allowed === false) {
      return {
        allowed: false,
        status: 429,
        error: 'Has realizado demasiados intentos. Por favor espera unos minutos antes de reintentar.',
      };
    }

    return { allowed: true };
  } catch (err) {
    if (isProd) {
      console.error(`[Security] Excepción rate limit (${namespace}):`, err);
      return {
        allowed: false,
        status: 503,
        error: 'Control de seguridad temporalmente no disponible.',
      };
    }
    return { allowed: true };
  }
}

/**
 * Valida token Cloudflare Turnstile contra Siteverify con política fail-closed en producción.
 */
export async function verifyTurnstileToken(
  token: string,
  clientIp: string
): Promise<{ ok: true } | { ok: false; status: 403 | 502 | 503; error: string }> {
  const isProd = process.env.NODE_ENV === 'production';
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;

  if (!turnstileSecret) {
    if (isProd) {
      return {
        ok: false,
        status: 503,
        error: 'Verificación anti-bots no disponible temporalmente.',
      };
    }
    return { ok: true };
  }

  if (!token || token.length < 10) {
    return {
      ok: false,
      status: 403,
      error: 'Por favor completa la verificación de seguridad anti-bots antes de continuar.',
    };
  }

  const formData = new FormData();
  formData.append('secret', turnstileSecret);
  formData.append('response', token);
  formData.append('remoteip', clientIp);

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(10000),
    });

    const data = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      hostname?: string;
    };

    if (!data.success) {
      return {
        ok: false,
        status: 403,
        error: 'La verificación de seguridad expiró o falló. Completa el desafío nuevamente.',
      };
    }

    const hostname = (data.hostname || '').toLowerCase();
    if ((isProd && !hostname) || (hostname && !ALLOWED_TURNSTILE_HOSTNAMES.has(hostname))) {
      return {
        ok: false,
        status: 403,
        error: 'El origen de la verificación de seguridad no coincide con carmenibanez.cl.',
      };
    }

    return { ok: true };
  } catch (err) {
    console.error('[Security] Error conectando con Cloudflare Turnstile:', err);
    return {
      ok: false,
      status: 502,
      error: 'No fue posible validar la verificación de seguridad. Intenta nuevamente.',
    };
  }
}
