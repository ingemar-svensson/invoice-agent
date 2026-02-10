# MASTER_BUILD_TASK.md — Invoicing AI Agent (One-Shot / Vibe-Coding Spec)

This is a single “mega task file” intended to enable a one-shot implementation in Cursor.

---

## 0) Goal & MVP Definition of Done

### Product goal
A conversational invoicing app that:
- Creates invoice drafts via chat (Claude Opus 4.6)
- Previews invoice using structured templates (Lexical-based editor, but MVP uses controlled blocks + Lexical for rich text areas)
- Blocks sending until required fields are present
- On send: assigns invoice number, generates SolvaPay card payment link and/or bank payment details, renders HTML + PDF snapshot (immutable), sends email, stores invoice in Mongo
- Webhook marks invoice paid
- Accounting adapter framework runs (MVP: Mock adapter) and stores externalRefs

### MVP Definition of Done
✅ Create invoice via chat → draft persisted  
✅ Preview rendered from template + draft  
✅ Review gating blocks send if missing fields  
✅ Send: payment link(s) generated, HTML+PDF snapshot stored, email sent/logged  
✅ Payment webhook marks invoice “paid” and creates Payment record  
✅ Accounting adapter invoked on send and on pay (mock)  
✅ Template list + edit footer/labels + set default  
✅ Deployable to GCP Cloud Run (API) and Vercel (web) or Cloud Run (web)

---

## 1) Tech Stack Requirements

### Frontend (apps/web)
- Next.js (App Router)
- React
- Chakra UI
- IBM Carbon Icons
- TypeScript
- Lexical editor (for template rich text fields)
- .env configuration

### Backend (apps/api)
- Node.js + TypeScript
- Serverless functions suitable for GCP Cloud Run (single HTTP service is fine)
- MongoDB
- Claude Opus 4.6 integration
- .env configuration
- PDF generation: Playwright/Chromium (recommended for deterministic HTML->PDF)

### Repo Structure (required)
Monorepo:
/apps/web
/apps/api
/packages/shared

Workspace manager: pnpm recommended.

---

## 2) Environment Variables

### apps/web/.env.local
- NEXT_PUBLIC_API_BASE_URL=http://localhost:8080

### apps/api/.env
- PORT=8080
- MONGO_URI=mongodb://...
- ORG_ID_DEFAULT=demo-org
- CLAUDE_API_KEY=...
- SOLVAPAY_SECRET_KEY=... (for real integration; MVP can stub)
- BANK_ACCOUNT_HOLDER=SolvaPay Demo AB
- BANK_IBAN=SE...
- BANK_BIC=... (optional)
- APP_PUBLIC_BASE_URL=http://localhost:3000 (used for PDF links, etc.)
- EMAIL_MODE=log|smtp|sendgrid  (default log)
- SMTP_HOST=...
- SMTP_PORT=...
- SMTP_USER=...
- SMTP_PASS=...
- EMAIL_FROM=...
- PDF_STORAGE_MODE=local|gcs (default local)

---

## 3) Shared Package Contracts (packages/shared)

### 3.1 Types (packages/shared/src/types.ts)
Implement these types exactly (or superset):

#### Money
- amount: number
- currency: string

#### Customer
- name: string
- email?: string
- address?: {
  line1?: string
  line2?: string
  city?: string
  postalCode?: string
  country?: string
}
- vatNumber?: string
- orgNumber?: string

#### LineItem
- description: string
- quantity: number
- unitPrice: number
- vatRate?: number  (e.g., 0.25)
- amount?: number   (computed)

#### Totals
- subtotal: number
- vatTotal: number
- total: number

#### InvoiceDraft (partial allowed)
- customer?: Customer
- lineItems: LineItem[]
- currency?: string
- issueDate?: string (ISO)
- dueDate?: string (ISO)
- dueInDays?: number
- notes?: string
- templateId?: string
- paymentPreference?: 'card'|'bank'|'both'
- locale?: string
- metadata?: Record<string,string>

#### PaymentInfo
- card?: { url: string }
- bank?: { accountHolder: string; iban: string; bic?: string; reference: string }
- qrDataUrl?: string

#### ExternalRef
- platform: string
- externalId: string
- syncState?: 'ok'|'pending'|'error'
- syncedAt?: string
- error?: string

#### Invoice (persisted)
- _id: string
- orgId: string
- status: 'draft'|'sent'|'paid'|'void'
- invoiceNumber?: string
- customer: Customer
- lineItems: LineItem[]
- totals: Totals
- currency: string
- issueDate: string
- dueDate: string
- templateId: string
- paymentPreference: 'card'|'bank'|'both'
- payment?: PaymentInfo
- externalRefs: ExternalRef[]
- rendered?: { html?: string; pdfUrl?: string; snapshotAt?: string }
- sentAt?: string
- sentTo?: string
- sendStatus?: 'ok'|'error'
- sendError?: string
- createdAt: string
- updatedAt: string

#### TemplateRenderModel + blocks
TemplateRenderModel:
- branding: {
    companyName?: string
    companyAddress?: string
    logoUrl?: string
    primaryColor?: string
    fontFamily?: string
    footerText?: string
  }
- blocks: Array<Block>

Block:
- id: string
- type: 'header'|'customer'|'invoiceMeta'|'lineItemsTable'|'totals'|'payment'|'notes'|'footer'
- props?: Record<string, any>

Template:
- _id: string
- orgId: string
- name: string
- locale?: string
- schemaVersion: number
- lexicalState?: any
- renderModel: TemplateRenderModel
- isDefault?: boolean
- deletedAt?: string
- createdAt: string
- updatedAt: string

#### Payment (record)
Payment:
- _id: string
- orgId: string
- invoiceId: string
- provider: 'solvapay'|'bank'
- method: 'card'|'bank'
- amount: number
- currency: string
- status: 'created'|'succeeded'|'failed'
- providerRef?: string
- createdAt: string

### 3.2 API Contracts (packages/shared/src/contracts.ts)
Agent:
- AgentParseRequest:
  - message: string
  - draft: InvoiceDraft
  - context?: { orgId: string; nowISO: string }

- AgentParseResponse:
  - assistantMessage: string
  - invoicePatch: Partial<InvoiceDraft>
  - missingRequiredFields: string[]
  - suggestedActions?: Array<{ type: string; label: string }>

Rendering:
- RenderHtmlRequest: { template: TemplateRenderModel; invoice: InvoiceDraft & { totals?: Totals; payment?: PaymentInfo; invoiceNumber?: string } }
- RenderHtmlResponse: { html: string }
- RenderPdfRequest: { html: string; invoiceId?: string }
- RenderPdfResponse: { pdfUrl: string }

### 3.3 Validation & Computation (packages/shared/src/validation.ts)
Implement:
- computeLineItemAmounts(lineItems): LineItem[]
- computeTotals(lineItems): Totals
- applyDefaultVatRate(draft): InvoiceDraft (if locale=SE and vat missing => 0.25 for items)
- validateDraftForSend(draft): { ok: boolean; missing: string[] }

Required fields for send (missing list should use dot paths):
- customer.name
- customer.email
- lineItems
- currency
- dueDate (or dueInDays)
- templateId
- paymentPreference

---

## 4) Backend Implementation (apps/api)

### 4.1 API Server Skeleton
- Express or similar
- `app.listen(process.env.PORT || 8080)`
- `dotenv/config` loaded
- JSON body parsing
- CORS enabled for web dev

Routes:
- GET /health -> { ok: true }

### 4.2 MongoDB Connection
Collections:
- templates
- invoices
- payments
- counters (invoice numbering)

All documents must include orgId = ORG_ID_DEFAULT (MVP).

### 4.3 Seeding Default Templates (on server startup)
If templates collection empty for org:
- Insert two templates:
  1) Modern Nordic
  2) Simple Clean
Both must include required blocks:
- header, customer, invoiceMeta, lineItemsTable, totals, payment, footer
And branding with defaults.

Mark one as isDefault=true.

---

## 5) Backend Endpoints (required)

### 5.1 Templates
- GET /templates
  - returns all non-deleted templates for org
- POST /templates
  - body: { name, renderModel, lexicalState?, locale?, isDefault? }
  - if isDefault=true: unset others
- GET /templates/:id
- PUT /templates/:id
  - same as create; if isDefault=true unset others
- DELETE /templates/:id
  - soft delete: set deletedAt

### 5.2 Invoices (Draft lifecycle)
- POST /invoices/draft
  - body: InvoiceDraft (partial allowed)
  - behavior:
    - fill defaults:
      - issueDate = now (ISO date)
      - lineItems default []
      - templateId = default template if not provided
      - paymentPreference default 'both'
      - currency default 'SEK' if locale=SE
      - if dueInDays exists -> set dueDate deterministically
      - if no dueDate and no dueInDays -> default dueInDays=14
    - applyDefaultVatRate
    - compute totals
    - persist Invoice with status='draft'
    - return Invoice

- PUT /invoices/:id/draft
  - body: Partial<InvoiceDraft>
  - merge into existing draft (only if status='draft')
  - recompute dueDate if dueInDays changed and dueDate not explicitly set
  - applyDefaultVatRate
  - compute totals
  - return updated Invoice

- GET /invoices/:id
- GET /invoices
  - list by updatedAt desc, limit 50

### 5.3 Agent
- POST /agent/parse
  - body: AgentParseRequest
  - behavior:
    1) Call Claude with system prompt + user message + current draft
    2) Claude returns strict JSON AgentParseResponse (must parse)
    3) Server applies invoicePatch to draft (server-side merge)
    4) Server fills defaults (dates/currency/template/paymentPreference)
    5) Server computes totals/validation
    6) Return assistantMessage + invoicePatch (from Claude) + computed missingRequiredFields (from server validation)
  - retry once on Claude failure

### 5.4 Rendering
- POST /render/html
  - body: RenderHtmlRequest
  - output: { html }
  - deterministic HTML generator: must render all required blocks

- POST /render/pdf
  - body: RenderPdfRequest
  - output: { pdfUrl }
  - Use Playwright to render PDF
  - Storage MVP:
    - Save to /tmp or /apps/api/public/pdfs/{invoiceId}.pdf
    - Serve static route /static/pdfs/...
    - Return pdfUrl = `${APP_PUBLIC_BASE_URL}/static/pdfs/${filename}` OR api base (if serving from api)

### 5.5 Send Invoice (Critical)
- POST /invoices/:id/send
  - behavior:
    1) Load invoice; must be status='draft'
    2) validateDraftForSend; if not ok => 400 { missing }
    3) Assign invoiceNumber:
       - Use counters collection per org/year
       - Format: INV-YYYY-000001
    4) Create payment info based on paymentPreference:
       - card: create SolvaPay payment link (MVP can stub to https://pay.local/{invoiceId})
       - bank: generate reference = invoiceNumber (or invoiceNumber stripped)
         include IBAN/account holder from env
       - store in invoice.payment
    5) Render HTML snapshot (use /render/html logic)
    6) Render PDF snapshot (use /render/pdf logic)
    7) Store invoice.rendered.html, invoice.rendered.pdfUrl, snapshotAt
    8) Send email:
       - If EMAIL_MODE=log: log payload and set sendStatus=ok
       - If smtp: use nodemailer
    9) Set status='sent', sentAt, sentTo, sendStatus
    10) Trigger accounting adapter createInvoice() (mock)
    11) Return updated Invoice

### 5.6 Payments Webhook (SolvaPay)
- POST /payments/webhook/solvapay
  - body: provider-specific
  - MVP:
    - accept { invoiceId, status, providerRef, amount, currency }
  - behavior:
    - verify signature if available (optional in MVP)
    - if status=succeeded:
      - mark invoice status='paid' (only if sent)
      - create Payment record
      - call accounting adapter markAsPaid()
  - return { ok: true }

---

## 6) Claude Opus 4.6 Integration Details

### 6.1 Claude client
Implement a small client:
- Takes system prompt, user message, current draft JSON
- Requests strict JSON output

### 6.2 System prompt requirements
The system prompt must instruct:
- Output ONLY JSON matching AgentParseResponse
- invoicePatch must ONLY include fields present in InvoiceDraft
- Do NOT compute totals
- Ask for missing required fields in assistantMessage
- Use ISO dates only if explicitly given; otherwise set dueInDays

### 6.3 Suggested agent behavior examples
- "Invoice Acme AB for 10 hours at 1000 SEK, due in 14 days, send to billing@acme.se"
  - invoicePatch: customer.name, customer.email, lineItems[0], currency=SEK, dueInDays=14, paymentPreference (if inferred)
- "Change it to 12 hours"
  - invoicePatch updates quantity only

---

## 7) Accounting Adapter Framework

### Interface
createInvoice(invoice: Invoice): Promise<{ externalId: string }>
markAsPaid(externalId: string, payment: Payment): Promise<void>


### MVP adapter
- MockAccountingAdapter:
  - createInvoice returns externalId = `mock-${invoice._id}`
  - markAsPaid logs

Store result in invoice.externalRefs:
- platform: 'mock'
- externalId
- syncState: 'ok'
- syncedAt

---

## 8) Frontend Implementation (apps/web)

### 8.1 App pages
- /dashboard
  - button: New invoice
  - list: last 10 invoices
- /invoices/new
  - Chat panel
  - Preview panel
  - Review & Send panel (blocking)
- /invoices/[invoiceId]
  - invoice status, preview snapshot, pdf link, payment status
- /templates
  - list templates
  - create/duplicate/delete/edit
- /templates/[templateId]
  - template editor (MVP controlled blocks + Lexical for footer/notes)
- /settings/payments (optional)
  - show bank details (read-only from env for MVP)

### 8.2 UI components (Chakra + Carbon Icons)
Required:
- ChatMessageList
- ChatInput
- InvoicePreview
- ReviewPanel
- TemplateList
- TemplateEditor

### 8.3 Chat workflow (in /invoices/new)
State:
- draft: InvoiceDraft
- messages: { role: 'user'|'assistant', content: string }[]
- missing: string[]
- activeTemplate: Template

Flow:
1) On load:
   - fetch default template
   - create draft via POST /invoices/draft with { templateId, locale:'SE', currency:'SEK', paymentPreference:'both', lineItems:[] }
   - store returned invoiceId and invoice snapshot
2) User sends message:
   - POST /agent/parse with { message, draft }
   - apply invoicePatch locally (merge)
   - call PUT /invoices/:id/draft with patch (persist)
   - update missing fields from response
   - fetch /render/html for preview OR render locally using shared HTML renderer (prefer API for exact)
3) Review panel:
   - Show missing fields in human-friendly labels
   - Disable Send if missing not empty

### 8.4 Review & Send
- Button Send -> POST /invoices/:id/send
- After success:
  - navigate to /invoices/[invoiceId]

### 8.5 Template editor
MVP requirements:
- Template name editable
- Branding fields editable:
  - companyName, companyAddress, logoUrl, footerText
- Blocks list displayed (fixed required blocks)
- For footerText and notes block, use Lexical rich text editor
- Save -> PUT /templates/:id

---

## 9) HTML Rendering Requirements (shared or API)

Implement a deterministic renderer in API:
- Input: TemplateRenderModel + invoice data
- Output: a full HTML document string with inline CSS

Rendering must include:
- Header with company info + logo
- Customer block
- Invoice meta: invoice number (if exists), issueDate, dueDate
- Items table:
  - columns: Description, Qty, Unit Price, VAT, Amount
- Totals block:
  - subtotal, vatTotal, total
- Payment block:
  - if card url present: show button-style link
  - if bank present: show IBAN + reference
- Footer text

CSS:
- A4 page settings
- predictable fonts
- table borders
- spacing
- print-friendly

---

## 10) PDF Generation (API)
Use Playwright:
- Launch chromium (headless)
- Set content HTML
- `page.pdf({ format: 'A4', printBackground: true })`
Store PDF and serve via static route.

---

## 11) Email Sending (API)
Modes:
- EMAIL_MODE=log (default):
  - console.log full email payload
- EMAIL_MODE=smtp:
  - nodemailer with SMTP_* env

Email contents:
- Subject: `Invoice {invoiceNumber} from {companyName}`
- Body (simple HTML):
  - Total + currency
  - Due date
  - Card payment link (if present)
  - Bank details + reference (if present)
  - PDF link

---

## 12) Error Handling Rules
- Claude call fails: retry once; if still fails return assistantMessage="I couldn’t parse that—try rephrasing."
- Send fails at any step:
  - keep invoice in draft
  - return 500 with meaningful message
- If PDF fails but email/log succeeds:
  - treat send as failed (MVP) to keep invariants

---

## 13) Testing / Smoke Checks

### API smoke script (manual or minimal test)
1) GET /health
2) GET /templates
3) POST /invoices/draft
4) POST /agent/parse with sample message
5) PUT /invoices/:id/draft
6) POST /render/html
7) POST /invoices/:id/send
8) POST /payments/webhook/solvapay { invoiceId, status:"succeeded", ... }
9) GET /invoices/:id verify status paid

### Web smoke checklist
- Create invoice from /invoices/new
- Preview updates after each message
- Missing fields displayed; Send disabled
- After providing email, Send enabled
- Send navigates to invoice detail with pdf link
- Simulate webhook and refresh detail shows paid

---

## 14) Deployment Requirements (Cloud Run)
- Dockerfile for apps/api
- Expose PORT
- Include Playwright dependencies if using Playwright PDF
- Mongo accessible from Cloud Run
- Web deployed separately (Vercel recommended):
  - NEXT_PUBLIC_API_BASE_URL set to Cloud Run URL

---

## 15) Implementation Order (do in this exact order)
1) Monorepo bootstrap (web + api + shared)
2) Shared types + validation
3) API + Mongo + seed templates
4) Templates CRUD
5) Invoices draft CRUD + deterministic totals
6) HTML render endpoint + web preview wired
7) Claude parse endpoint + web chat wired
8) Send endpoint (numbering + payment + render snapshot + email log)
9) PDF generation
10) Webhook pay marking + Payment record
11) Mock accounting adapter invoked on send & pay
12) UI polish (template editor footer Lexical)
13) Deploy configs

---

## 16) Hard Requirements / Non-Negotiables
- No “send” without validation passing
- Snapshot HTML+PDF is immutable after send
- Totals are never trusted from AI
- Every invoice belongs to orgId
- Use shared contracts across FE/BE
- Keep MVP simple: one payment provider path (SolvaPay stub ok), one accounting adapter (mock ok)

---

## 17) Sample Data (use for dev)
Default locale: SE
Default currency: SEK
Default VAT: 25%

Example user input:
- "Invoice Acme AB for 10 hours consulting at 1000 SEK, net 14. Send to billing@acme.se. Card and bank."
Expected: draft with customer, one line item, currency SEK, due in 14 days, payment both, missing empty.

---

## 18) What to Stub vs Implement Fully (MVP choices)
- SolvaPay: STUB payment link generation unless you already have API docs in repo
- Accounting integrations: MOCK adapter only
- Email: LOG mode default; SMTP optional
- PDF storage: local static route

---

## 19) Deliverables Checklist (final)
- ✅ apps/web runs locally and calls API
- ✅ apps/api runs locally and connects Mongo
- ✅ templates seeded + editable
- ✅ invoice created/updated via chat
- ✅ preview works via render/html
- ✅ send creates invoiceNumber + payment + snapshots + email log
- ✅ webhook marks paid
- ✅ invoice detail shows state and pdf link

END.