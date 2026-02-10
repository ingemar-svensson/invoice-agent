import { Router } from 'express';
import { InvoiceModel, TemplateModel } from '../db';
import {
  applyDefaultVatRate,
  computeLineItemAmounts,
  computeTotals,
  validateDraftForSend,
} from '@invoice-agent/shared';
import type { InvoiceDraft } from '@invoice-agent/shared';
import { assignInvoiceNumber } from '../services/invoiceNumbering';
import { createPaymentInfo } from '../services/paymentService';
import { renderHtmlFromInvoice } from '../services/htmlRenderer';
import { generatePdf } from '../services/pdfGenerator';
import { sendInvoiceEmail } from '../services/emailService';
import { getAccountingAdapter } from '../services/accountingAdapter';

const ORG_ID = process.env.ORG_ID_DEFAULT || 'demo-org';

export const invoicesRouter = Router();

// Helper: fill defaults on a draft
function fillDefaults(draft: Partial<InvoiceDraft>, defaultTemplateId?: string): Partial<InvoiceDraft> {
  const filled = { ...draft };

  if (!filled.issueDate) {
    filled.issueDate = new Date().toISOString().split('T')[0];
  }
  if (!filled.lineItems) {
    filled.lineItems = [];
  }
  if (!filled.templateId && defaultTemplateId) {
    filled.templateId = defaultTemplateId;
  }
  if (!filled.paymentPreference) {
    filled.paymentPreference = 'both';
  }
  if (!filled.currency) {
    if (filled.locale?.toUpperCase() === 'SE') {
      filled.currency = 'SEK';
    }
  }
  // dueDate logic
  if (!filled.dueDate && filled.dueInDays != null && filled.issueDate) {
    const issue = new Date(filled.issueDate);
    issue.setDate(issue.getDate() + filled.dueInDays);
    filled.dueDate = issue.toISOString().split('T')[0];
  }
  if (!filled.dueDate && filled.dueInDays == null) {
    filled.dueInDays = 14;
    if (filled.issueDate) {
      const issue = new Date(filled.issueDate);
      issue.setDate(issue.getDate() + 14);
      filled.dueDate = issue.toISOString().split('T')[0];
    }
  }

  return filled;
}

// POST /invoices/draft
invoicesRouter.post('/draft', async (req, res) => {
  try {
    // Find default template
    const defaultTemplate = await TemplateModel.findOne({
      orgId: ORG_ID,
      isDefault: true,
      deletedAt: { $exists: false },
    });

    let draft: Partial<InvoiceDraft> = req.body;
    draft = fillDefaults(draft, defaultTemplate?._id?.toString());

    // Apply VAT defaults
    const withVat = applyDefaultVatRate(draft as InvoiceDraft);
    const lineItems = computeLineItemAmounts(withVat.lineItems);
    const totals = computeTotals(lineItems);

    const invoice = await InvoiceModel.create({
      orgId: ORG_ID,
      status: 'draft',
      customer: withVat.customer || {},
      lineItems,
      totals,
      currency: withVat.currency || 'SEK',
      issueDate: withVat.issueDate,
      dueDate: withVat.dueDate,
      templateId: withVat.templateId,
      paymentPreference: withVat.paymentPreference || 'both',
      externalRefs: [],
      notes: withVat.notes,
      locale: withVat.locale,
      dueInDays: withVat.dueInDays,
      metadata: withVat.metadata,
    });

    res.status(201).json(invoice);
  } catch (err) {
    console.error('[invoices] create draft error:', err);
    res.status(500).json({ error: 'Failed to create draft' });
  }
});

// PUT /invoices/:id/draft
invoicesRouter.put('/:id/draft', async (req, res) => {
  try {
    const invoice = await InvoiceModel.findById(req.params.id);
    if (!invoice) return res.status(404).json({ error: 'Not found' });
    if (invoice.status !== 'draft') {
      return res.status(400).json({ error: 'Invoice is not a draft' });
    }

    const patch: Partial<InvoiceDraft> = req.body;

    // Merge fields
    if (patch.customer) {
      invoice.customer = { ...(invoice.customer as any), ...patch.customer };
    }
    if (patch.lineItems !== undefined) {
      invoice.lineItems = patch.lineItems;
    }
    if (patch.currency !== undefined) invoice.currency = patch.currency;
    if (patch.issueDate !== undefined) invoice.issueDate = patch.issueDate;
    if (patch.notes !== undefined) invoice.notes = patch.notes;
    if (patch.templateId !== undefined) invoice.templateId = patch.templateId;
    if (patch.paymentPreference !== undefined)
      invoice.paymentPreference = patch.paymentPreference;
    if (patch.locale !== undefined) invoice.locale = patch.locale;
    if (patch.metadata !== undefined) invoice.metadata = patch.metadata;

    // Recompute dueDate if dueInDays changed
    if (patch.dueInDays !== undefined && patch.dueDate === undefined) {
      invoice.dueInDays = patch.dueInDays;
      const issue = new Date(invoice.issueDate!);
      issue.setDate(issue.getDate() + patch.dueInDays);
      invoice.dueDate = issue.toISOString().split('T')[0];
    }
    if (patch.dueDate !== undefined) {
      invoice.dueDate = patch.dueDate;
    }

    // Apply VAT + totals
    const draftForVat: InvoiceDraft = {
      lineItems: invoice.lineItems as any,
      locale: invoice.locale as string | undefined,
    };
    const withVat = applyDefaultVatRate(draftForVat);
    invoice.lineItems = computeLineItemAmounts(withVat.lineItems);
    invoice.totals = computeTotals(withVat.lineItems);

    await invoice.save();
    res.json(invoice);
  } catch (err) {
    console.error('[invoices] update draft error:', err);
    res.status(500).json({ error: 'Failed to update draft' });
  }
});

// GET /invoices/:id
invoicesRouter.get('/:id', async (req, res) => {
  try {
    const invoice = await InvoiceModel.findById(req.params.id);
    if (!invoice) return res.status(404).json({ error: 'Not found' });
    res.json(invoice);
  } catch (err) {
    res.status(500).json({ error: 'Failed to get invoice' });
  }
});

// GET /invoices
invoicesRouter.get('/', async (_req, res) => {
  try {
    const invoices = await InvoiceModel.find({ orgId: ORG_ID })
      .sort({ updatedAt: -1 })
      .limit(50);
    res.json(invoices);
  } catch (err) {
    res.status(500).json({ error: 'Failed to list invoices' });
  }
});

// POST /invoices/:id/send
invoicesRouter.post('/:id/send', async (req, res) => {
  try {
    const invoice = await InvoiceModel.findById(req.params.id);
    if (!invoice) return res.status(404).json({ error: 'Not found' });
    if (invoice.status !== 'draft') {
      return res.status(400).json({ error: 'Invoice is not a draft' });
    }

    // 1. Validate
    const draft: InvoiceDraft = {
      customer: invoice.customer as any,
      lineItems: invoice.lineItems as any,
      currency: invoice.currency,
      dueDate: invoice.dueDate ?? undefined,
      dueInDays: invoice.dueInDays as number | undefined,
      templateId: invoice.templateId ?? undefined,
      paymentPreference: invoice.paymentPreference as any,
    };
    const validation = validateDraftForSend(draft);
    if (!validation.ok) {
      return res.status(400).json({ error: 'Missing required fields', missing: validation.missing });
    }

    // 2. Assign invoice number
    const invoiceNumber = await assignInvoiceNumber(ORG_ID);
    invoice.invoiceNumber = invoiceNumber;

    // 3. Create payment info
    const paymentInfo = createPaymentInfo(
      invoice._id.toString(),
      invoiceNumber,
      invoice.paymentPreference as 'card' | 'bank' | 'both'
    );
    invoice.payment = paymentInfo;

    // 4. Load template and render HTML
    const template = await TemplateModel.findById(invoice.templateId);
    if (!template) {
      return res.status(400).json({ error: 'Template not found' });
    }

    const html = renderHtmlFromInvoice(template.renderModel as any, {
      ...draft,
      totals: invoice.totals as any,
      payment: paymentInfo,
      invoiceNumber,
    });

    // 5. Render PDF
    let pdfUrl: string | undefined;
    try {
      pdfUrl = await generatePdf(html, invoice._id.toString());
    } catch (pdfErr) {
      console.error('[send] PDF generation failed:', pdfErr);
      return res.status(500).json({ error: 'PDF generation failed' });
    }

    // 6. Store rendered
    invoice.rendered = {
      html,
      pdfUrl,
      snapshotAt: new Date().toISOString(),
    };

    // 7. Send email
    try {
      await sendInvoiceEmail(invoice as any);
      invoice.sendStatus = 'ok';
    } catch (emailErr) {
      console.error('[send] Email failed:', emailErr);
      invoice.sendStatus = 'error';
      invoice.sendError = String(emailErr);
    }

    // 8. Update status
    invoice.status = 'sent';
    invoice.sentAt = new Date().toISOString();
    invoice.sentTo = (invoice.customer as any)?.email;

    // 9. Accounting adapter
    try {
      const adapter = getAccountingAdapter();
      const result = await adapter.createInvoice(invoice as any);
      invoice.externalRefs = [
        ...(invoice.externalRefs || []),
        {
          platform: 'mock',
          externalId: result.externalId,
          syncState: 'ok',
          syncedAt: new Date().toISOString(),
        },
      ];
    } catch (accErr) {
      console.error('[send] Accounting adapter error:', accErr);
    }

    await invoice.save();
    res.json(invoice);
  } catch (err) {
    console.error('[invoices] send error:', err);
    res.status(500).json({ error: 'Failed to send invoice' });
  }
});
