import { z, type core } from 'zod';

// Mensajes genéricos de Zod en español (también si el schema se usa en el cliente).
z.config(z.locales.es());

/**
 * Equivalente de `required_error` de Zod 3: personaliza el mensaje solo cuando el campo
 * no viene (undefined). Para otros tipos inválidos se conserva el mensaje por defecto.
 */
export function required(message: string) {
  return {
    error: (issue: core.$ZodRawIssue) => (issue.input === undefined ? message : undefined),
  };
}
