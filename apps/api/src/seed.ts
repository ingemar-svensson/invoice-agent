import { TemplateModel } from './db';
import type { TemplateRenderModel } from '@invoice-agent/shared';

const ORG_ID = process.env.ORG_ID_DEFAULT || 'demo-org';

const requiredBlocks = [
  { id: 'header', type: 'header' as const },
  { id: 'customer', type: 'customer' as const },
  { id: 'invoiceMeta', type: 'invoiceMeta' as const },
  { id: 'lineItemsTable', type: 'lineItemsTable' as const },
  { id: 'totals', type: 'totals' as const },
  { id: 'payment', type: 'payment' as const },
  { id: 'footer', type: 'footer' as const },
];

const modernNordic: TemplateRenderModel = {
  branding: {
    companyName: 'Your Company AB',
    companyAddress: 'Storgatan 1, 111 23 Stockholm, Sweden',
    primaryColor: '#1a365d',
    fontFamily: "'Inter', 'Segoe UI', sans-serif",
    footerText: 'Thank you for your business.',
  },
  blocks: requiredBlocks,
};

const simpleClean: TemplateRenderModel = {
  branding: {
    companyName: 'Your Company AB',
    companyAddress: 'Storgatan 1, 111 23 Stockholm, Sweden',
    primaryColor: '#2d3748',
    fontFamily: "'Helvetica Neue', Arial, sans-serif",
    footerText: 'Payment is due by the date specified above.',
  },
  blocks: requiredBlocks,
};

export async function seedTemplates(): Promise<void> {
  const count = await TemplateModel.countDocuments({
    orgId: ORG_ID,
    deletedAt: { $exists: false },
  });

  if (count > 0) {
    console.log('[seed] Templates already exist, skipping seed');
    return;
  }

  await TemplateModel.insertMany([
    {
      orgId: ORG_ID,
      name: 'Modern Nordic',
      locale: 'SE',
      schemaVersion: 1,
      renderModel: modernNordic,
      isDefault: true,
    },
    {
      orgId: ORG_ID,
      name: 'Simple Clean',
      locale: 'SE',
      schemaVersion: 1,
      renderModel: simpleClean,
      isDefault: false,
    },
  ]);

  console.log('[seed] Inserted 2 default templates');
}
