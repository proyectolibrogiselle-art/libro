import { z } from 'zod';
import { optionalSafeHttpUrlField } from './url';

export const BOOK_CLUB_STATUSES = ['active', 'completed', 'upcoming', 'archived'] as const;

export const bookClubSchema = z.object({
  book_id: z.uuid('ID de libro inválido').nullable().optional().or(z.literal('')),
  name: z.string().trim().min(3, 'El nombre debe tener al menos 3 caracteres').max(255),
  description: z.string().trim().min(5, 'La descripción es obligatoria'),
  status: z.enum(BOOK_CLUB_STATUSES, { error: 'Estado inválido' }).default('active'),
  external_link: optionalSafeHttpUrlField('Enlace externo inválido (debe iniciar con https:// o http://)'),
});

// Zod 4 aplica defaults dentro de opcionales: sin esto una edición parcial reseteaba status a 'active'.
export const updateBookClubSchema = bookClubSchema.partial().extend({
  status: bookClubSchema.shape.status.unwrap().optional(),
  id: z.uuid('ID inválido'),
});

export type BookClubInput = z.infer<typeof bookClubSchema>;
export type UpdateBookClubInput = z.infer<typeof updateBookClubSchema>;
