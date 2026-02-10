import mongoose, { Schema, model } from 'mongoose';

// ── Connect ──
export async function connectDB(): Promise<void> {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/invoice-agent';
  await mongoose.connect(uri);
  console.log('[db] Connected to MongoDB');
}

// ── Template Schema ──
const templateSchema = new Schema(
  {
    orgId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    locale: String,
    schemaVersion: { type: Number, default: 1 },
    lexicalState: Schema.Types.Mixed,
    renderModel: { type: Schema.Types.Mixed, required: true },
    isDefault: { type: Boolean, default: false },
    deletedAt: String,
  },
  { timestamps: true }
);

export const TemplateModel = model('Template', templateSchema);

// ── Invoice Schema ──
const invoiceSchema = new Schema(
  {
    orgId: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ['draft', 'sent', 'paid', 'void'],
      default: 'draft',
    },
    invoiceNumber: String,
    customer: { type: Schema.Types.Mixed, default: {} },
    lineItems: { type: [Schema.Types.Mixed], default: [] },
    totals: {
      type: Schema.Types.Mixed,
      default: { subtotal: 0, vatTotal: 0, total: 0 },
    },
    currency: { type: String, default: 'SEK' },
    issueDate: String,
    dueDate: String,
    templateId: String,
    paymentPreference: {
      type: String,
      enum: ['card', 'bank', 'both'],
      default: 'both',
    },
    payment: Schema.Types.Mixed,
    externalRefs: { type: [Schema.Types.Mixed], default: [] },
    rendered: Schema.Types.Mixed,
    sentAt: String,
    sentTo: String,
    sendStatus: String,
    sendError: String,
    notes: String,
    locale: String,
    dueInDays: Number,
    metadata: Schema.Types.Mixed,
  },
  { timestamps: true }
);

export const InvoiceModel = model('Invoice', invoiceSchema);

// ── Payment Schema ──
const paymentSchema = new Schema(
  {
    orgId: { type: String, required: true, index: true },
    invoiceId: { type: String, required: true, index: true },
    provider: { type: String, enum: ['solvapay', 'bank'], required: true },
    method: { type: String, enum: ['card', 'bank'], required: true },
    amount: { type: Number, required: true },
    currency: { type: String, required: true },
    status: {
      type: String,
      enum: ['created', 'succeeded', 'failed'],
      default: 'created',
    },
    providerRef: String,
  },
  { timestamps: true }
);

export const PaymentModel = model('Payment', paymentSchema);

// ── Counter Schema (for invoice numbering) ──
const counterSchema = new Schema({
  _id: String, // e.g. "demo-org/2026"
  seq: { type: Number, default: 0 },
});

export const CounterModel = model('Counter', counterSchema);
