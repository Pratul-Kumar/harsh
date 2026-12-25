import type { PaymentMethod, PaymentStatus } from '@/types/ecommerce';

/**
 * Online payments (Razorpay / UPI / Cards) are disabled by default.
 * Set ENABLE_ONLINE_PAYMENTS=true in server environment variables to enable them later
 * without rewriting checkout or order creation architecture.
 */
export function isOnlinePaymentEnabled(): boolean {
  return process.env.ENABLE_ONLINE_PAYMENTS === 'true';
}

export function getEnabledPaymentMethods(): PaymentMethod[] {
  return isOnlinePaymentEnabled() ? ['cod', 'upi', 'razorpay'] : ['cod'];
}

export interface PaymentInitRequest {
  orderNumber?: string;
  amount: number;
  customerEmail: string;
  method: PaymentMethod;
}

export interface PaymentInitResult {
  provider: 'cod' | 'razorpay';
  initialPaymentStatus: PaymentStatus;
  requiresGatewayRedirect: boolean;
  gatewayOrderId?: string;
}

export interface PaymentProvider {
  readonly id: 'cod' | 'razorpay';
  isEnabled(): boolean;
  initializePayment(req: PaymentInitRequest): Promise<PaymentInitResult>;
}

export const codPaymentProvider: PaymentProvider = {
  id: 'cod',
  isEnabled: () => true,
  async initializePayment() {
    return {
      provider: 'cod',
      initialPaymentStatus: 'pending_collection',
      requiresGatewayRedirect: false,
    };
  },
};

export function isPaymentMethodAllowed(method: PaymentMethod): boolean {
  return getEnabledPaymentMethods().includes(method);
}
