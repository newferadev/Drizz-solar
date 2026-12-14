# Deployment

Production topology:

```text
Browser
  │  https://<web-domain>
  ▼
Vercel (React SPA)
  │  rewrite /api/* → https://<heroku-app>.herokuapp.com/api/*
  ▼
Heroku (Express API)  ──►  PostgreSQL (Neon or Heroku Postgres)
```

The web calls the API through a **Vercel rewrite**, so the browser only ever talks
to the web domain. That keeps the refresh cookie first-party (no cross-site cookie
blocking), avoids CORS in the browser, and means the frontend needs no API URL.

## Repository changes for Heroku

| File | Change |
| --- | --- |
| `package.json` | `heroku-postbuild` builds only the API; `heroku-cleanup` regenerates the Prisma client after pruning; Node engine pinned to `24.x` |
| `Procfile` | `release` runs Prisma migrations; `web` starts the bundled server |
| `apps/web/vercel.json` | `/api/*` rewrite points at the Heroku app |
| `apps/api/src/config/env.ts` | `TRUST_PROXY` env var (default `1`) |
| `apps/api/tsup.config.ts` | Also bundles `prisma/seed.ts` to `dist/seed.js` |
| `apps/api/prisma/seed.ts` | In production only the admin and business settings are created |

## 1. Create the Heroku app

```bash
heroku login
heroku create drizz-solar-api
```

`drizz-solar-api` is the name used in `apps/web/vercel.json`. If you pick another
name, update that one line in `apps/web/vercel.json` later.

Heroku prints the public hostname after the first deploy. Newer apps get a
suffixed host such as `drizz-solar-api-bee3f5e6ef1f.herokuapp.com`, and the
unsuffixed `drizz-solar-api.herokuapp.com` will not serve the app. Run
`heroku domains` and use that exact host everywhere: the Vercel rewrite,
`API_URL`, and the Paystack webhook.

Add a database. Skip this if you are reusing an existing Neon database.

```bash
heroku addons:create heroku-postgresql:essential-0
```

Heroku Postgres requires TLS. Keep the add-on's `DATABASE_URL` untouched and set
`DIRECT_URL` to the same URL with `?sslmode=require` appended:

```bash
heroku config:get DATABASE_URL
# copy the value, append ?sslmode=require, then:
heroku config:set DIRECT_URL="postgresql://...?...&sslmode=require"
```

If the URL already has a query string, join with `&`; otherwise use `?`.

For Neon, set `DATABASE_URL` to the pooled URL and `DIRECT_URL` to the direct URL,
both with `sslmode=require`. Do not attach the Heroku Postgres add-on in that case.

## 2. Set config vars

Generate two JWT secrets:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Then set the required values. Replace the placeholders with your real domain,
secrets and service keys.

```bash
heroku config:set \
  NODE_ENV=production \
  API_URL="https://drizz-solar-api-bee3f5e6ef1f.herokuapp.com" \
  WEB_URL="https://your-web-domain.vercel.app" \
  CORS_ORIGINS="https://your-web-domain.vercel.app" \
  TRUST_PROXY=2 \
  JWT_ACCESS_SECRET="<64-char-random>" \
  JWT_REFRESH_SECRET="<another-64-char-random>" \
  JWT_ACCESS_TTL="15m" \
  JWT_REFRESH_TTL="7d" \
  BUSINESS_NAME="Drizz Solar" \
  BUSINESS_EMAIL="hello@drizzsolar.ng" \
  BUSINESS_PHONE="+234..." \
  BUSINESS_WHATSAPP="234..." \
  ADMIN_EMAIL="owner@drizzsolar.ng" \
  ADMIN_PASSWORD="<strong-initial-password>" \
  ADMIN_NAME="Business Owner"
```

Add the services you use (safe to omit any you have not configured):

```bash
heroku config:set \
  RESEND_API_KEY="re_..." \
  EMAIL_FROM="Drizz Solar <hello@drizzsolar.ng>" \
  ADMIN_NOTIFICATION_EMAIL="owner@drizzsolar.ng" \
  PAYSTACK_SECRET_KEY="sk_live_..." \
  PAYSTACK_PUBLIC_KEY="pk_live_..." \
  PAYSTACK_CURRENCY="NGN" \
  CLOUDINARY_CLOUD_NAME="..." \
  CLOUDINARY_API_KEY="..." \
  CLOUDINARY_API_SECRET="..." \
  CLOUDINARY_UPLOAD_FOLDER="drizz-solar" \
  VAPID_PUBLIC_KEY="..." \
  VAPID_PRIVATE_KEY="..." \
  VAPID_SUBJECT="mailto:hello@drizzsolar.ng"
```

Notes:

- `TRUST_PROXY=2` is required because requests pass through two proxies (Vercel
  edge + Heroku router). Without it every visitor shares the Vercel egress IP and
  the auth rate limit (20 tries / 15 min) applies site-wide.
- `WEB_URL` is used in verification/reset emails, Paystack callbacks, public
  quotation links and push notifications. It must be the public Vercel URL.
- Do **not** set `API_PORT`; Heroku provides `PORT`.
- No special env var is needed for Prisma. Heroku's build step prunes and
  re-links `@prisma/client` after `heroku-postbuild`, which wipes the generated
  client and crashes the dyno with `@prisma/client did not initialize yet`.
  The root `heroku-cleanup` script runs `prisma generate` **after** the prune to
  restore the generated client. (`PNPM_SKIP_PRUNING=true` does not prevent the
  prune, so it is not a fix.)

## 3. Deploy

```bash
git push heroku main
```

The Node buildpack installs with pnpm, runs `heroku-postbuild`
(`pnpm --filter @solar/api build`), prunes dev dependencies, runs
`heroku-cleanup` (`prisma generate` again, after the prune), then runs the
`release` command to apply migrations.

Check the build and logs:

```bash
heroku logs --tail
heroku ps
```

## 4. Create the first admin

The production seed creates only the admin account and business settings:

```bash
heroku run "node apps/api/dist/seed.js"
```

Sign in at `https://<web-domain>/login` with `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
The seed does not overwrite an existing password, so change it from the admin
console after the first login.

## 5. Point the Vercel web at Heroku

1. Update `apps/web/vercel.json` if your Heroku app is not named `drizz-solar-api`.
2. In Vercel → Project → Settings → Environment Variables, **remove
   `VITE_API_URL`** if it exists. The frontend then uses the same-origin `/api`
   rewrite. A direct `https://...herokuapp.com/api` value would bypass the proxy
   and break refresh cookies in Safari and other third-party-cookie-blocking browsers.
3. Redeploy the web project. Either push to the Git repository connected in
   Vercel, or deploy from the repository root with the CLI:

   ```bash
   vercel link --project drizz-solar-web   # once, from the repo root
   vercel deploy --prod
   ```

   Run the CLI from the monorepo root, not from `apps/web`, so the
   `@solar/*` workspace packages resolve. The project's Root Directory must stay
   `apps/web`. Connecting a Git repository with `vercel git connect` requires
   admin or write access to that repository.
4. After confirming the Heroku API works, delete or disconnect the old Vercel API
   project so only one API is live.

## 6. Update Paystack

In the Paystack dashboard set the webhook to the Heroku API directly:

```text
https://drizz-solar-api-bee3f5e6ef1f.herokuapp.com/api/payments/webhook
```

The callback/return URL is generated from `WEB_URL`, so no change is needed there.

## 7. Verify

```bash
curl https://drizz-solar-api-bee3f5e6ef1f.herokuapp.com/api/health
curl https://your-web-domain.vercel.app/api/health
```

Both should return `"status":"ok"`. Then in the browser:

- Log in, reload the page, and confirm the session is restored (refresh cookie).
- Submit a quote request.
- Download a quotation PDF.
- Open the admin dashboard.

## Optional: custom API domain

```bash
heroku domains:add api.drizzsolar.ng
```

Create the `CNAME` Heroku prints, wait for the certificate, then change the Vercel
rewrite destination and `API_URL` to `https://api.drizzsolar.ng`.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Build fails on `tsup: not found` | Ensure `heroku-postbuild` exists and Heroku installed dev dependencies (it does by default) |
| Dyno crashes: `@prisma/client did not initialize yet` | Ensure the root `heroku-cleanup` script runs `prisma generate` after pruning, and that `prisma` is a production dependency of `@solar/api` |
| `P1001` / can't reach database | Add `sslmode=require`; for pooled providers use the pooled host for `DATABASE_URL` and the direct host for `DIRECT_URL` |
| Login works but refresh logs you out | `VITE_API_URL` is set on Vercel, or `WEB_URL`/`CORS_ORIGINS` do not match the deployed web origin |
| `429` for everyone at once | `TRUST_PROXY` is `1`; set it to `2` on Heroku |
| `Origin is not allowed by CORS` | Add the exact web origin (scheme + host, no trailing slash) to `CORS_ORIGINS` |
| Emails link to localhost | `WEB_URL` is still `http://localhost:5173` |
