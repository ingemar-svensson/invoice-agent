import type { InvoiceDraft, LineItem, Totals } from './types';

/**
 * Compute the amount for each line item.
 * amount = quantity * unitPrice (net), VAT applied on top for total.
 * The `amount` field on LineItem represents the gross (incl. VAT) line total.
 */
export function computeLineItemAmounts(lineItems: LineItem[]): LineItem[] {
  return lineItems.map((item) => {
    const net = item.quantity * item.unitPrice;
    const vat = net * (item.vatRate ?? 0);
    return { ...item, amount: round2(net + vat) };
  });
}

/**
 * Compute subtotal (sum of net), vatTotal, and total from line items.
 */
export function computeTotals(lineItems: LineItem[]): Totals {
  let subtotal = 0;
  let vatTotal = 0;

  for (const item of lineItems) {
    const net = item.quantity * item.unitPrice;
    subtotal += net;
    vatTotal += net * (item.vatRate ?? 0);
  }

  return {
    subtotal: round2(subtotal),
    vatTotal: round2(vatTotal),
    total: round2(subtotal + vatTotal),
  };
}

/**
 * If locale is SE and any line item is missing vatRate, default to 0.25 (25%).
 */
export function applyDefaultVatRate(draft: InvoiceDraft): InvoiceDraft {
  if (draft.locale?.toUpperCase() !== 'SE') return draft;

  const lineItems = draft.lineItems.map((item) => {
    if (item.vatRate == null) {
      return { ...item, vatRate: 0.25 };
    }
    return item;
  });

  return { ...draft, lineItems };
}

/**
 * Validate that all required fields are present for sending.
 * Returns dot-path names for any missing fields.
 */
export function validateDraftForSend(
  draft: InvoiceDraft
): { ok: boolean; missing: string[] } {
  const missing: string[] = [];

  if (!draft.customer?.name) missing.push('customer.name');
  if (!draft.customer?.email) missing.push('customer.email');
  if (!draft.lineItems || draft.lineItems.length === 0)
    missing.push('lineItems');
  if (!draft.currency) missing.push('currency');
  if (!draft.dueDate && draft.dueInDays == null) missing.push('dueDate');
  if (!draft.templateId) missing.push('templateId');
  if (!draft.paymentPreference) missing.push('paymentPreference');

  return { ok: missing.length === 0, missing };
}

// ── Helpers ──
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
