import { NextResponse } from 'next/server';
import { getRazorpayClient, isRazorpayConfigured } from '@/lib/payments/razorpay';
import { generateOrderNumber } from '@/lib/utils/format';

export async function POST(request: Request) {
  if (!isRazorpayConfigured()) {
    return NextResponse.json(
      {
        error:
          'Razorpay is not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your environment variables.',
        configured: false,
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const amountInINR = Number(body.amount);
    if (!Number.isFinite(amountInINR) || amountInINR <= 0) {
      return NextResponse.json({ error: 'Invalid payment amount' }, { status: 400 });
    }

    const razorpay = getRazorpayClient();
    if (!razorpay) {
      return NextResponse.json(
        { error: 'Razorpay client unavailable' },
        { status: 503 }
      );
    }

    const receipt = generateOrderNumber();
    const rpOrder = await razorpay.orders.create({
      amount: Math.round(amountInINR * 100),
      currency: 'INR',
      receipt,
    });

    return NextResponse.json({
      razorpayOrderId: rpOrder.id,
      amount: rpOrder.amount,
      currency: rpOrder.currency,
      receipt,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to initialize Razorpay order' },
      { status: 500 }
    );
  }
}
