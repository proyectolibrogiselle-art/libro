import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient, isAdminUser } from '@/lib/supabase/server-auth';
import { checkRateLimit, NO_STORE_HEADERS, readBoundedJson } from '@/lib/security';

const loginSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido').max(254),
  password: z.string().min(6, 'Contraseña inválida').max(128),
});

export async function POST(req: NextRequest) {
  try {
    const rate = await checkRateLimit(req, 'admin-login', 5, 1);
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: rate.error },
        { status: rate.status || 429, headers: NO_STORE_HEADERS }
      );
    }

    const bounded = await readBoundedJson(req, 4096);
    if (!bounded.ok) {
      return NextResponse.json(
        { success: false, error: bounded.error },
        { status: bounded.status, headers: NO_STORE_HEADERS }
      );
    }

    const parsed = loginSchema.safeParse(bounded.data);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Ingresa un correo y contraseña válidos.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { success: false, error: 'Credenciales de acceso incorrectas.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    if (!isAdminUser(data.user)) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { success: false, error: 'Esta cuenta no tiene permisos de administración.' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        user: { email: data.user.email },
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error('[AdminLogin] Error en autenticación:', err);
    return NextResponse.json(
      { success: false, error: 'No fue posible iniciar sesión en este momento.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
