/**
 * Allowlist estricta de videos por enlace (sin subida de archivos).
 * - Instagram: https://www.instagram.com/(reel|p)/<id>/
 * - YouTube:   youtube.com/watch?v=<id>, youtu.be/<id>, youtube.com/shorts/<id>
 * Normaliza la URL (elimina parámetros de rastreo, fragmentos y variantes de host).
 * Módulo puro: se usa tanto en el servidor (Zod) como en el cliente (render del iframe).
 */

export type VideoProvider = 'instagram' | 'youtube';

export interface ParsedVideo {
  provider: VideoProvider;
  id: string;
  /** URL canónica a guardar en BD. */
  canonicalUrl: string;
  /** URL de incrustación (iframe). */
  embedUrl: string;
  /** Proporción vertical (reels / shorts). */
  vertical: boolean;
}

const IG_ID = /^[A-Za-z0-9_-]{5,32}$/;
const YT_ID = /^[A-Za-z0-9_-]{11}$/;
const IG_HOSTS = new Set(['www.instagram.com', 'instagram.com']);
const YT_HOSTS = new Set(['www.youtube.com', 'youtube.com', 'm.youtube.com']);

export function parseVideoUrl(raw?: string | null): ParsedVideo | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  const host = url.hostname.toLowerCase();
  const segments = url.pathname.split('/').filter(Boolean);

  if (IG_HOSTS.has(host)) {
    const [kind, id, ...extra] = segments;
    if ((kind === 'reel' || kind === 'p') && id && IG_ID.test(id) && (extra.length === 0 || (extra.length === 1 && extra[0] === 'embed'))) {
      return {
        provider: 'instagram',
        id,
        canonicalUrl: `https://www.instagram.com/${kind}/${id}/`,
        embedUrl: `https://www.instagram.com/${kind}/${id}/embed`,
        vertical: kind === 'reel',
      };
    }
    return null;
  }

  let ytId: string | null = null;
  let shorts = false;
  if (host === 'youtu.be') {
    if (segments.length === 1) ytId = segments[0];
  } else if (YT_HOSTS.has(host)) {
    if (segments.length === 1 && segments[0] === 'watch') ytId = url.searchParams.get('v');
    else if (segments.length === 2 && segments[0] === 'shorts') {
      ytId = segments[1];
      shorts = true;
    }
  }
  if (ytId && YT_ID.test(ytId)) {
    return {
      provider: 'youtube',
      id: ytId,
      canonicalUrl: shorts
        ? `https://www.youtube.com/shorts/${ytId}`
        : `https://www.youtube.com/watch?v=${ytId}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}`,
      vertical: shorts,
    };
  }
  return null;
}
