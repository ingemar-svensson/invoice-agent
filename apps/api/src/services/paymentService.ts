import type { PaymentInfo } from '@invoice-agent/shared';

/**
 * Create payment info based on preference.
 * MVP: SolvaPay link is stubbed.
 */
export function createPaymentInfo(
  invoiceId: string,
  invoiceNumber: string,
  preference: 'card' | 'bank' | 'both'
): PaymentInfo {
  const info: PaymentInfo = {};

  if (preference === 'card' || preference === 'both') {
    info.card = {
      url: `https://pay.local/${invoiceId}`,
    };
  }

  if (preference === 'bank' || preference === 'both') {
    info.bank = {
      accountHolder:
        process.env.BANK_ACCOUNT_HOLDER || 'SolvaPay Demo AB',
      iban: process.env.BANK_IBAN || 'SE0000000000000000000000',
      bic: process.env.BANK_BIC || undefined,
      reference: invoiceNumber.replace(/[^0-9]/g, '') || invoiceNumber,
    };
  }

  return info;
}
