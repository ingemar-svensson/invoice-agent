import { Router } from 'express';
import type { RenderHtmlRequest, RenderPdfRequest } from '@invoice-agent/shared';
import { renderHtmlFromInvoice } from '../services/htmlRenderer';
import { generatePdf } from '../services/pdfGenerator';

export const renderRouter = Router();

// POST /render/html
renderRouter.post('/html', async (req, res) => {
  try {
    const { template, invoice } = req.body as RenderHtmlRequest;
    const html = renderHtmlFromInvoice(template, invoice);
    res.json({ html });
  } catch (err) {
    console.error('[render] html error:', err);
    res.status(500).json({ error: 'Failed to render HTML' });
  }
});

// POST /render/pdf
renderRouter.post('/pdf', async (req, res) => {
  try {
    const { html, invoiceId } = req.body as RenderPdfRequest;
    const id = invoiceId || `preview-${Date.now()}`;
    const pdfUrl = await generatePdf(html, id);
    res.json({ pdfUrl });
  } catch (err) {
    console.error('[render] pdf error:', err);
    res.status(500).json({ error: 'Failed to render PDF' });
  }
});
