import { verifyRazorpayWebhookSignature } from '@/lib/payments/razorpay';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { apiError, apiSuccess, logServerError } from '@/lib/utils/api';

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-razorpay-signature');

    if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
      return apiError('Invalid webhook signature.', 400);
    }

    const event = JSON.parse(rawBody);
    const eventType = event?.event as string | undefined;
    const paymentEntity = event?.payload?.payment?.entity;
    const paymentId = paymentEntity?.id as string | undefined;
    const razorpayOrderId = paymentEntity?.order_id as string | undefined;

    const admin = createAdminSupabaseClient();
    if (admin && paymentId) {
      if (eventType === 'payment.captured') {
        const { data: paymentRow } = await admin
          .from('payments')
          .select('order_id, status')
          .eq('provider_payment_id', paymentId)
          .maybeSingle();

        if (paymentRow) {
          if (paymentRow.status !== 'verified') {
            await admin
              .from('payments')
              .update({ status: 'verified' })
              .eq('provider_payment_id', paymentId);
          }
          await admin
            .from('orders')
            .update({ payment_status: 'paid' })
            .eq('id', paymentRow.order_id);
        } else if (razorpayOrderId) {
          await admin
            .from('payments')
            .update({ status: 'verified', provider_payment_id: paymentId })
            .eq('provider_order_id', razorpayOrderId);
        }
      } else if (eventType === 'payment.failed') {
        const { data: paymentRow } = await admin
          .from('payments')
          .select('order_id')
          .eq('provider_payment_id', paymentId)
          .maybeSingle();

        if (paymentRow) {
          await admin
            .from('payments')
            .update({ status: 'failed' })
            .eq('provider_payment_id', paymentId);

          await admin
            .from('orders')
            .update({ payment_status: 'failed' })
            .eq('id', paymentRow.order_id);
        }
      }
    }

    return apiSuccess({ received: true });
  } catch (err) {
    logServerError('POST /api/payments/razorpay/webhook', err);
    return apiError('Webhook processing error.', 400);
  }
}
