import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { required } from '@/schemas/helpers';
import { createSupabaseServerClient, requireAdminUser } from '@/lib/supabase/server-auth';
import { checkRateLimit, NO_STORE_HEADERS, readBoundedJson } from '@/lib/security';

const passwordUpdateSchema = z.object({
  currentPassword: z
    .string(required('Debes ingresar tu contraseña actual'))
    .min(6, 'Contraseña actual inválida')
    .max(128, 'Contraseña actual inválida'),
  newPassword: z
    .string()
    .min(12, 'La nueva contraseña debe tener al menos 12 caracteres')
    .max(128, 'La contraseña no puede superar 128 caracteres'),
});

export async function POST(req: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: auth.error },
      { status: auth.status, headers: NO_STORE_HEADERS }
    );
  }

  const rate = await checkRateLimit(req, 'admin-password', 5, 1);
  if (!rate.allowed) {
    return NextResponse.json(
      { success: false, error: rate.error },
      { status: rate.status || 429, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const bounded = await readBoundedJson(req, 4096);
    if (!bounded.ok) {
      return NextResponse.json(
        { success: false, error: bounded.error },
        { status: bounded.status, headers: NO_STORE_HEADERS }
      );
    }

    const parsed = passwordUpdateSchema.safeParse(bounded.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Contraseña no válida.',
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (parsed.data.currentPassword === parsed.data.newPassword) {
      return NextResponse.json(
        {
          success: false,
          error: 'La nueva contraseña debe ser distinta a la actual.',
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const supabase = await createSupabaseServerClient();

    // Verificar contraseña actual antes de autorizar el cambio
    const { error: verifyErr } = await supabase.auth.signInWithPassword({
      email: auth.user.email || '',
      password: parsed.data.currentPassword,
    });

    if (verifyErr) {
      return NextResponse.json(
        { success: false, error: 'La contraseña actual ingresada es incorrecta.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const { error } = await supabase.auth.updateUser({
      password: parsed.data.newPassword,
    });

    if (error) {
      console.error('[AdminPassword] Error actualizando contraseña:', error.message);
      return NextResponse.json(
        { success: false, error: 'No fue posible actualizar la contraseña.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Contraseña actualizada correctamente.',
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error('[AdminPassword] Excepción:', err);
    return NextResponse.json(
      { success: false, error: 'Error interno al actualizar la contraseña.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
