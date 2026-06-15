// Interface only for now. Mobile-money-first provider (Paystack/Flutterwave) later.

export interface PaymentPlan {
  id: string;
  title: string;
  priceMinor: number; // smallest currency unit
  currency: string;
  interval: 'month' | 'year';
}

export interface PaymentService {
  listPlans(): Promise<PaymentPlan[]>;
  purchase(planId: string): Promise<{ status: 'success' | 'cancelled' | 'failed' }>;
  restore(): Promise<void>;
}
