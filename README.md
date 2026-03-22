# ResumeForge — AI-Powered Resume Intelligence Platform

AI-native SaaS that transforms your resume into a perfectly tailored, ATS-optimized LaTeX PDF for every job application.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15 (App Router), Tailwind CSS, shadcn/ui |
| Auth | Clerk.dev |
| Database | Neon Postgres + Drizzle ORM |
| File Storage | Cloudflare R2 |
| LLM | Anthropic Claude (Haiku + Sonnet) |
| Payments | Stripe |
| LaTeX | Tectonic (Docker on Fly.io) |
| Email | Resend |
| Monorepo | Turborepo + pnpm |

## Project Structure

```
resumeforge/
├── apps/
│   └── web/                  # Next.js 15 application
│       ├── src/
│       │   ├── app/          # App Router pages + API routes
│       │   ├── components/   # React components
│       │   └── lib/          # Utilities, DB, LLM, storage
│       └── drizzle.config.ts
├── packages/
│   ├── shared/               # Shared TypeScript types
│   └── latex/                # LaTeX compilation microservice
│       ├── Dockerfile
│       ├── server.py         # Flask HTTP server
│       └── fly.toml          # Fly.io deployment config
├── turbo.json
└── pnpm-workspace.yaml
```

## Getting Started

### Prerequisites
- Node.js 22+
- pnpm 9.x (`corepack enable && corepack prepare pnpm@9.15.4 --activate`)
- A Neon Postgres database
- A Clerk.dev application
- An Anthropic API key
- A Cloudflare R2 bucket
- A Stripe account

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

```bash
cp apps/web/.env.example apps/web/.env.local
```

Fill in all values in `.env.local`:

```env
# Clerk Auth
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Database
DATABASE_URL=postgresql://...

# Anthropic
ANTHROPIC_API_KEY=sk-ant-...

# Cloudflare R2
CLOUDFLARE_R2_ACCESS_KEY_ID=...
CLOUDFLARE_R2_SECRET_ACCESS_KEY=...
CLOUDFLARE_R2_BUCKET=resumeforge
CLOUDFLARE_R2_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_PRICE_TRANSFORM_5=price_...
STRIPE_PRICE_TRANSFORM_15=price_...
STRIPE_PRICE_PULSE_MONTHLY=price_...
STRIPE_PRICE_PULSE_ANNUAL=price_...

# LaTeX Service
LATEX_SERVICE_URL=http://localhost:8081  # or Fly.io URL in production
LATEX_SERVICE_SECRET=your-secret

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Run database migrations

```bash
pnpm db:generate
pnpm db:migrate
```

### 4. Start development server

```bash
pnpm dev
```

The app runs at http://localhost:3000.

### 5. Deploy LaTeX microservice (optional for local dev)

```bash
cd packages/latex
fly auth login
fly launch --no-deploy
fly secrets set LATEX_SERVICE_SECRET=your-secret
fly deploy
```

For local testing without Fly.io, you can skip the render step — the Transform flow will still work for parsing and alignment.

## Stripe Setup

Create these products in your Stripe dashboard:

| Product | Price | Mode |
|---------|-------|------|
| Transform Pack 5 | $9 one-time | payment |
| Transform Pack 15 | $19 one-time | payment |
| Pulse Monthly | $19/month | subscription |
| Pulse Annual | $149/year | subscription |

Set the price IDs in `.env.local`.

For webhooks (local): `stripe listen --forward-to localhost:3000/api/webhooks/stripe`

## Core Features

### Resume Transform Flow
1. Upload PDF/DOCX/TXT → parsed to JSON by Claude Haiku
2. Paste job description → Claude Sonnet rewrites bullets to match JD keywords
3. Tectonic compiles LaTeX to PDF → stored in R2 → signed URL returned

### Credit Pulse Model
- **Free (Spark):** 5 lifetime Transforms + 1 ATS score/day
- **Transform Pack:** $9 (5) or $19 (15) — never expire
- **Pulse Monthly:** $19/mo — 30 Transforms + unlimited ATS + Recruiter Finder
- **Pulse Annual:** $149/yr — all Pulse features + priority queue

### ATS Scorer
5-dimension scoring (keyword match 30%, formatting 20%, quantification 20%, completeness 15%, readability 15%). Rule-based fallback if LLM fails.

### Fresh Jobs Feed
Client-side LinkedIn URL builder using `f_TPR=r3600` (1hr), `f_TPR=r7200` (2hr), `f_TPR=r86400` (24hr) parameters. Zero server cost.

## API Routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/resume/parse` | POST | Upload file → parsed ResumeJSON |
| `/api/resume/align` | POST | Resume + JD → aligned resume + ATS score |
| `/api/resume/render` | POST | Aligned resume → compiled PDF URL |
| `/api/ats` | POST | Score resume (free: 1/day, paid: unlimited) |
| `/api/jobs` | GET | Build LinkedIn recency filter URL |
| `/api/outreach` | POST | Generate recruiter connection message |
| `/api/checkout` | POST | Create Stripe checkout session |
| `/api/webhooks/stripe` | POST | Handle Stripe payment events |
| `/api/user/credits` | GET | User's Transform balance + subscription |

## Deployment

### Frontend (Vercel)
1. Connect your GitHub repo to Vercel
2. Set all env vars in Vercel dashboard
3. Deploy — Next.js auto-detected

### LaTeX Service (Fly.io)
```bash
cd packages/latex
fly deploy
```

### Database (Neon)
Use the Neon Console to create a project, then run migrations.

## Cost Estimate (Pilot, 2000 Transforms/month)
- Vercel: $0 (free tier)
- Neon: $0 (free tier)
- Cloudflare R2: $0 (< 10GB)
- Clerk: $0 (< 10k MAU)
- Fly.io: $0-5
- Claude API: $10-30
- Stripe fees: ~$15 at $500 MRR
- **Total: ~$25-50/month**
