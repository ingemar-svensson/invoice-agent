import { Router } from 'express';
import { InvoiceModel, PaymentModel } from '../db';
import { getAccountingAdapter } from '../services/accountingAdapter';

const ORG_ID = process.env.ORG_ID_DEFAULT || 'demo-org';

export const paymentsRouter = Router();

// POST /payments/webhook/solvapay
paymentsRouter.post('/webhook/solvapay', async (req, res) => {
  try {
    const { invoiceId, status, providerRef, amount, currency } = req.body;

    if (!invoiceId || !status) {
      return res.status(400).json({ error: 'Missing invoiceId or status' });
    }

    if (status === 'succeeded') {
      const invoice = await InvoiceModel.findById(invoiceId);
      if (!invoice) {
        return res.status(404).json({ error: 'Invoice not found' });
      }

      if (invoice.status !== 'sent') {
        return res
          .status(400)
          .json({ error: `Cannot mark as paid: invoice status is ${invoice.status}` });
      }

      // Mark invoice paid
      invoice.status = 'paid';
      await invoice.save();

      // Create payment record
      const payment = await PaymentModel.create({
        orgId: ORG_ID,
        invoiceId: invoice._id.toString(),
        provider: 'solvapay',
        method: 'card',
        amount: amount || invoice.totals?.total || 0,
        currency: currency || invoice.currency,
        status: 'succeeded',
        providerRef,
      });

      // Call accounting adapter
      try {
        const adapter = getAccountingAdapter();
        // Find existing external ref
        const existingRef = (invoice.externalRefs || []).find(
          (r: any) => r.platform === 'mock'
        );
        if (existingRef) {
          await adapter.markAsPaid(
            (existingRef as any).externalId,
            payment.toObject() as any
          );
        }
      } catch (accErr) {
        console.error('[webhook] Accounting adapter error:', accErr);
      }
    }

    res.json({ ok: true });
  } catch (err) {
    console.error('[webhook] solvapay error:', err);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});
