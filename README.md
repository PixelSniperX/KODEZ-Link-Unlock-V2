# KODEZ Link-Unlock V2

**Build. Automate. Scale.**

Secure content unlock platform by KODEZ. Visitors complete a 30-second unlock process (with advertisement) before accessing destination content. Fully managed by a single administrator.

- **App domain:** https://link.kodez.dev  
- **Brand:** KODEZ · kodez.dev

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 14 (App Router) + TypeScript |
| Styling | Tailwind CSS |
| Database | MongoDB Atlas + Mongoose |
| Auth | Argon2id + HTTP-only JWT session cookies |
| Validation | Zod |
| Hosting | Heroku |
| CI/CD | GitHub Actions |
| DNS/HTTPS | Cloudflare |

No VPS, Docker, Redis, or separate backend required.

---

## Features

### Public
- Dark modern unlock page with KODEZ branding
- **Unlock Content** → opens assigned ad in new tab + starts 30s server-side timer
- Animated circular SVG countdown + progress bar
- **Access Content** enabled only after server verifies ≥30 seconds elapsed
- Timer **restarts on refresh** (no client-side trust)
- Destination URL never exposed until validated access

### Admin
- Single admin account (Argon2id hashed)
- Hidden configurable login path (`ADMIN_LOGIN_PATH`)
- Dashboard statistics
- Content link CRUD with secure random slugs
- **Advertisement Manager** — save/reuse ad URLs (manual selection required)
- Link enable/disable, search, stats

### Security
- Argon2id password hashing
- HTTP-only secure session cookies
- Server-side unlock attempt verification
- Rate limiting (login + unlock)
- Strict URL scheme validation (blocks `javascript:`, `data:`, etc.)
- CSRF-friendly SameSite cookies
- Security headers (CSP, X-Frame-Options, etc.)
- No sequential/public Mongo IDs in URLs

---

## Project Structure

```
kodez-link-unlock-v2/
├── app/
│   ├── [slug]/              # Public unlock page
│   ├── admin/
│   │   ├── login/           # Admin login (via rewrite)
│   │   ├── dashboard/
│   │   ├── links/
│   │   └── ads/
│   ├── api/
│   │   ├── public/links/[slug]/
│   │   │   ├── unlock/
│   │   │   └── access/
│   │   ├── admin/
│   │   └── health/
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── components/
│   ├── public/              # UnlockPage, CountdownTimer
│   └── admin/               # AdminShell
├── lib/                     # db, auth, env, validation, rate-limit, utils
├── models/                  # Admin, Ad, Link, UnlockSession
├── scripts/setup-admin.ts   # One-time admin provisioning
├── tests/
├── .github/workflows/deploy.yml
├── Procfile
├── package.json
├── .env.example
└── README.md
```

---

## Local Development

### 1. Prerequisites

- Node.js 20.x
- MongoDB Atlas account (or local MongoDB)
- npm

### 2. Clone & Install

```bash
git clone <your-repo-url>
cd kodez-link-unlock-v2
npm install
```

### 3. Environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
NODE_ENV=development
APP_URL=http://localhost:3000
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/kodez-link-unlock?retryWrites=true&w=majority
ADMIN_USERNAME=admin
ADMIN_PASSWORD=YourStrongPassword123!
ADMIN_LOGIN_PATH=/your-secret-admin-path
SESSION_SECRET=generate-a-long-random-string-at-least-32-chars
UNLOCK_DURATION_SECONDS=30
```

Generate `SESSION_SECRET`:

```bash
openssl rand -base64 48
```

### 4. Create Admin Account

```bash
npm run setup:admin
```

This hashes the password with Argon2id and stores it in MongoDB. It will refuse to run if an admin already exists.

### 5. Run

```bash
npm run dev
```

- Public site: http://localhost:3000  
- Admin login: http://localhost:3000/**your-secret-admin-path**  
- Health: http://localhost:3000/api/health

### 6. Tests

```bash
npm test
npm run typecheck
npm run build
```

---

## MongoDB Atlas Setup

1. Create a free cluster at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Create a database user (read/write)
3. Allow network access (0.0.0.0/0 for Heroku, or lock to Heroku dyno IPs if preferred)
4. Get connection string → set as `MONGODB_URI`
5. Database name is embedded in the URI (e.g. `kodez-link-unlock`)

Collections are created automatically by Mongoose on first use.

---

## Heroku Deployment

### 1. Create App

```bash
heroku login
heroku create your-app-name
# or use the Heroku Dashboard
```

### 2. Set Environment Variables

```bash
heroku config:set NODE_ENV=production
heroku config:set APP_URL=https://link.kodez.dev
heroku config:set MONGODB_URI="mongodb+srv://..."
heroku config:set SESSION_SECRET="$(openssl rand -base64 48)"
heroku config:set ADMIN_LOGIN_PATH=/your-secret-admin-path
heroku config:set UNLOCK_DURATION_SECONDS=30
# Optional rate limit overrides...
```

**Do not** set `ADMIN_USERNAME` / `ADMIN_PASSWORD` on Heroku after initial setup. Run the setup script once against production MongoDB from a trusted machine:

```bash
# From local machine with production MONGODB_URI temporarily in .env.local
npm run setup:admin
```

### 3. Deploy

**Option A — GitHub Actions (recommended)**

1. Push code to GitHub
2. In repo **Settings → Secrets and variables → Actions**, add:
   - `HEROKU_API_KEY`
   - `HEROKU_APP_NAME`
   - `HEROKU_EMAIL`
3. Push to `main` → workflow builds, tests, and deploys

**Option B — Heroku Git**

```bash
heroku git:remote -a your-app-name
git push heroku main
```

### 4. Verify

```bash
curl https://your-app.herokuapp.com/api/health
```

---

## Custom Domain (Cloudflare + Heroku)

1. **Heroku**
   ```bash
   heroku domains:add link.kodez.dev
   ```
   Note the DNS target Heroku provides (e.g. `something.herokudns.com`).

2. **Cloudflare DNS**
   - Type: `CNAME`
   - Name: `link`
   - Target: Heroku DNS target
   - Proxy status: Proxied (orange cloud) for HTTPS

3. **SSL**
   - Cloudflare SSL/TLS mode: **Full** or **Full (strict)**
   - Heroku automatically provisions certificates for custom domains

4. Update `APP_URL`:
   ```bash
   heroku config:set APP_URL=https://link.kodez.dev
   ```

---

## Environment Variable Checklist

| Variable | Required | Description |
|----------|----------|-------------|
| `NODE_ENV` | Yes | `production` on Heroku |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `SESSION_SECRET` | Yes | ≥32 character random secret |
| `ADMIN_LOGIN_PATH` | Yes | Secret path e.g. `/kodez-adm-x7k9` |
| `APP_URL` | Yes | Public base URL (no trailing slash) |
| `ADMIN_USERNAME` | Setup only | Used by `setup:admin` script |
| `ADMIN_PASSWORD` | Setup only | Used by `setup:admin` script |
| `UNLOCK_DURATION_SECONDS` | No | Default `30` |
| `SESSION_MAX_AGE` | No | Default `86400` (24h) |
| `PORT` | Auto | Heroku sets this |

---

## API Overview

### Public
- `GET /api/public/links/[slug]` — link metadata + ad URL (no content URL)
- `POST /api/public/links/[slug]/unlock` — create unlock attempt, set session cookie
- `POST /api/public/links/[slug]/access` — verify timer, return content URL

### Admin (authenticated)
- `POST /api/admin/auth/login`
- `POST /api/admin/auth/logout`
- `GET /api/admin/auth/session`
- `GET /api/admin/dashboard`
- `GET/POST /api/admin/links`
- `PATCH/DELETE /api/admin/links/[id]`
- `GET/POST /api/admin/ads`
- `PATCH/DELETE /api/admin/ads/[id]`

### Health
- `GET /api/health`

---

## Security Notes

1. **Timer cannot be bypassed** — elapsed time is calculated from server `startedAt`. Client countdown is display-only.
2. **Refresh restarts** — unlock sessions are one-shot; refresh requires a new `POST /unlock`.
3. **Content URL hidden** — only returned after successful access validation.
4. **Admin login path** — not a substitute for auth; all `/api/admin/*` require valid session.
5. **Rate limits** — login and unlock endpoints are rate-limited per IP (in-memory; suitable for single dyno).

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `MONGODB_URI` error on boot | Verify Atlas IP allowlist and credentials |
| Admin setup fails "already exists" | Delete the `admins` collection document first |
| Build fails on Heroku | Ensure Node 20.x (`engines` in package.json) |
| Custom domain SSL issues | Cloudflare SSL mode → Full; wait for Heroku cert |
| Popup blocked | User must allow popups; message is shown on the unlock page |
| Timer always fails | Check clock skew is minimal; `UNLOCK_DURATION_SECONDS` matches |

---

## License

Proprietary — KODEZ. All rights reserved.

---

© KODEZ · [kodez.dev](https://kodez.dev)
