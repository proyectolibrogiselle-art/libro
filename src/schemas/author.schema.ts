import { z } from 'zod';
import { optionalSafeHttpUrlField, optionalSafeImageField } from './url';

export const authorSchema = z.object({
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(255),
  bio_short: z.string().trim().max(500, 'La biografía corta no puede superar 500 caracteres').nullable().optional(),
  bio_long: z.string().trim().nullable().optional(),
  profile_image_url: optionalSafeImageField('URL o ruta de imagen inválida'),
  twitter_url: optionalSafeHttpUrlField('URL de Twitter/X inválida (debe iniciar con https:// o http://)'),
  instagram_url: optionalSafeHttpUrlField('URL de Instagram inválida (debe iniciar con https:// o http://)'),
  facebook_url: optionalSafeHttpUrlField('URL de Facebook inválida (debe iniciar con https:// o http://)'),
});

export const updateAuthorSchema = authorSchema.partial().extend({
  id: z.string().uuid('ID inválido'),
});

export type AuthorInput = z.infer<typeof authorSchema>;
export type UpdateAuthorInput = z.infer<typeof updateAuthorSchema>;
