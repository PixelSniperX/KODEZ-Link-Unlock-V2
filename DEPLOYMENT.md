# KODEZ Link-Unlock V2 — Deployment Guide

## Quick Path (Summary)

1. MongoDB Atlas cluster + connection string
2. GitHub repository
3. Heroku app + config vars
4. GitHub Actions secrets for deploy
5. Cloudflare CNAME → Heroku
6. One-time `npm run setup:admin` against production DB
7. Login via secret path and create ads + links

---

## A. Local Development

```bash
cp .env.example .env.local
# Fill MONGODB_URI, SESSION_SECRET, ADMIN_*, APP_URL, ADMIN_LOGIN_PATH
npm install
npm run setup:admin
npm run dev
```

Admin: `http://localhost:3000$ADMIN_LOGIN_PATH`

---

## B. MongoDB Atlas

1. Create project + free M0 cluster
2. Database Access → Add user (Atlas admin or readWriteAnyDatabase)
3. Network Access → Add IP `0.0.0.0/0` (or Heroku outbound IPs)
4. Connect → Drivers → copy URI, replace `<password>`, set DB name
5. Use that URI as `MONGODB_URI`

---

## C. Heroku App

```bash
heroku create kodez-link-unlock   # or choose name
heroku stack:set heroku-24
```

Set buildpack (Node is auto-detected from package.json).

---

## D. Heroku Config Vars

```bash
heroku config:set NODE_ENV=production
heroku config:set APP_URL=https://link.kodez.dev
heroku config:set MONGODB_URI="mongodb+srv://..."
heroku config:set SESSION_SECRET="$(openssl rand -base64 48)"
heroku config:set ADMIN_LOGIN_PATH=/kodez-adm-$(openssl rand -hex 4)
heroku config:set UNLOCK_DURATION_SECONDS=30
```

Record `ADMIN_LOGIN_PATH` securely.

---

## E. GitHub Repository

```bash
git init
git add .
git commit -m "Initial KODEZ Link-Unlock V2"
git remote add origin git@github.com:YOU/kodez-link-unlock-v2.git
git push -u origin main
```

---

## F. GitHub Actions → Heroku

Repo → Settings → Secrets and variables → Actions:

| Secret | Value |
|--------|-------|
| `HEROKU_API_KEY` | Account settings → API Key |
| `HEROKU_APP_NAME` | Heroku app name |
| `HEROKU_EMAIL` | Heroku account email |

On push to `main`, workflow runs build + tests then deploys.

---

## G. Cloudflare DNS

| Type | Name | Content | Proxy |
|------|------|---------|-------|
| CNAME | link | `<heroku-dns-target>` | Proxied |

Get target: `heroku domains:add link.kodez.dev` then `heroku domains`.

SSL/TLS in Cloudflare: **Full** or **Full (strict)**.

---

## H. HTTPS / Custom Domain

Heroku ACM handles certificates after domain is added.  
Cloudflare proxy provides edge HTTPS.

```bash
heroku config:set APP_URL=https://link.kodez.dev
```

---

## I. Production DB Verification

```bash
curl https://link.kodez.dev/api/health
# {"status":"ok","timestamp":"...","service":"kodez-link-unlock-v2"}
```

---

## J. Health Check

`GET /api/health` — used by Heroku or uptime monitors.

---

## K. Troubleshooting

- **App crashes on boot** — missing `MONGODB_URI` or `SESSION_SECRET`
- **Admin login 404** — `ADMIN_LOGIN_PATH` must match rewrite; rebuild after changing it
- **CORS / cookie issues** — `APP_URL` must match the real origin; `SameSite=lax` + HTTPS
- **Timer too strict** — ensure server clocks are NTP-synced (Heroku is fine)
- **Cannot delete ad** — reassign or delete links that reference it first

---

## First-Time Admin on Production

From a trusted local machine:

```bash
# Temporarily point .env.local MONGODB_URI at production
ADMIN_USERNAME=admin ADMIN_PASSWORD='...' npm run setup:admin
```

Then open:

`https://link.kodez.dev$ADMIN_LOGIN_PATH`
