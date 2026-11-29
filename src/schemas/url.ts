import { z } from 'zod';

/** Verifica en tiempo de ejecución que una URL externa use exclusivamente http(s):// */
export function isSafeHttpUrl(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Verifica URL http(s):// o ruta local segura que comience con una sola barra '/' */
export function isSafeImageLocation(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  return isSafeHttpUrl(trimmed);
}

export function safeHttpUrlField(errorMessage: string) {
  return z
    .string()
    .trim()
    .refine((val) => isSafeHttpUrl(val), { message: errorMessage });
}

export function optionalSafeHttpUrlField(errorMessage: string) {
  return z
    .string()
    .trim()
    .refine((val) => !val || isSafeHttpUrl(val), { message: errorMessage })
    .nullable()
    .optional()
    .or(z.literal(''));
}

export function requiredSafeImageField(errorMessage: string) {
  return z
    .string()
    .trim()
    .refine((val) => isSafeImageLocation(val), { message: errorMessage });
}

export function optionalSafeImageField(errorMessage: string) {
  return z
    .string()
    .trim()
    .refine((val) => !val || isSafeImageLocation(val), { message: errorMessage })
    .nullable()
    .optional()
    .or(z.literal(''));
}
