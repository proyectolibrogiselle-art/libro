import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient, requireAdminUser } from '@/lib/supabase/server-auth';

const passwordUpdateSchema = z.object({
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
      { status: auth.status }
    );
  }

  try {
    const body = await req.json().catch(() => null);
    const parsed = passwordUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Contraseña no válida.',
        },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.updateUser({
      password: parsed.data.newPassword,
    });

    if (error) {
      console.error('[AdminPassword] Error actualizando contraseña:', error.message);
      return NextResponse.json(
        { success: false, error: 'No fue posible actualizar la contraseña.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Contraseña actualizada correctamente.',
    });
  } catch (err) {
    console.error('[AdminPassword] Excepción:', err);
    return NextResponse.json(
      { success: false, error: 'Error interno al actualizar la contraseña.' },
      { status: 500 }
    );
  }
}
