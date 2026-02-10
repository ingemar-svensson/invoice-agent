import type { Invoice } from '@invoice-agent/shared';

const EMAIL_MODE = process.env.EMAIL_MODE || 'log';

/**
 * Send (or log) an invoice email.
 */
export async function sendInvoiceEmail(invoice: Invoice): Promise<void> {
  const to = invoice.sentTo || invoice.customer?.email;
  const companyName = 'Your Company'; // Could be derived from template
  const subject = `Invoice ${invoice.invoiceNumber} from ${companyName}`;

  const bodyParts: string[] = [];
  bodyParts.push(`<p>Total: <strong>${invoice.totals.total} ${invoice.currency}</strong></p>`);
  bodyParts.push(`<p>Due date: ${invoice.dueDate}</p>`);

  if (invoice.payment?.card?.url) {
    bodyParts.push(
      `<p><a href="${invoice.payment.card.url}" style="padding:10px 20px;background:#1a365d;color:white;text-decoration:none;border-radius:4px;">Pay with Card</a></p>`
    );
  }

  if (invoice.payment?.bank) {
    bodyParts.push(`
      <p><strong>Bank Transfer</strong><br/>
      Account Holder: ${invoice.payment.bank.accountHolder}<br/>
      IBAN: ${invoice.payment.bank.iban}<br/>
      ${invoice.payment.bank.bic ? `BIC: ${invoice.payment.bank.bic}<br/>` : ''}
      Reference: ${invoice.payment.bank.reference}</p>
    `);
  }

  if (invoice.rendered?.pdfUrl) {
    bodyParts.push(`<p><a href="${invoice.rendered.pdfUrl}">Download PDF</a></p>`);
  }

  const html = bodyParts.join('\n');

  if (EMAIL_MODE === 'log') {
    console.log('[email] ==================');
    console.log('[email] To:', to);
    console.log('[email] Subject:', subject);
    console.log('[email] Body:', html);
    console.log('[email] ==================');
    return;
  }

  if (EMAIL_MODE === 'smtp') {
    const nodemailer = await import('nodemailer');
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'invoices@example.com',
      to,
      subject,
      html,
    });
  }
}
