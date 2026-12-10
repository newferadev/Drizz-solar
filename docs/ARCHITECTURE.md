# Drizz Solar — Architecture

## 1. Product shape

One business. Three surfaces, one API:

```
Public website ─┐
Customer portal ─┼── React SPA (apps/web) ── Axios ── Express API (apps/api) ── PostgreSQL
Admin console ──┘                                      │
                                                       ├── Paystack (payments + webhook)
                                                       ├── Resend (transactional email)
                                                       ├── Cloudinary (signed uploads)
                                                       └── WhatsApp click-to-chat
```

- **Public** — marketing pages, calculator, enquiries, inspection requests, project gallery, reviews.
  Copy uses a light Nigerian voice so the site reads as local, not imported.
- **Customer** — quotations, invoices, payments, project progress, equipment, warranties, support.
- **Admin** — full sales and delivery pipeline, catalogue, stock, staff, reporting, settings.
- Tenant isolation is not needed. Authorization is enforced by role (`ADMIN`, `STAFF`, `CUSTOMER`)
  and by ownership checks on every customer record.

## 2. Monorepo

```
apps/
  api/                    Express + TypeScript + Prisma
    prisma/schema.prisma  normalized PostgreSQL model
    prisma/seed.ts        idempotent development seed
    src/config/           validated environment
    src/lib/              Prisma, tokens, PDF, references
    src/middlewares/      auth, RBAC, errors, rate limits
    src/modules/          auth, public, customer, admin, payments, uploads
    src/emails/           branded HTML email templates
  web/                    Vite + React + TypeScript SPA
    src/app/              router, providers
    src/layouts/          public, customer, admin shells
    src/pages/            route-level pages
    src/features/         calculator, enquiries, quotations, portal widgets
    src/components/ui/    shadcn-style Base UI primitives
    src/lib/              API client, formatting, motion variants
    src/stores/           Zustand session state
packages/
  shared/                 sizing engine, money/phone formatting, constants
  validation/             Zod contracts shared by web and API
  types/                  shared API entity types
docs/                     architecture, API notes, deployment
```

All commands run from the root. `pnpm dev` runs both apps.

## 3. Data model (ERD summary)

```
User 1──1 CustomerProfile
User 1──* Notification / AuditLog / SupportTicket(assignee)
User(owner) 1──* Enquiry / Quotation / Project / Payment / Invoice

Enquiry 1──1 Calculation
Enquiry 1──* Inspection / Quotation
Quotation 1──* QuotationItem
Quotation 1──0..1 Project
Quotation 1──* Payment
Customer 1──* Project / Invoice / Payment / SupportTicket / MaintenanceRequest / Warranty

Project 1──* ProjectMilestone / ProjectEquipment / ProjectImage / ProjectExpense
Invoice 1──* InvoiceItem / Payment
Product 1──* QuotationItem / ProjectEquipment / InventoryMovement
Supplier 1──* Product
SupportTicket 1──* TicketMessage
Review links optionally to Customer and Project.
```

Financial records (`Payment`, `Invoice`, `QuotationItem`, `ProjectExpense`) are append-only in normal
use. Payment webhooks are idempotent: a Paystack reference is unique and a successful payment is never
applied twice. Deleting business records soft-deletes where audit value exists (`User`, `Product`,
`Enquiry`); financial rows are retained.

Key constraints: unique enquiry/quotation/project/invoice/ticket references, unique user email,
unique product SKU, unique Paystack reference, one project per quotation, one calculation per enquiry.
Indexes cover status, date, customer and foreign-key lookups used by dashboards.

## 4. Route map

### Public
| Path | Purpose |
|---|---|
| `/` | Homepage |
| `/solutions` | Solution index |
| `/solutions/:slug` | 8 solution pages |
| `/projects` | Filterable gallery |
| `/projects/:slug` | Project detail |
| `/about` | Business and process |
| `/contact` | Contact, WhatsApp, service area |
| `/faq` | Searchable FAQ |
| `/calculator` | Multi-step sizing engine |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | Auth |

### Customer (`/portal`)
`/portal` overview · `/enquiries` · `/quotations` + `/:id` · `/projects` + `/:id` ·
`/payments` · `/invoices` · `/support` · `/maintenance` · `/warranties` · `/notifications` · `/profile`

### Admin (`/admin`)
`/admin` overview · `/enquiries` + `/:id` · `/customers` · `/quotations` + `/new` + `/:id` ·
`/inspections` · `/projects` + `/:id` · `/payments` · `/invoices` · `/products` · `/inventory` ·
`/staff` · `/support` · `/maintenance` · `/warranties` · `/gallery` · `/reviews` · `/settings`

### API (prefix `/api`)
`/auth/*`, `/public/*`, `/customer/*`, `/admin/*`, `/payments/*`, `/documents/*`, `/uploads/*`, `/health`.

## 5. Calculator engine

The sizing engine lives in `packages/shared` and is used by both browser and server, so a saved
calculation is recomputed with the same code that displayed it.

```
connected load      Σ watts × quantity
running load        Σ watts × quantity × simultaneity
surge load          max(largest startup + other running, running × 1.25)
daily energy        Σ watts × quantity × hours × duty factor / 1000
inverter            standard size ≥ max(running × 1.25, surge × 1.10)
battery kWh         backup load × backup hours / (DoD × inverter η × wiring η)
solar array         daily energy / (peak-sun-hours × performance ratio)
panel count         ceil(array W / panel W)
price range         component rates × quantities, ±10% band
```

Assumptions (shown to the customer): lithium DoD 90%, inverter efficiency 92%, wiring 97%,
4.5 peak-sun hours for Lagos, 78% performance ratio, motor startup factors by appliance class.
Results are labelled a **preliminary estimate**; a site assessment is required before a final design.
Budget fit, upgrade advice and safety notes are returned with the estimate.

## 6. Design system

- **Palette** teal `#0A7C6E` (`brand`), amber `#F59E0B` (`sun`), orange `#FF6B35` (`flare`),
  paper `#FAFAFA`, charcoal `#0B1413`, ink-soft `#5A6A67`, line `#E6ECEA`.
- **Type** Geist for display, Manrope for text. Tight display tracking, generous line height,
  tabular numbers for money and metrics.
- **Space** 4px base; sections use 80–128px rhythm on desktop, 56–72px on mobile.
- **Surfaces** white cards on `#FAFAFA`, 20–28px radii, gradient wash and dotted texture behind heroes,
  amber gradient primary actions, teal dark panels for feature sections.
- **Voice** Nigerian English with light Pidgin in headlines, section titles and buttons
  ("Light wey no go off", "Wetin we dey do", "No wahala"). Technical body copy stays plain English.
- **Motion** 450–800ms cubic-bezier(0.22, 1, 0.36, 1); word-by-word hero, scroll reveal, ticker
  marquees, number tween, hover lift, calculator step transitions, dashboard nav and page fades.
  `prefers-reduced-motion` removes movement.
- **States** skeleton, empty, error and success are designed for every data surface.
- **Accessibility** semantic landmarks, visible focus rings, labelled fields, keyboard-friendly Base UI
  dialogs/accordions, color contrast checked against the palette.

## 7. Security

- bcrypt password hashes (cost 12), short-lived JWT access token, rotating refresh token stored as a
  hash and delivered in an httpOnly cookie.
- Role middleware plus per-record ownership checks. Admin mutations write audit log entries.
- Zod validates every request body/query. Helmet, CORS allow-list, rate limits, request size limits.
- Paystack signature verified over the raw body; every transaction is re-verified against Paystack
  before it can mark an invoice or project paid.
- Email and payment keys live only on the server. Browser receives a Cloudinary signature, never the
  API secret.
- Financial writes run in Prisma transactions. Webhook reference + status guard prevents double credit.

## 8. Delivery stages

1. Foundation: monorepo, env, Prisma schema, shared packages, API boot, design tokens.
2. Public site: homepage, solutions, gallery, contact, FAQ, motion and responsive shell.
3. Calculator + leads: sizing engine, persistence, enquiry/inspection, WhatsApp, Resend notifications.
4. Auth + customer portal: verification, reset, quotations, projects, payments, invoices, support.
5. Admin: dashboard, pipeline, quotation builder, projects, inspections, payments, catalogue.
6. Operations: inventory, maintenance, warranties, reviews, settings, reports, audit.
7. Checks: typecheck, production build, seed, smoke test of critical routes; deployment notes.
