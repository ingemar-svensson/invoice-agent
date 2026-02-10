import { Router } from 'express';
import type { AgentParseRequest } from '@invoice-agent/shared';
import {
  applyDefaultVatRate,
  computeLineItemAmounts,
  computeTotals,
  validateDraftForSend,
} from '@invoice-agent/shared';
import { callClaude } from '../services/claudeClient';

export const agentRouter = Router();

// POST /agent/parse
agentRouter.post('/parse', async (req, res) => {
  try {
    const { message, draft, context } = req.body as AgentParseRequest;

    let agentResponse;
    try {
      agentResponse = await callClaude(message, draft);
    } catch (firstErr) {
      console.error('[agent] First Claude call failed, retrying:', firstErr);
      try {
        agentResponse = await callClaude(message, draft);
      } catch (secondErr) {
        console.error('[agent] Second Claude call failed:', secondErr);
        return res.json({
          assistantMessage:
            "I couldn't parse that — try rephrasing your request.",
          invoicePatch: {},
          missingRequiredFields: [],
        });
      }
    }

    // Apply patch to draft server-side for validation
    const mergedDraft = { ...draft };
    if (agentResponse.invoicePatch) {
      const patch = agentResponse.invoicePatch;
      if (patch.customer) {
        mergedDraft.customer = { ...(mergedDraft.customer || {}), ...patch.customer } as any;
      }
      if (patch.lineItems !== undefined) mergedDraft.lineItems = patch.lineItems;
      if (patch.currency !== undefined) mergedDraft.currency = patch.currency;
      if (patch.issueDate !== undefined) mergedDraft.issueDate = patch.issueDate;
      if (patch.dueDate !== undefined) mergedDraft.dueDate = patch.dueDate;
      if (patch.dueInDays !== undefined) mergedDraft.dueInDays = patch.dueInDays;
      if (patch.notes !== undefined) mergedDraft.notes = patch.notes;
      if (patch.templateId !== undefined) mergedDraft.templateId = patch.templateId;
      if (patch.paymentPreference !== undefined)
        mergedDraft.paymentPreference = patch.paymentPreference;
      if (patch.locale !== undefined) mergedDraft.locale = patch.locale;
      if (patch.metadata !== undefined) mergedDraft.metadata = patch.metadata;
    }

    // Fill defaults
    if (!mergedDraft.paymentPreference) mergedDraft.paymentPreference = 'both';
    if (!mergedDraft.currency && mergedDraft.locale?.toUpperCase() === 'SE') {
      mergedDraft.currency = 'SEK';
    }

    // Apply VAT + compute totals
    const withVat = applyDefaultVatRate(mergedDraft);
    const lineItems = computeLineItemAmounts(withVat.lineItems);
    const totals = computeTotals(lineItems);

    // Server-side validation
    const validation = validateDraftForSend(mergedDraft);

    res.json({
      assistantMessage: agentResponse.assistantMessage,
      invoicePatch: agentResponse.invoicePatch,
      missingRequiredFields: validation.missing,
      suggestedActions: agentResponse.suggestedActions,
    });
  } catch (err) {
    console.error('[agent] parse error:', err);
    res.status(500).json({ error: 'Agent parse failed' });
  }
});
