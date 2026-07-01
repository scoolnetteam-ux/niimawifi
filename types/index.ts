// types/index.ts

// ── Catégorie de ticket ────────────────────────────────────────
export interface TicketCategory {
  id: string;
  name: string;
  description: string | null;
  duration: string;
  price: number;
  data_limit: string | null;
  speed: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

// ── Ticket WiFi ───────────────────────────────────────────────
export type TicketStatus = 'available' | 'reserved' | 'sold' | 'expired';

export interface WifiTicket {
  id: string;
  code: string;
  category_id: string;
  status: TicketStatus;
  sold_to: string | null;
  sold_at: string | null;
  order_id: string | null;
  expires_at: string | null;
  mikrotik_user: string | null;
  created_at: string;
  updated_at: string;
  // Jointure
  ticket_categories?: TicketCategory;
}

// ── Commande ──────────────────────────────────────────────────
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'expired' | 'refunded';

export interface Order {
  id: string;
  user_id: string;
  category_id: string;
  ticket_id: string | null;
  amount: number;
  currency: string;
  payment_status: PaymentStatus;
  payment_provider: string;
  payment_reference: string | null;
  payment_url: string | null;
  ipay_transaction_id: string | null;
  paid_at: string | null;
  expires_at: string;
  metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
  // Jointures
  ticket_categories?: TicketCategory;
  wifi_tickets?: WifiTicket;
}

// ── Réponse Edge Function create-payment ──────────────────────
export interface CreatePaymentResponse {
  success: boolean;
  order_id: string;
  payment_url: string;
  payment_reference: string;
  amount: number;
  expires_at: string;
}

// ── Réponse Edge Function webhook ─────────────────────────────
export interface WebhookResponse {
  success: boolean;
  ticket_code?: string;
  error?: string;
}

// ── Payload iPay Money ─────────────────────────────────────────
export interface IPayMoneyPaymentRequest {
  amount: number;
  currency: string;
  description: string;
  reference: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  callback_url: string;
  return_url: string;
  cancel_url: string;
}

export interface IPayMoneyPaymentResponse {
  success: boolean;
  transaction_id: string;
  payment_url: string;
  reference: string;
  status: string;
}

export interface IPayMoneyWebhookPayload {
  event: string;
  transaction_id: string;
  reference: string;
  amount: number;
  currency: string;
  status: string;
  customer_phone?: string;
  paid_at?: string;
  signature: string;
}
