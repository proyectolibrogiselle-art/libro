-- ==============================================================================
-- ENDURECIMIENTO DE SEGURIDAD EN SUPABASE (2026-11-28)
-- 1. Fijar search_path en public.handle_updated_at() (resuelve warning de db advisors)
-- 2. Limpieza de registros expirados en public.contact_rate_limits (>48h)
-- ==============================================================================

ALTER FUNCTION public.handle_updated_at() SET search_path = public;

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
