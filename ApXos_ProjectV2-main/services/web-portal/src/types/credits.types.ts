// Credits system types for Stripe integration

export interface CreditTransaction {
  id: string;
  user_id: string;
  amount: number;
  currency: string;
  transaction_type: 'topup' | 'spending' | 'refund';
  description?: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  provider: 'stripe' | 'internal' | 'coinbase' | 'paypal';
  provider_transaction_id?: string;
  provider_charge_id?: string;
  created_at: string;
  updated_at: string;
}

export interface BillingAddress {
  id: string;
  user_id: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state?: string;
  postal_code: string;
  country: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface StripeTransaction {
  id: string;
  credit_transaction_id: string;
  stripe_payment_intent_id: string;
  stripe_charge_id?: string;
  stripe_customer_id: string;
  stripe_payment_method_id?: string;
  stripe_amount: number; // Amount in cents
  stripe_currency: string;
  stripe_status: string;
  stripe_metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface TopUpRequest {
  amount: number;
  billing_address: {
    address_line1: string;
    address_line2?: string;
    city: string;
    state?: string;
    postal_code: string;
    country: string;
  };
}

export interface TopUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTopUpSuccess: () => void;
}
