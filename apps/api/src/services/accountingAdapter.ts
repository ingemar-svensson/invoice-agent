import type { Invoice, Payment } from '@invoice-agent/shared';

// ── Interface ──
export interface AccountingAdapter {
  createInvoice(invoice: Invoice): Promise<{ externalId: string }>;
  markAsPaid(externalId: string, payment: Payment): Promise<void>;
}

// ── Mock Adapter ──
class MockAccountingAdapter implements AccountingAdapter {
  async createInvoice(invoice: Invoice): Promise<{ externalId: string }> {
    const externalId = `mock-${invoice._id}`;
    console.log(`[accounting:mock] createInvoice -> ${externalId}`);
    return { externalId };
  }

  async markAsPaid(externalId: string, payment: Payment): Promise<void> {
    console.log(
      `[accounting:mock] markAsPaid ${externalId}, payment ${payment._id}`
    );
  }
}

// Singleton
let adapter: AccountingAdapter | null = null;

export function getAccountingAdapter(): AccountingAdapter {
  if (!adapter) {
    adapter = new MockAccountingAdapter();
  }
  return adapter;
}
