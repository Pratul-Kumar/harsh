import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { isSupabaseAdminConfigured, isSupabaseConfigured } from '@/lib/supabase/config';

const DEMO_COOKIE = 'lumisole_admin_demo';

export async function POST(request: Request) {
  if (isSupabaseConfigured() && isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: 'Demo admin login is disabled when Supabase is configured.' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const login = String(body.login ?? '').trim();
    const password = String(body.password ?? '');

    if (login !== 'test@12' || password !== 'test@12') {
      return NextResponse.json(
        { error: 'Invalid admin credentials.' },
        { status: 401 }
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(DEMO_COOKIE, '1', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 8, // 8 hours
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_COOKIE);
  return NextResponse.json({ ok: true });
}
