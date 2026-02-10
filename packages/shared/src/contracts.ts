import type {
  InvoiceDraft,
  Totals,
  PaymentInfo,
  TemplateRenderModel,
} from './types';

// ── Agent ──
export interface AgentParseRequest {
  message: string;
  draft: InvoiceDraft;
  context?: {
    orgId: string;
    nowISO: string;
  };
}

export interface AgentParseResponse {
  assistantMessage: string;
  invoicePatch: Partial<InvoiceDraft>;
  missingRequiredFields: string[];
  suggestedActions?: Array<{ type: string; label: string }>;
}

// ── Rendering ──
export interface RenderHtmlRequest {
  template: TemplateRenderModel;
  invoice: InvoiceDraft & {
    totals?: Totals;
    payment?: PaymentInfo;
    invoiceNumber?: string;
  };
}

export interface RenderHtmlResponse {
  html: string;
}

export interface RenderPdfRequest {
  html: string;
  invoiceId?: string;
}

export interface RenderPdfResponse {
  pdfUrl: string;
}
