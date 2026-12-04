import { NextRequest, NextResponse } from 'next/server';
import { RESERVED_SLUGS, SUBDOMAIN_SLUG_REGEX } from '@/schemas/book.schema';

const RESERVED_SET = new Set<string>(RESERVED_SLUGS);

/**
 * Middleware para Vercel Wildcard DNS, Subdominios Dinámicos y Redirecciones Canónicas SEO.
 */
export const config = {
  matcher: ['/((?!_next/|_static/).*)'],
};

function attachRobotsHeaderIfPrivate(pathname: string, res: NextResponse): NextResponse {
  if (
    pathname === '/zona-editorial-privada-ci' ||
    pathname.startsWith('/zona-editorial-privada-ci/') ||
    pathname === '/checkout' ||
    pathname.startsWith('/checkout/')
  ) {
    res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  }
  return res;
}

export default async function middleware(req: NextRequest) {
  const url = req.nextUrl;

  // Bloqueo de ruta antigua /admin (independiente de extensión)
  if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) {
    return NextResponse.redirect(new URL('/', req.url), 302);
  }

  // Las rutas /api y archivos públicos con extensión pasan directo sin reescritura de subdominio
  if (url.pathname.startsWith('/api/') || /^\/[^/]+\.[a-z0-9]+$/i.test(url.pathname)) {
    return attachRobotsHeaderIfPrivate(url.pathname, NextResponse.next());
  }

  // Redirección canónica 301 para SEO: /subdomains/[slug] -> /[slug] (previene Open Redirect con //)
  if (url.pathname.startsWith('/subdomains/')) {
    const cleanPath = url.pathname.replace(/^\/subdomains/, '');
    const safePath = /^\/[^/\\]/.test(cleanPath) ? cleanPath : '/';
    const target = new URL(safePath, req.nextUrl.origin);
    if (target.origin !== req.nextUrl.origin) {
      return NextResponse.redirect(new URL('/', req.nextUrl.origin), 301);
    }
    return NextResponse.redirect(target, 301);
  }

  const hostname = req.headers.get('host') || '';
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'carmenibanez.cl';

  const currentHost = hostname.split(':')[0].toLowerCase().trim();
  const cleanRootDomain = rootDomain.split(':')[0].toLowerCase().trim();
  const isDev = process.env.NODE_ENV !== 'production';

  // Caso 1: Dominio raíz principal, www o localhost
  if (
    !currentHost ||
    currentHost === cleanRootDomain ||
    currentHost === `www.${cleanRootDomain}` ||
    currentHost === 'localhost' ||
    currentHost === '127.0.0.1'
  ) {
    return attachRobotsHeaderIfPrivate(url.pathname, NextResponse.next());
  }

  // Caso 2: Extracción estricta de subdominio dinámico
  let subdomain = '';
  const rootSuffix = `.${cleanRootDomain}`;

  if (currentHost.endsWith(rootSuffix)) {
    subdomain = currentHost.slice(0, -rootSuffix.length);
  } else if (isDev && currentHost.endsWith('.localhost')) {
    subdomain = currentHost.slice(0, -'.localhost'.length);
  }

  if (!subdomain || !SUBDOMAIN_SLUG_REGEX.test(subdomain) || RESERVED_SET.has(subdomain)) {
    return attachRobotsHeaderIfPrivate(url.pathname, NextResponse.next());
  }

  // Reescribir internamente hacia la ruta dinámica del libro
  const rewriteUrl = new URL(`/${subdomain}${url.pathname}${url.search}`, req.url);
  return NextResponse.rewrite(rewriteUrl);
}
