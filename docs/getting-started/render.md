# Render Free Web Service with Neon

Prism can run as one Docker Web Service on Render with Neon providing
PostgreSQL. Do not configure a Redis service: when `REDIS_URL` is unset, Prism
keeps sessions, rate-limit counters, short-lived OAuth state, locks and caches
in process memory. This is intended for a single running instance; the values
are cleared when Render restarts or redeploys the service.

## Deploy

1. Create a Neon project and copy its direct (non-pooled) PostgreSQL connection
   string. Startup migrations use session-level settings, so use the direct
   endpoint rather than a hostname containing `-pooler`. Retain its
   `sslmode=require` query parameter.
2. In Render, create a Blueprint from this repository and use `render.yaml`.
   The blueprint builds the root `Dockerfile` as one Free Web Service and
   checks `/api/health/ready`.
3. Enter the required environment variables below in Render. Set `DATABASE_URL`
   to the Neon string; do not remove `sslmode=require`. Render supplies `PORT`;
   the container listens on it, defaulting to `3000`.
4. Deploy. The container entrypoint waits for PostgreSQL, applies pending
   migrations, then starts the Next.js server.
5. Add your Render or custom domain. For Cloudflare, proxy the domain to the
   Render hostname with TLS configured end-to-end. Prism uses
   `X-Forwarded-Proto` and `X-Forwarded-Host` when deriving secure cookies,
   OAuth callback URLs and the public host used for same-origin checks.

No `REDIS_URL` is required. Do not add a Redis add-on or Redis container for
this deployment.

## Required Render environment variables

| Variable | Value |
|---|---|
| `DATABASE_URL` | Neon direct connection string (no `-pooler` hostname), including `?sslmode=require` |
| `SESSION_SECRET` | A unique random secret; generate with `openssl rand -hex 32` |
| `ENCRYPTION_KEY` | Exactly 64 hexadecimal characters; generate with `openssl rand -hex 32` |

`APP_URL` is optional: incoming forwarded host/protocol headers are used for
OAuth redirects, while `APP_URL` remains a fallback. Set it to the public
`https://` URL if an integration needs that fallback.

## Free-instance storage limits

Render Free Web Services have an ephemeral filesystem and may spin down while
idle. Prism's PostgreSQL data stays in Neon, but local uploads, generated
avatars, photo caches and other files written into the container are not
durable across replacement or redeploy. Keep irreplaceable photos in their
connected external source.

This deployment uses a single instance. Do not scale it horizontally without
adding a shared Redis service: process-local sessions and locks are not shared
between instances.
