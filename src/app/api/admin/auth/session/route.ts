import { NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/supabase/server-auth';

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.authorized) {
    return NextResponse.json(
      { authenticated: false },
      { status: auth.status }
    );
  }

  return NextResponse.json({
    authenticated: true,
    user: { email: auth.user.email },
  });
}
