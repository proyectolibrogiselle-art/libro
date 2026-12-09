-- ==============================================================================
-- AUDITORÍA 2026-12-09 — Restaurar rate limit + mínimo privilegio (idempotente)
--
-- 1. CRÍTICO: en producción NO existen public.contact_rate_limits ni
--    public.check_and_consume_contact_rate_limit(). Como checkRateLimit() es
--    fail-closed, hoy responden 503: /api/checkout/create, /api/checkout/status,
--    /api/admin/auth/login, /api/admin/auth/password y /api/contact.
-- 2. Defensa en profundidad: quitar a anon/authenticated los privilegios de
--    escritura de tabla en contenidos públicos (hoy solo los frena RLS).
-- 3. Buckets de Storage: límite de tamaño y tipos MIME (la subida va solo por
--    service_role desde /api/upload, que ya valida 5 MB y magic bytes).
--
-- Aplicar SOLO este archivo (el historial remoto de migraciones está vacío,
-- NO usar `supabase db push`):
--   npx supabase db query --remote -f supabase/migrations/20261209000000_restore_rate_limit_and_least_privilege.sql
-- ==============================================================================

-- 1. TABLA DE RATE LIMIT --------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.contact_rate_limits (
    ip_hash          VARCHAR(64) PRIMARY KEY,
    attempt_count    INT         NOT NULL DEFAULT 1,
    first_attempt_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    last_attempt_at  TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_contact_rate_limits_first_attempt
    ON public.contact_rate_limits (first_attempt_at);

ALTER TABLE public.contact_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.contact_rate_limits FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.contact_rate_limits TO service_role;

DROP POLICY IF EXISTS "Deny all public access to contact rate limits" ON public.contact_rate_limits;
CREATE POLICY "Deny all public access to contact rate limits"
    ON public.contact_rate_limits
    FOR ALL
    TO anon, authenticated
    USING (false)
    WITH CHECK (false);

DROP POLICY IF EXISTS "Service role access only for contact rate limits" ON public.contact_rate_limits;
CREATE POLICY "Service role access only for contact rate limits"
    ON public.contact_rate_limits
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- 2. FUNCIÓN ATÓMICA DE CONSULTA E INCREMENTO ----------------------------------
CREATE OR REPLACE FUNCTION public.check_and_consume_contact_rate_limit(
    p_ip_hash VARCHAR(64),
    p_max_attempts INT DEFAULT 2,
    p_window_hours INT DEFAULT 24
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_record RECORD;
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
    v_window_interval INTERVAL;
    v_reset_at TIMESTAMPTZ;
BEGIN
    IF p_ip_hash IS NULL OR length(p_ip_hash) <> 64
       OR p_max_attempts IS NULL OR p_max_attempts < 1 OR p_max_attempts > 1000
       OR p_window_hours IS NULL OR p_window_hours < 1 OR p_window_hours > 168 THEN
        RAISE EXCEPTION 'invalid rate limit arguments';
    END IF;

    v_window_interval := make_interval(hours => p_window_hours);

    -- Inserción atómica de la primera solicitud (sin carrera entre dos INSERT)
    INSERT INTO public.contact_rate_limits (ip_hash, attempt_count, first_attempt_at, last_attempt_at)
    VALUES (p_ip_hash, 1, v_now, v_now)
    ON CONFLICT (ip_hash) DO NOTHING;

    IF FOUND THEN
        RETURN jsonb_build_object(
            'allowed', TRUE,
            'attempts', 1,
            'remaining', p_max_attempts - 1,
            'reset_at', v_now + v_window_interval
        );
    END IF;

    SELECT * INTO v_record
    FROM public.contact_rate_limits
    WHERE ip_hash = p_ip_hash
    FOR UPDATE;

    IF (v_now - v_record.first_attempt_at) >= v_window_interval THEN
        UPDATE public.contact_rate_limits
        SET attempt_count = 1, first_attempt_at = v_now, last_attempt_at = v_now
        WHERE ip_hash = p_ip_hash;

        RETURN jsonb_build_object(
            'allowed', TRUE,
            'attempts', 1,
            'remaining', p_max_attempts - 1,
            'reset_at', v_now + v_window_interval
        );
    END IF;

    v_reset_at := v_record.first_attempt_at + v_window_interval;

    IF v_record.attempt_count < p_max_attempts THEN
        UPDATE public.contact_rate_limits
        SET attempt_count = v_record.attempt_count + 1, last_attempt_at = v_now
        WHERE ip_hash = p_ip_hash;

        RETURN jsonb_build_object(
            'allowed', TRUE,
            'attempts', v_record.attempt_count + 1,
            'remaining', p_max_attempts - (v_record.attempt_count + 1),
            'reset_at', v_reset_at
        );
    END IF;

    UPDATE public.contact_rate_limits
    SET last_attempt_at = v_now
    WHERE ip_hash = p_ip_hash;

    RETURN jsonb_build_object(
        'allowed', FALSE,
        'attempts', v_record.attempt_count,
        'remaining', 0,
        'reset_at', v_reset_at
    );
END;
$$;

REVOKE ALL ON FUNCTION public.check_and_consume_contact_rate_limit(VARCHAR, INT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_consume_contact_rate_limit(VARCHAR, INT, INT) TO service_role;

-- Limpieza (ya existe en prod; se recrea por si acaso). Ventana máx. usada: 24 h.
CREATE OR REPLACE FUNCTION public.cleanup_expired_contact_rate_limits()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted integer := 0;
BEGIN
  DELETE FROM public.contact_rate_limits
  WHERE first_attempt_at < NOW() - INTERVAL '48 hours';
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

REVOKE ALL ON FUNCTION public.cleanup_expired_contact_rate_limits() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_contact_rate_limits() TO service_role;

-- 3. MÍNIMO PRIVILEGIO EN TABLAS DE CONTENIDO -----------------------------------
-- El sitio público solo lee (SELECT con RLS); toda escritura va por service_role.
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['books', 'autores', 'noticias', 'eventos', 'galeria', 'club_lectura'] LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format('REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.%I FROM anon, authenticated', t);
      EXECUTE format('GRANT SELECT ON TABLE public.%I TO anon, authenticated', t);
    END IF;
  END LOOP;
END $$;

-- Pedidos: sin acceso alguno para anon/authenticated (reafirmar).
REVOKE ALL ON TABLE public.pedidos FROM PUBLIC, anon, authenticated;

-- 4. STORAGE: límites de tamaño y tipo en buckets públicos de imágenes ----------
UPDATE storage.buckets
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
WHERE id IN ('autores', 'noticias', 'galeria', 'book-covers');
