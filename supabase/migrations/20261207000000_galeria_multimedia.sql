-- ==============================================================================
-- Galería -> Multimedia: fotos + videos por enlace (Instagram / YouTube)
-- Idempotente. No modifica RLS (lectura pública y service_role ya cubren las columnas nuevas).
-- ==============================================================================

ALTER TABLE public.galeria
    ADD COLUMN IF NOT EXISTS media_type TEXT NOT NULL DEFAULT 'image',
    ADD COLUMN IF NOT EXISTS video_url TEXT;

-- Para videos, image_url es una miniatura opcional.
ALTER TABLE public.galeria ALTER COLUMN image_url DROP NOT NULL;

ALTER TABLE public.galeria DROP CONSTRAINT IF EXISTS chk_galeria_media_type;
ALTER TABLE public.galeria
    ADD CONSTRAINT chk_galeria_media_type CHECK (media_type IN ('image', 'instagram', 'youtube'));

ALTER TABLE public.galeria DROP CONSTRAINT IF EXISTS chk_galeria_media_payload;
ALTER TABLE public.galeria
    ADD CONSTRAINT chk_galeria_media_payload CHECK (
        (media_type = 'image' AND image_url IS NOT NULL)
        OR (media_type IN ('instagram', 'youtube') AND video_url IS NOT NULL)
    );

-- Defensa en profundidad: solo enlaces https de los proveedores permitidos.
ALTER TABLE public.galeria DROP CONSTRAINT IF EXISTS chk_galeria_video_url_allowlist;
ALTER TABLE public.galeria
    ADD CONSTRAINT chk_galeria_video_url_allowlist CHECK (
        video_url IS NULL
        OR video_url ~ '^https://(www\.instagram\.com/(reel|p)/[A-Za-z0-9_-]+/?|(www\.)?youtube\.com/(watch\?v=|shorts/)[A-Za-z0-9_-]{11}|youtu\.be/[A-Za-z0-9_-]{11})$'
    );

CREATE INDEX IF NOT EXISTS idx_galeria_media_type ON public.galeria (media_type);
