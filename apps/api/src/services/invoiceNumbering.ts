import { CounterModel } from '../db';

/**
 * Atomically assign the next invoice number for a given org.
 * Format: INV-YYYY-000001
 */
export async function assignInvoiceNumber(orgId: string): Promise<string> {
  const year = new Date().getFullYear();
  const counterId = `${orgId}/${year}`;

  const counter = await CounterModel.findOneAndUpdate(
    { _id: counterId },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );

  const seq = String(counter.seq).padStart(6, '0');
  return `INV-${year}-${seq}`;
}
