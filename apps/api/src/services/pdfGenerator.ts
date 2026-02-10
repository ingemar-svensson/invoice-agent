import path from 'path';
import fs from 'fs';

const APP_BASE_URL = process.env.APP_PUBLIC_BASE_URL || 'http://localhost:8080';

/**
 * Generate a PDF from HTML using Playwright.
 * Saves to public/pdfs/{invoiceId}.pdf and returns the URL.
 */
export async function generatePdf(
  html: string,
  invoiceId: string
): Promise<string> {
  // Dynamic import so Playwright is only loaded when needed
  const { chromium } = await import('playwright');

  const pdfDir = path.resolve(__dirname, '../../public/pdfs');
  if (!fs.existsSync(pdfDir)) {
    fs.mkdirSync(pdfDir, { recursive: true });
  }

  const filename = `${invoiceId}.pdf`;
  const filePath = path.join(pdfDir, filename);

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle' });
    await page.pdf({
      path: filePath,
      format: 'A4',
      printBackground: true,
    });
  } finally {
    await browser.close();
  }

  return `${APP_BASE_URL}/static/pdfs/${filename}`;
}
