import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient, isAdminUser } from '@/lib/supabase/server-auth';

const loginSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido').max(254),
  password: z.string().min(6, 'Contraseña inválida').max(128),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Ingresa un correo y contraseña válidos.' },
        { status: 400 }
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
        { status: 401 }
      );
    }

    if (!isAdminUser(data.user)) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { success: false, error: 'Esta cuenta no tiene permisos de administración.' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      user: { email: data.user.email },
    });
  } catch (err) {
    console.error('[AdminLogin] Error en autenticación:', err);
    return NextResponse.json(
      { success: false, error: 'No fue posible iniciar sesión en este momento.' },
      { status: 500 }
    );
  }
}
