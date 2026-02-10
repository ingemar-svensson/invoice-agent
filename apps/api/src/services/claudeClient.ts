import Anthropic from '@anthropic-ai/sdk';
import type { AgentParseResponse, InvoiceDraft } from '@invoice-agent/shared';

const SYSTEM_PROMPT = `You are an invoicing assistant. The user describes an invoice and you extract structured data.

You MUST respond with ONLY valid JSON matching this exact schema (no markdown, no explanation outside JSON):

{
  "assistantMessage": "string — a friendly confirmation or follow-up question",
  "invoicePatch": { ... partial InvoiceDraft fields ... },
  "missingRequiredFields": ["string array of dot-path field names still missing"],
  "suggestedActions": [{"type": "string", "label": "string"}] // optional
}

Rules:
- invoicePatch must ONLY include fields present in InvoiceDraft: customer, lineItems, currency, issueDate, dueDate, dueInDays, notes, templateId, paymentPreference, locale, metadata
- customer has: name, email, address (line1, line2, city, postalCode, country), vatNumber, orgNumber
- lineItems is an array of: { description, quantity, unitPrice, vatRate }
- Do NOT compute totals or amounts — the server handles that
- Use ISO date strings (YYYY-MM-DD) only when the user specifies an exact date; otherwise use dueInDays
- If the user says "net 14" or "due in 14 days", set dueInDays: 14
- If the user mentions "card", "bank", or "both" for payment, set paymentPreference
- Always list any still-missing required fields: customer.name, customer.email, lineItems, currency, dueDate (or dueInDays), templateId, paymentPreference
- In assistantMessage, confirm what you understood and ask about any missing required fields
- When updating an existing draft, only include the fields that changed in invoicePatch
- If the user says a currency like SEK, USD, EUR etc., include it
- If a locale is apparent (e.g. Swedish context), set locale: "SE"`;

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic({
      apiKey: process.env.CLAUDE_API_KEY,
    });
  }
  return client;
}

export async function callClaude(
  userMessage: string,
  currentDraft: InvoiceDraft
): Promise<AgentParseResponse> {
  const anthropic = getClient();

  const draftContext = JSON.stringify(currentDraft, null, 2);

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2048,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Current invoice draft:\n${draftContext}\n\nUser message: ${userMessage}`,
      },
    ],
  });

  // Extract text content
  const textBlock = response.content.find((b) => b.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('No text response from Claude');
  }

  // Parse JSON — strip any markdown code fences if present
  let jsonStr = textBlock.text.trim();
  if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }

  const parsed = JSON.parse(jsonStr) as AgentParseResponse;
  return parsed;
}
