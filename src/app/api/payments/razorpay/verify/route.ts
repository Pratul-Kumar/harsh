import { NextResponse } from 'next/server';
import {
  isRazorpayConfigured,
  verifyRazorpayPaymentSignature,
} from '@/lib/payments/razorpay';
import { generateOrderNumber } from '@/lib/utils/format';

export async function POST(request: Request) {
  if (!isRazorpayConfigured()) {
    return NextResponse.json(
      { error: 'Razorpay is not configured on the server.' },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json(
        { error: 'Missing Razorpay verification parameters.' },
        { status: 400 }
      );
    }

    const valid = verifyRazorpayPaymentSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!valid) {
      return NextResponse.json(
        { error: 'Payment signature verification failed.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      verified: true,
      orderNumber: generateOrderNumber(),
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
    });
  } catch {
    return NextResponse.json(
      { error: 'Payment verification error' },
      { status: 400 }
    );
  }
}
