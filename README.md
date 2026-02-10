# Invoice Agent

A conversational invoicing app that creates invoices via AI chat, previews them with structured templates, and handles the full lifecycle from draft to payment.

## Tech Stack

- **Frontend** (`apps/web`): Next.js (App Router), Chakra UI, Carbon Icons, Lexical
- **Backend** (`apps/api`): Express, MongoDB, Claude AI, Playwright (PDF)
- **Shared** (`packages/shared`): Types, contracts, validation

## Project Structure

```
invoice-agent/
├── apps/
│   ├── api/            # Express backend
│   │   ├── src/
│   │   │   ├── index.ts          # Server entry
│   │   │   ├── db.ts             # MongoDB connection + schemas
│   │   │   ├── seed.ts           # Default template seeding
│   │   │   ├── routes/
│   │   │   │   ├── templates.ts  # Template CRUD
│   │   │   │   ├── invoices.ts   # Invoice lifecycle + send
│   │   │   │   ├── agent.ts      # Claude AI parse
│   │   │   │   ├── render.ts     # HTML + PDF rendering
│   │   │   │   └── payments.ts   # Payment webhook
│   │   │   └── services/
│   │   │       ├── claudeClient.ts
│   │   │       ├── htmlRenderer.ts
│   │   │       ├── pdfGenerator.ts
│   │   │       ├── emailService.ts
│   │   │       ├── paymentService.ts
│   │   │       ├── invoiceNumbering.ts
│   │   │       └── accountingAdapter.ts
│   │   └── Dockerfile
│   └── web/            # Next.js frontend
│       ├── app/
│       │   ├── dashboard/
│       │   ├── invoices/new/
│       │   ├── invoices/[invoiceId]/
│       │   ├── templates/
│       │   └── templates/[templateId]/
│       └── components/
│           ├── AppShell.tsx
│           ├── ChatInput.tsx
│           ├── ChatMessageList.tsx
│           ├── InvoicePreview.tsx
│           ├── ReviewPanel.tsx
│           └── RichTextEditor.tsx
└── packages/
    └── shared/         # Shared types, contracts, validation
        └── src/
            ├── types.ts
            ├── contracts.ts
            └── validation.ts
```

## Setup

### Prerequisites

- Node.js >= 18
- pnpm
- MongoDB running locally (default: `mongodb://localhost:27017/invoice-agent`)

### Install

```bash
pnpm install
```

### Configure

Edit the environment files:

**`apps/api/.env`**:
```
PORT=8080
MONGO_URI=mongodb://localhost:27017/invoice-agent
ORG_ID_DEFAULT=demo-org
CLAUDE_API_KEY=your-claude-api-key
BANK_ACCOUNT_HOLDER=SolvaPay Demo AB
BANK_IBAN=SE0000000000000000000000
APP_PUBLIC_BASE_URL=http://localhost:8080
EMAIL_MODE=log
```

**`apps/web/.env.local`**:
```
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
```

### Run

```bash
# Build shared package first
pnpm build:shared

# Start both API and web in parallel
pnpm dev
```

Or run individually:

```bash
pnpm dev:api   # API on :8080
pnpm dev:web   # Web on :3000
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/templates` | List templates |
| POST | `/templates` | Create template |
| GET | `/templates/:id` | Get template |
| PUT | `/templates/:id` | Update template |
| DELETE | `/templates/:id` | Soft-delete template |
| POST | `/invoices/draft` | Create invoice draft |
| PUT | `/invoices/:id/draft` | Update draft |
| GET | `/invoices/:id` | Get invoice |
| GET | `/invoices` | List invoices |
| POST | `/invoices/:id/send` | Send invoice |
| POST | `/agent/parse` | AI chat parse |
| POST | `/render/html` | Render invoice HTML |
| POST | `/render/pdf` | Render invoice PDF |
| POST | `/payments/webhook/solvapay` | Payment webhook |

## Deployment

### API (Cloud Run)

```bash
# Build from repo root
docker build -f apps/api/Dockerfile -t invoice-agent-api .

# Run locally
docker run -p 8080:8080 --env-file apps/api/.env invoice-agent-api
```

Deploy to GCP Cloud Run:
```bash
gcloud builds submit --tag gcr.io/YOUR_PROJECT/invoice-agent-api
gcloud run deploy invoice-agent-api \
  --image gcr.io/YOUR_PROJECT/invoice-agent-api \
  --port 8080 \
  --set-env-vars "MONGO_URI=...,CLAUDE_API_KEY=..."
```

### Web (Vercel)

```bash
cd apps/web
npx vercel --prod
```

Set `NEXT_PUBLIC_API_BASE_URL` to your Cloud Run API URL in Vercel environment variables.
