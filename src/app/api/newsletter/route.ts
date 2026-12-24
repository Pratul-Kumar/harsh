import { NextResponse } from 'next/server';
import { newsletterSchema } from '@/lib/validations/schemas';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { addDemoNewsletterEmail } from '@/data/store';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = newsletterSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid email address' },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const admin = createAdminSupabaseClient();

    if (admin) {
      const { error } = await admin
        .from('newsletter_subscribers')
        .upsert({ email }, { onConflict: 'email' });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({
        message: 'Thank you for joining the LUMISOLE dispatch.',
      });
    }

    addDemoNewsletterEmail(email);
    return NextResponse.json({
      message: 'Subscribed in demonstration mode (configure Supabase for persistent storage).',
    });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
