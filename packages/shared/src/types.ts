// ── Money ──
export interface Money {
  amount: number;
  currency: string;
}

// ── Customer ──
export interface CustomerAddress {
  line1?: string;
  line2?: string;
  city?: string;
  postalCode?: string;
  country?: string;
}

export interface Customer {
  name: string;
  email?: string;
  address?: CustomerAddress;
  vatNumber?: string;
  orgNumber?: string;
}

// ── Line Items ──
export interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate?: number; // e.g. 0.25
  amount?: number; // computed
}

// ── Totals ──
export interface Totals {
  subtotal: number;
  vatTotal: number;
  total: number;
}

// ── Invoice Draft (partial allowed) ──
export interface InvoiceDraft {
  customer?: Customer;
  lineItems: LineItem[];
  currency?: string;
  issueDate?: string; // ISO
  dueDate?: string; // ISO
  dueInDays?: number;
  notes?: string;
  templateId?: string;
  paymentPreference?: 'card' | 'bank' | 'both';
  locale?: string;
  metadata?: Record<string, string>;
}

// ── Payment Info ──
export interface PaymentInfo {
  card?: { url: string };
  bank?: {
    accountHolder: string;
    iban: string;
    bic?: string;
    reference: string;
  };
  qrDataUrl?: string;
}

// ── External Ref ──
export interface ExternalRef {
  platform: string;
  externalId: string;
  syncState?: 'ok' | 'pending' | 'error';
  syncedAt?: string;
  error?: string;
}

// ── Invoice (persisted) ──
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'void';

export interface Invoice {
  _id: string;
  orgId: string;
  status: InvoiceStatus;
  invoiceNumber?: string;
  customer: Customer;
  lineItems: LineItem[];
  totals: Totals;
  currency: string;
  issueDate: string;
  dueDate: string;
  templateId: string;
  paymentPreference: 'card' | 'bank' | 'both';
  payment?: PaymentInfo;
  externalRefs: ExternalRef[];
  rendered?: {
    html?: string;
    pdfUrl?: string;
    snapshotAt?: string;
  };
  sentAt?: string;
  sentTo?: string;
  sendStatus?: 'ok' | 'error';
  sendError?: string;
  createdAt: string;
  updatedAt: string;
}

// ── Template Render Model ──
export interface Branding {
  companyName?: string;
  companyAddress?: string;
  logoUrl?: string;
  primaryColor?: string;
  fontFamily?: string;
  footerText?: string;
}

export type BlockType =
  | 'header'
  | 'customer'
  | 'invoiceMeta'
  | 'lineItemsTable'
  | 'totals'
  | 'payment'
  | 'notes'
  | 'footer';

export interface Block {
  id: string;
  type: BlockType;
  props?: Record<string, any>;
}

export interface TemplateRenderModel {
  branding: Branding;
  blocks: Block[];
}

// ── Template ──
export interface Template {
  _id: string;
  orgId: string;
  name: string;
  locale?: string;
  schemaVersion: number;
  lexicalState?: any;
  renderModel: TemplateRenderModel;
  isDefault?: boolean;
  deletedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ── Payment Record ──
export interface Payment {
  _id: string;
  orgId: string;
  invoiceId: string;
  provider: 'solvapay' | 'bank';
  method: 'card' | 'bank';
  amount: number;
  currency: string;
  status: 'created' | 'succeeded' | 'failed';
  providerRef?: string;
  createdAt: string;
}
