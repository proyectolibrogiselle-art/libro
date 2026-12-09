import { z } from 'zod';
import { required } from './helpers';
import { optionalSafeHttpUrlField, optionalSafeImageField } from './url';

export const eventSchema = z.object({
  title: z.string().trim().min(3, 'El título del evento debe tener al menos 3 caracteres').max(255),
  description: z.string().trim().min(5, 'La descripción es obligatoria'),
  event_date: z.string(required('La fecha del evento es obligatoria')),
  location: z.string().trim().min(2, 'La ubicación es obligatoria'),
  registration_url: optionalSafeHttpUrlField('URL de registro inválida (debe iniciar con https:// o http://)'),
  image_url: optionalSafeImageField('URL o ruta de imagen de evento inválida'),
});

export const updateEventSchema = eventSchema.partial().extend({
  id: z.uuid('ID inválido'),
});

export type EventInput = z.infer<typeof eventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
