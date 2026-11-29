import { cookies } from 'next/headers';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { User } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';

/**
 * Crea un cliente Supabase en servidor respaldado por cookies HttpOnly de sesión.
 */
export async function createSupabaseServerClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Faltan credenciales públicas de Supabase en el servidor.');
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, {
              ...options,
              httpOnly: true,
              sameSite: 'lax',
              secure: process.env.NODE_ENV === 'production',
            });
          });
        } catch {
          // En Server Components de solo lectura Next.js no permite mutar cookies
        }
      },
    },
  });
}

/**
 * Verifica que el usuario autenticado tenga rol editorial administrador explícito
 * en app_metadata (no editable desde el cliente) y coincida con ADMIN_EMAIL si está configurado.
 */
export function isAdminUser(user: User | null): user is User {
  if (!user) return false;
  if (user.app_metadata?.role !== 'admin') return false;

  const allowedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (allowedEmail && user.email?.toLowerCase() !== allowedEmail) {
    return false;
  }

  return true;
}

/**
 * Exige una sesión verificada contra el servidor de Supabase Auth.
 */
export async function requireAdminUser(): Promise<
  | { authorized: true; user: User }
  | { authorized: false; status: 401 | 403; error: string }
> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return {
        authorized: false,
        status: 401,
        error: 'Sesión no iniciada o expirada.',
      };
    }

    if (!isAdminUser(user)) {
      return {
        authorized: false,
        status: 403,
        error: 'Cuenta sin permisos editoriales de administración.',
      };
    }

    return { authorized: true, user };
  } catch (err) {
    console.error('[ServerAuth] Error verificando sesión administrativa:', err);
    return {
      authorized: false,
      status: 401,
      error: 'No fue posible verificar la sesión.',
    };
  }
}
