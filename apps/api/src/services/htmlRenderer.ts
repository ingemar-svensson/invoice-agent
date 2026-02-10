import type {
  TemplateRenderModel,
  InvoiceDraft,
  Totals,
  PaymentInfo,
} from '@invoice-agent/shared';

type RenderInvoice = InvoiceDraft & {
  totals?: Totals;
  payment?: PaymentInfo;
  invoiceNumber?: string;
};

/**
 * Render a full HTML document from template + invoice data.
 * Deterministic: inline CSS, A4 page, print-friendly.
 */
export function renderHtmlFromInvoice(
  template: TemplateRenderModel,
  invoice: RenderInvoice
): string {
  const b = template.branding;
  const primaryColor = b.primaryColor || '#1a365d';
  const fontFamily = b.fontFamily || "'Inter', sans-serif";

  const formatMoney = (n: number | undefined) => {
    if (n == null) return '–';
    return n.toLocaleString('sv-SE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const currency = invoice.currency || 'SEK';

  // Build block HTML
  const blockHtml: string[] = [];

  for (const block of template.blocks) {
    switch (block.type) {
      case 'header':
        blockHtml.push(`
          <div class="header">
            ${b.logoUrl ? `<img src="${b.logoUrl}" alt="Logo" class="logo" />` : ''}
            <div class="company-info">
              <h1 style="color:${primaryColor};margin:0;font-size:24px;">${b.companyName || ''}</h1>
              <p style="margin:4px 0 0;color:#666;font-size:13px;">${b.companyAddress || ''}</p>
            </div>
          </div>
        `);
        break;

      case 'customer':
        blockHtml.push(`
          <div class="customer-block">
            <h3 style="color:${primaryColor};margin:0 0 8px;font-size:14px;text-transform:uppercase;letter-spacing:0.5px;">Bill To</h3>
            <p style="margin:0;font-weight:600;font-size:15px;">${invoice.customer?.name || ''}</p>
            ${invoice.customer?.email ? `<p style="margin:2px 0;color:#555;">${invoice.customer.email}</p>` : ''}
            ${invoice.customer?.address?.line1 ? `<p style="margin:2px 0;color:#555;">${invoice.customer.address.line1}</p>` : ''}
            ${invoice.customer?.address?.line2 ? `<p style="margin:2px 0;color:#555;">${invoice.customer.address.line2}</p>` : ''}
            ${invoice.customer?.address ? `<p style="margin:2px 0;color:#555;">${[invoice.customer.address.postalCode, invoice.customer.address.city].filter(Boolean).join(' ')}</p>` : ''}
            ${invoice.customer?.address?.country ? `<p style="margin:2px 0;color:#555;">${invoice.customer.address.country}</p>` : ''}
            ${invoice.customer?.vatNumber ? `<p style="margin:2px 0;color:#555;">VAT: ${invoice.customer.vatNumber}</p>` : ''}
            ${invoice.customer?.orgNumber ? `<p style="margin:2px 0;color:#555;">Org: ${invoice.customer.orgNumber}</p>` : ''}
          </div>
        `);
        break;

      case 'invoiceMeta':
        blockHtml.push(`
          <div class="invoice-meta">
            <table class="meta-table">
              ${invoice.invoiceNumber ? `<tr><td class="meta-label">Invoice Number</td><td class="meta-value">${invoice.invoiceNumber}</td></tr>` : ''}
              ${invoice.issueDate ? `<tr><td class="meta-label">Issue Date</td><td class="meta-value">${invoice.issueDate}</td></tr>` : ''}
              ${invoice.dueDate ? `<tr><td class="meta-label">Due Date</td><td class="meta-value">${invoice.dueDate}</td></tr>` : ''}
              <tr><td class="meta-label">Currency</td><td class="meta-value">${currency}</td></tr>
            </table>
          </div>
        `);
        break;

      case 'lineItemsTable':
        blockHtml.push(`
          <table class="items-table">
            <thead>
              <tr>
                <th style="text-align:left;width:40%;">Description</th>
                <th style="text-align:right;">Qty</th>
                <th style="text-align:right;">Unit Price</th>
                <th style="text-align:right;">VAT</th>
                <th style="text-align:right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${(invoice.lineItems || [])
                .map(
                  (item) => `
                <tr>
                  <td>${item.description}</td>
                  <td style="text-align:right;">${item.quantity}</td>
                  <td style="text-align:right;">${formatMoney(item.unitPrice)}</td>
                  <td style="text-align:right;">${item.vatRate != null ? `${(item.vatRate * 100).toFixed(0)}%` : '–'}</td>
                  <td style="text-align:right;">${formatMoney(item.amount)}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        `);
        break;

      case 'totals':
        blockHtml.push(`
          <div class="totals-block">
            <table class="totals-table">
              <tr><td>Subtotal</td><td style="text-align:right;">${formatMoney(invoice.totals?.subtotal)} ${currency}</td></tr>
              <tr><td>VAT</td><td style="text-align:right;">${formatMoney(invoice.totals?.vatTotal)} ${currency}</td></tr>
              <tr class="total-row"><td><strong>Total</strong></td><td style="text-align:right;"><strong>${formatMoney(invoice.totals?.total)} ${currency}</strong></td></tr>
            </table>
          </div>
        `);
        break;

      case 'payment':
        if (invoice.payment) {
          let paymentHtml = '<div class="payment-block"><h3 style="color:' + primaryColor + ';margin:0 0 12px;font-size:14px;text-transform:uppercase;letter-spacing:0.5px;">Payment</h3>';
          if (invoice.payment.card?.url) {
            paymentHtml += `
              <div style="margin-bottom:12px;">
                <a href="${invoice.payment.card.url}" style="display:inline-block;padding:10px 24px;background:${primaryColor};color:white;text-decoration:none;border-radius:6px;font-weight:600;">Pay with Card</a>
              </div>
            `;
          }
          if (invoice.payment.bank) {
            paymentHtml += `
              <div style="background:#f7f7f7;padding:12px 16px;border-radius:6px;font-size:13px;">
                <p style="margin:0 0 4px;"><strong>Bank Transfer</strong></p>
                <p style="margin:2px 0;">Account Holder: ${invoice.payment.bank.accountHolder}</p>
                <p style="margin:2px 0;">IBAN: ${invoice.payment.bank.iban}</p>
                ${invoice.payment.bank.bic ? `<p style="margin:2px 0;">BIC: ${invoice.payment.bank.bic}</p>` : ''}
                <p style="margin:2px 0;">Reference: ${invoice.payment.bank.reference}</p>
              </div>
            `;
          }
          paymentHtml += '</div>';
          blockHtml.push(paymentHtml);
        }
        break;

      case 'notes':
        if (invoice.notes) {
          blockHtml.push(`
            <div class="notes-block">
              <h3 style="color:${primaryColor};margin:0 0 8px;font-size:14px;text-transform:uppercase;letter-spacing:0.5px;">Notes</h3>
              <p style="margin:0;color:#555;font-size:13px;white-space:pre-wrap;">${invoice.notes}</p>
            </div>
          `);
        }
        break;

      case 'footer':
        blockHtml.push(`
          <div class="footer-block">
            <p>${b.footerText || ''}</p>
          </div>
        `);
        break;
    }
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Invoice ${invoice.invoiceNumber || 'Draft'}</title>
  <style>
    @page { size: A4; margin: 20mm; }
    * { box-sizing: border-box; }
    body {
      font-family: ${fontFamily};
      font-size: 14px;
      color: #333;
      margin: 0;
      padding: 40px;
      max-width: 210mm;
    }
    .header {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 32px;
      padding-bottom: 16px;
      border-bottom: 2px solid ${primaryColor};
    }
    .logo { max-height: 60px; }
    .customer-block { margin-bottom: 24px; }
    .invoice-meta { margin-bottom: 24px; }
    .meta-table { border-collapse: collapse; }
    .meta-table td { padding: 4px 16px 4px 0; }
    .meta-label { color: #888; font-size: 13px; }
    .meta-value { font-weight: 600; }
    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 24px;
    }
    .items-table th {
      background: ${primaryColor};
      color: white;
      padding: 10px 12px;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .items-table td {
      padding: 10px 12px;
      border-bottom: 1px solid #e2e8f0;
    }
    .items-table tbody tr:last-child td { border-bottom: 2px solid ${primaryColor}; }
    .totals-block { margin-bottom: 24px; }
    .totals-table {
      width: 280px;
      margin-left: auto;
      border-collapse: collapse;
    }
    .totals-table td { padding: 6px 0; }
    .total-row td { border-top: 2px solid ${primaryColor}; padding-top: 10px; font-size: 16px; }
    .payment-block { margin-bottom: 24px; }
    .notes-block { margin-bottom: 24px; }
    .footer-block {
      margin-top: 40px;
      padding-top: 16px;
      border-top: 1px solid #e2e8f0;
      color: #888;
      font-size: 12px;
      text-align: center;
    }
    @media print {
      body { padding: 0; }
    }
  </style>
</head>
<body>
  ${blockHtml.join('\n')}
</body>
</html>`;
}
