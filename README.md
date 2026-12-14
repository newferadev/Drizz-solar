# Drizz Solar

A solar installation and energy management platform for a Lagos, Nigeria solar business. It contains a public website, a load-based solar calculator, enquiry and inspection booking, quotations, a customer portal, and a private admin dashboard.

Architecture, data model, route map and design direction: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Stack

- **Web:** React 18, Vite 5, TypeScript, Tailwind CSS 3, Base UI (shadcn-style components), Framer Motion, TanStack Query, React Hook Form, Zod, Zustand, Recharts, Sonner.
- **API:** Node.js, Express 4, TypeScript, Prisma 6, PostgreSQL 16, JWT access and refresh tokens, Zod, Helmet, rate limits.
- **Services:** Resend (transactional email), Paystack (payments), Cloudinary (uploads).

## Repository

```text
apps/
  web/                 React public site, customer portal and admin console
  api/                 Express API, Prisma schema, migration and seed
packages/
  shared/              Calculator engine, formatting and business content
  validation/          Shared Zod request schemas
  types/               Shared TypeScript contracts
docs/ARCHITECTURE.md   Architecture, ERD summary, route map and roadmap
docs/DEPLOYMENT.md     Vercel web + Heroku API deployment guide
scripts/smoke.sh       Local API smoke checks
```

## Quick start

Requirements: Node.js 22+, pnpm 11+, PostgreSQL 14+ (local install or Neon).

```bash
pnpm install
cp .env.example .env
# set JWT secrets and DATABASE_URL in .env
pnpm db:migrate
pnpm db:seed
pnpm dev
```

- Web: http://127.0.0.1:5173
- API health: http://127.0.0.1:4000/api/health

## Database

This project does not use Docker. Point `DATABASE_URL` at any PostgreSQL instance.

**Local PostgreSQL** (default port 5432):

```bash
createdb drizz_solar
# DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@127.0.0.1:5432/drizz_solar?schema=public"
```

If port 5432 is already used by another local PostgreSQL, start a second cluster on another port, or use the port your instance listens on. Only `DATABASE_URL` must match.

**Neon** (future migration):

1. Create a project at [neon.tech](https://neon.tech) and copy the connection string.
2. Set `DATABASE_URL` to the Neon string with `?sslmode=require`.
3. Run `pnpm db:migrate` (development) or `pnpm --filter @solar/api exec prisma migrate deploy` (production).
4. Run `pnpm db:seed` only if you want the demo records.

Use the direct (non-pooled) Neon host for migrations, and the pooled host for the running API if you enable pooling. Keep `DATABASE_URL` server-side; the browser never receives it.

Generate secure JWT values:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Demo accounts

The seed creates clearly labelled `DEMO` records with `.test` email addresses. Delete or replace them before production.

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@example.com` | `ChangeMe123!` |
| Customer | `demo@drizzsolar.test` | `Customer123!` |

Change these credentials before any public deployment.

## Environment

All secrets stay on the server. The browser only receives `VITE_*` values.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (pooled host on Neon) |
| `DIRECT_URL` | Direct (non-pooled) PostgreSQL host, used for migrations on Neon |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Token signing secrets, at least 32 random characters |
| `WEB_URL`, `API_URL` | Public application URLs used in links and CORS |
| `CORS_ORIGINS` | Comma-separated allowed web origins |
| `RESEND_API_KEY` | Resend API key |
| `EMAIL_FROM` | Verified Resend sender, for example `Drizz Solar <hello@yourdomain.com>` |
| `ADMIN_NOTIFICATION_EMAIL` | Inbox for new enquiries, payments and project changes |
| `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY` | Paystack keys |
| `PAYSTACK_CURRENCY` | Defaults to `NGN` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Signed direct uploads |
| `BUSINESS_*` | Business name, phone, WhatsApp, email and address fallbacks |
| `VITE_API_URL` | Optional API base URL; leave unset in production to use the same-origin `/api` rewrite |

When Resend is not configured, emails are logged in the API console and recorded in `EmailLog` with status `SKIPPED`. No email is silently lost.

## Push notifications

The API sends Web Push messages with VAPID keys. The browser shows them in the operating system notification area, so they arrive even when the site is closed. No app store account is needed.

1. Generate a key pair: `npx web-push generate-vapid-keys`.
2. Set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` (for example `mailto:hello@drizzsolar.ng`) in `.env`.
3. Restart the API. The public key is given to the browser by `GET /api/notifications/push/public-key`, so the browser never needs the private key.
4. Sign in, open **Notifications** (portal or admin), then press **Turn on notifications** and **Send test**.

Every `notifyUser` call also sends a push. That covers quotations, payments, invoices, project changes, support replies, maintenance and warranty updates. New website enquiries, inspection requests, contact messages and support tickets also notify admins by push.

- Each device saves its own subscription. A user can turn push on or off per device.
- Dead subscriptions (HTTP 404/410) are deleted automatically.
- On iPhone and iPad, the user must add the site to the Home Screen first. iOS only allows push for installed web apps.
- The site must be served over HTTPS in production. Browsers allow `localhost` and `127.0.0.1` in development.

## Email workflow

Resend is used for welcome, verification, password reset, enquiry confirmation, admin enquiry alert, quotation sent, inspection booking, payment confirmation, invoice notice, project status updates, installation completion, warranty and support updates. Customer and admin messages are sent from the API only.

## Paystack

1. Add the secret and public keys to `.env`.
2. Set the webhook URL in the Paystack dashboard to `https://your-api-domain.com/api/payments/webhook`.
3. Keep `PAYSTACK_SECRET_KEY` server-side.

Payments are initialized on the server, verified with Paystack before any status change, and webhook signatures are checked against the raw request body. Webhook handling is idempotent. A browser redirect alone never marks a payment successful.

## Cloudinary

Set the three Cloudinary variables. Uploads use a server-generated signature and expire quickly. Supported customer files include images, videos and PDF documents, within validation limits.

## Scripts

```bash
pnpm dev            # API and web together
pnpm dev:web        # web only
pnpm dev:api        # API only
pnpm build          # production builds for API and web
pnpm typecheck      # TypeScript checks
pnpm db:generate    # Prisma client
pnpm db:migrate     # create/apply development migration
pnpm db:push        # push schema without a migration
pnpm db:seed        # demo data
pnpm db:studio      # Prisma Studio
pnpm test           # calculator tests (web runs with --passWithNoTests)
bash scripts/smoke.sh  # API smoke checks against a running dev API
```

## Functional coverage

- Public: home, eight solution pages, project gallery with filters, about, contact, FAQ, legal pages, calculator, guest quotation review.
- Calculator: editable appliance load, quantity and hours; start-up surge; simultaneous backup load; depth of discharge; inverter and wiring efficiency; Lagos peak-sun and performance ratio; inverter, battery, panel and cost bands; save, quote, inspection and WhatsApp actions.
- Enquiries: unique references, calculator association, status and priority workflow, internal notes, inspection scheduling, conversion to quotation.
- Quotations: itemised builder, catalogue pricing, discount and tax, PDF, secure public token, customer accept/reject, project and deposit invoice creation for linked customers.
- Customer portal: summary, enquiries, quotations, projects and milestones, invoices, Paystack payments, support tickets with uploads, maintenance, warranties, notifications and profile.
- Admin: dashboard analytics, enquiries, customers, quotations, inspections, projects and milestones, equipment, photos, expenses, sign-off, payments, invoices, products, inventory, staff, support, maintenance, warranties, reviews, reports, email log and settings.
- Security: bcrypt hashing, short access tokens, rotating refresh tokens, httpOnly refresh cookie, role checks, ownership checks, Zod validation, rate limits, Helmet, CORS allow-list, audit logs, signed webhooks and protected PDF downloads.

## Verified locally

- Prisma schema migration and seed complete.
- API and web production builds complete.
- Both TypeScript projects pass `tsc --noEmit`.
- API smoke checks pass for health, public content, calculator, admin login and modules, customer login and portal modules, enquiry creation, and rejection of unauthenticated admin access.
- Calculator unit tests pass (4 tests: load separation, surge, battery sizing, solar sizing and budget comparison).
- Quotation and invoice PDFs stream as `application/pdf` with the correct access checks.
- Public homepage and admin dashboard render in the local browser with live API data.

## Not verified without credentials

- Live Resend delivery (templates and logs were exercised with the development fallback).
- Live Paystack checkout, verification and webhook delivery.
- Live Cloudinary uploads.
- Real customer email verification and password reset delivery.

## Production notes

Deployment instructions for the Vercel web app and Heroku API: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

- Replace all placeholder business details, demo accounts and demo records.
- Use a managed PostgreSQL database such as Neon and run `prisma migrate deploy`.
- Set `NODE_ENV=production`, strong JWT secrets, exact CORS origins and HTTPS.
- Configure the Paystack webhook and a verified Resend sending domain.
- Publish only real projects and moderated reviews. The public site intentionally shows empty states when no verified records exist.
- The calculator is a preliminary estimate, not an engineering design. Final sizing requires a site assessment.
