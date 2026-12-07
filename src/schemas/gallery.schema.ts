import { z } from 'zod';
import { isSafeImageLocation, optionalSafeImageField } from './url';
import { parseVideoUrl } from '@/lib/video-embed';

export const GALLERY_CATEGORIES = ['Inspiración', 'Fanart', 'Eventos'] as const;
export const GALLERY_MEDIA_TYPES = ['image', 'instagram', 'youtube'] as const;

const gallerySchemaBase = z.object({
  title: z.string().trim().min(2, 'El título debe tener al menos 2 caracteres').max(255),
  description: z.string().trim().nullable().optional(),
  media_type: z.enum(GALLERY_MEDIA_TYPES, {
    errorMap: () => ({ message: 'Tipo debe ser: image, instagram o youtube' }),
  }),
  image_url: optionalSafeImageField('URL o ruta de imagen inválida'),
  video_url: z.string().trim().max(500).nullable().optional().or(z.literal('')),
  category: z.enum(GALLERY_CATEGORIES, {
    errorMap: () => ({ message: 'Categoría debe ser: Inspiración, Fanart o Eventos' }),
  }),
});

type MediaFields = {
  media_type?: (typeof GALLERY_MEDIA_TYPES)[number];
  image_url?: string | null;
  video_url?: string | null;
};

/** Reglas cruzadas tipo de medio / URL. En actualizaciones parciales solo valida lo enviado. */
function refineMedia(data: MediaFields, ctx: z.RefinementCtx, partial: boolean) {
  const { media_type, image_url, video_url } = data;
  if (media_type === 'image') {
    if (!partial && !(image_url && isSafeImageLocation(image_url))) {
      ctx.addIssue({ code: 'custom', path: ['image_url'], message: 'URL o ruta de imagen obligatoria para fotos' });
    }
    return;
  }
  if (media_type === 'instagram' || media_type === 'youtube') {
    const parsed = parseVideoUrl(video_url);
    if (!parsed || parsed.provider !== media_type) {
      ctx.addIssue({
        code: 'custom',
        path: ['video_url'],
        message:
          media_type === 'instagram'
            ? 'Enlace de Instagram inválido (https://www.instagram.com/reel/<id>/ o /p/<id>/)'
            : 'Enlace de YouTube inválido (youtube.com/watch?v=, youtu.be/ o youtube.com/shorts/)',
      });
    }
    return;
  }
  if (video_url && !parseVideoUrl(video_url)) {
    ctx.addIssue({ code: 'custom', path: ['video_url'], message: 'Enlace de video no permitido' });
  }
}

/** Normaliza: URL de video canónica, y limpia el campo que no corresponde al tipo. */
function normalizeMedia<T extends MediaFields>(data: T): T {
  const out: T = { ...data };
  if (out.video_url) {
    const parsed = parseVideoUrl(out.video_url);
    if (parsed) out.video_url = parsed.canonicalUrl;
  }
  if (out.media_type === 'image' && out.video_url !== undefined) out.video_url = null;
  if (out.image_url === '') out.image_url = null;
  if (out.video_url === '') out.video_url = null;
  return out;
}

export const gallerySchema = gallerySchemaBase
  .extend({ media_type: gallerySchemaBase.shape.media_type.default('image') })
  .superRefine((data, ctx) => refineMedia(data, ctx, false))
  .transform(normalizeMedia);

export const updateGallerySchema = gallerySchemaBase
  .partial()
  .extend({ id: z.string().uuid('ID inválido') })
  .superRefine((data, ctx) => refineMedia(data, ctx, true))
  .transform(normalizeMedia);

export type GalleryInput = z.infer<typeof gallerySchema>;
export type UpdateGalleryInput = z.infer<typeof updateGallerySchema>;
