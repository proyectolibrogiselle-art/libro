import { z } from 'zod';

/**
 * Next.js ejecuta register() una vez al iniciar el servidor (Node y Edge).
 * Configura los mensajes genéricos de Zod 4 en español para todas las validaciones.
 */
export function register() {
  z.config(z.locales.es());
}
