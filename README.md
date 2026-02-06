# WebhookVault

A reliable webhook delivery platform with retries, logging, and real-time monitoring.

## Architecture

```
┌─────────────────┐         ┌─────────────────┐
│  Your App       │────────▶│  NestJS API     │
│  (API call)     │         │  (Express)      │
└─────────────────┘         └────────┬────────┘
                                     │
                                     ▼
                            ┌─────────────────┐
                            │  Redis + BullMQ │
                            │  (Job Queue)    │
                            └────────┬────────┘
                                     │
                                     ▼
                            ┌─────────────────┐
                            │  BullMQ Worker  │──────▶ Customer Endpoint
                            │  (Delivery)     │◀────── (success/fail)
                            └────────┬────────┘
                                     │
                                     ▼
                            ┌─────────────────┐
                            │  PostgreSQL     │
                            │  (Prisma ORM)   │
                            └─────────────────┘
                                     ▲
                                     │
                            ┌────────┴────────┐
                            │  Next.js        │
                            │  Dashboard      │
                            └─────────────────┘
```

## Features

- **Reliable Delivery**: Automatic retries with exponential backoff (1s, 2s, 4s, 8s, 16s)
- **HMAC Signatures**: Every webhook is signed for verification
- **Idempotency**: Prevent duplicate deliveries with idempotency keys
- **Real-time Dashboard**: Monitor delivery status and queue health
- **API Key Auth**: Secure API access with hashed keys

## Tech Stack

| Layer      | Technology       |
|------------|------------------|
| API        | NestJS + TypeScript |
| Queue      | BullMQ (Redis)   |
| Database   | PostgreSQL + Prisma |
| Dashboard  | Next.js + Tailwind |
| Auth       | API Keys (HMAC)  |

## Project Structure

```
webhook-vault/
├── apps/
│   ├── api/                 # NestJS backend
│   │   ├── src/
│   │   │   ├── auth/        # API key authentication
│   │   │   ├── common/      # Prisma, crypto utilities
│   │   │   ├── endpoints/   # Webhook endpoint management
│   │   │   ├── deliveries/  # Webhook sending & logs
│   │   │   └── queue/       # BullMQ setup & worker
│   │   └── prisma/
│   │       └── schema.prisma
│   └── dashboard/           # Next.js frontend
│       └── src/
│           ├── app/         # Pages (App Router)
│           └── lib/         # API client
├── packages/
│   └── shared/              # Shared TypeScript types
├── docker-compose.yml       # Local Redis + Postgres
└── package.json             # Workspace root
```

## Getting Started

### Prerequisites

- Node.js 18+
- Docker (for Redis and PostgreSQL)

### Local Development

1. **Clone and install dependencies**

```bash
cd webhook-vault
npm install
```

2. **Start infrastructure**

```bash
npm run docker:up
```

3. **Set up environment**

```bash
cp .env.example .env
```

4. **Initialize database**

```bash
cd apps/api
npx prisma generate
npx prisma db push
cd ../..
```

5. **Start the API**

```bash
npm run dev:api  # Runs on http://localhost:3002
```

6. **Start the dashboard** (in another terminal)

```bash
npm run dev:dashboard
```

7. **Open the dashboard**

Visit http://localhost:3000 and create an API key to get started.

## API Reference

### Authentication

All endpoints require an API key in the Authorization header:

```
Authorization: Bearer wv_live_xxxxx
```

### Endpoints

#### Create Endpoint
```bash
POST /api/endpoints
{
  "url": "https://example.com/webhook",
  "description": "Production webhook"
}
```

Response includes a `secret` for verifying webhook signatures.

#### List Endpoints
```bash
GET /api/endpoints?page=1&pageSize=20
```

#### Send Webhook
```bash
POST /api/webhooks
{
  "endpointId": "clx...",
  "eventType": "order.created",
  "payload": { "orderId": "123", "amount": 99.99 },
  "idempotencyKey": "order-123-created"  // optional
}
```

#### List Deliveries
```bash
GET /api/webhooks/deliveries?status=failed&page=1
```

#### Retry Failed Delivery
```bash
POST /api/webhooks/deliveries/:id/retry
```

#### Get Statistics
```bash
GET /api/webhooks/stats
```

## Verifying Webhook Signatures

When receiving webhooks, verify the signature:

```typescript
import { createHmac } from 'crypto';

function verifyWebhook(
  payload: string,
  signature: string,  // x-webhook-signature header
  secret: string,
  toleranceSeconds = 300
): boolean {
  // Parse signature: t=timestamp,v1=hash
  const parts = signature.split(',').reduce((acc, part) => {
    const [key, value] = part.split('=');
    acc[key] = value;
    return acc;
  }, {} as Record<string, string>);

  const timestamp = parseInt(parts.t, 10);
  const expectedSig = parts.v1;

  // Check timestamp is recent
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestamp) > toleranceSeconds) {
    return false;
  }

  // Verify signature
  const signatureBase = `${timestamp}.${payload}`;
  const computed = createHmac('sha256', secret)
    .update(signatureBase)
    .digest('hex');

  return computed === expectedSig;
}
```

## Deployment (Free Tier)

### Supabase (Database)
1. Create project at supabase.com
2. Get connection string from Settings > Database

### Upstash (Redis)
1. Create database at upstash.com
2. Get Redis URL from console

### Railway or Render (API)
1. Connect your GitHub repo
2. Set environment variables
3. Deploy

### Vercel (Dashboard)
1. Import project
2. Set `NEXT_PUBLIC_API_URL` to your API URL
3. Deploy

## Key Design Decisions

### Why BullMQ?

- Battle-tested at scale (Shopify, Mozilla)
- Built-in retries with backoff
- Job persistence in Redis
- Excellent TypeScript support

### Why Prisma?

- Type-safe database queries
- Easy schema migrations
- Works great with TypeScript

### Why HMAC Signatures?

- Industry standard (Stripe, GitHub use similar)
- Timestamp prevents replay attacks
- Secret never transmitted

### Why Idempotency Keys?

- Prevents duplicate webhook delivery
- Safe retries without side effects
- Critical for payment/order webhooks

## License

MIT
