import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server-auth';

export async function POST() {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[AdminLogout] Error cerrando sesión:', err);
    return NextResponse.json({ success: true });
  }
}
