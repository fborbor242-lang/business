# Hamazalo Enterprise — Deployment Configuration

## A. GitHub

| Item | Value |
|---|---|
| Repository URL | https://github.com/fborbor242-lang/business |
| Branch | main |
| Automatic deployments | Enabled on both Render and Vercel |

---

## B. Render — Backend (Web Service)

### Dashboard Setup Instructions

1. Go to https://render.com and sign in.
2. Click **New** → **Web Service**.
3. Connect your GitHub account and select `fborbor242-lang/business`.
4. Configure as shown below.

### Service Configuration

| Setting | Value |
|---|---|
| Service name | `hamazalo-enterprise-api` |
| Service type | Web Service |
| Runtime | Node |
| Root directory | `backend` |
| Build command | `npm ci && npx prisma generate && npm run build` |
| Start command | `npm run start:prod` |
| Health check path | `/health` |
| Branch | `main` |
| Auto-deploy | Yes |

### Environment Variables (enter in Render → Environment)

| Key | Value / Instructions | Secret | Required |
|---|---|---|---|
| `NODE_ENV` | `production` | No | Yes |
| `DATABASE_URL` | Your Neon/PostgreSQL connection string (pooling URL) | Yes | Yes |
| `DIRECT_DATABASE_URL` | Your Neon/PostgreSQL direct connection string | Yes | Yes |
| `JWT_SECRET` | Generate: `openssl rand -base64 64` | Yes | Yes |
| `JWT_EXPIRES_IN` | `8h` | No | Yes |
| `JWT_REFRESH_SECRET` | Generate: `openssl rand -base64 64` | Yes | Yes |
| `JWT_REFRESH_EXPIRES_IN` | `7d` | No | Yes |
| `FRONTEND_URL` | `https://hamazalo-enterprise.vercel.app` (your Vercel URL) | No | Yes |
| `LOG_LEVEL` | `info` | No | No |
| `RATE_LIMIT_WINDOW_MS` | `900000` | No | No |
| `RATE_LIMIT_MAX` | `200` | No | No |

> **Generating secrets securely:** Run `openssl rand -base64 64` on your local machine or use an online generator. Enter the value directly in Render's Environment Variables UI — never put it in your code or commit it to GitHub.

---

## C. Vercel — Frontend

### Dashboard Setup Instructions

1. Go to https://vercel.com and sign in.
2. Click **Add New → Project**.
3. Import `fborbor242-lang/business` from GitHub.
4. Configure as shown below.

> **Important:** Verify Vercel's current terms before deploying a commercial application. The Hobby plan is intended for personal/hobby projects. For a production business application, use the Pro plan. See https://vercel.com/docs/limits.

### Project Configuration

| Setting | Value |
|---|---|
| Project name | `hamazalo-enterprise` |
| Framework preset | Vite |
| Root directory | `frontend` |
| Build command | `npm ci && npm run build` |
| Output directory | `dist` |
| Install command | `npm ci` |
| Git repository | `https://github.com/fborbor242-lang/business` |
| Production branch | `main` |
| Automatic deployments | Enabled |

### Environment Variables

| Key | Value | Environment |
|---|---|---|
| `VITE_API_URL` | Your Render backend URL (e.g. `https://hamazalo-enterprise-api.onrender.com`) | Production, Preview, Development |

---

## D. PostgreSQL

### Recommended Provider: Neon (https://neon.tech)

Neon offers a generous free tier suitable for getting started:
- Storage: 512 MB free
- Compute: 190 compute hours/month free
- Connection pooling via pgBouncer included
- Branching for preview environments

> **Important:** Free tiers on any provider have limits and may suspend databases after inactivity. For a production business storing important financial records, use a paid plan or export regular backups. See Neon pricing: https://neon.tech/pricing

### Setup Steps

1. Sign up at https://neon.tech
2. Create a project named `hamazalo-enterprise`
3. Create a database named `hamazalo_db`
4. Copy the **Connection String (pooled)** → use as `DATABASE_URL` in Render
5. Copy the **Direct Connection String** → use as `DIRECT_DATABASE_URL` in Render

### Connection String Format

```
DATABASE_URL="postgresql://username:password@ep-xxx.region.aws.neon.tech/hamazalo_db?sslmode=require&pgbouncer=true"
DIRECT_DATABASE_URL="postgresql://username:password@ep-xxx.region.aws.neon.tech/hamazalo_db?sslmode=require"
```

### Running Migrations in Production

After Render deploys your backend, run migrations via Render Shell:

```bash
# In Render → your service → Shell
cd backend
npx prisma migrate deploy
```

Or add to your build command:
```
npm ci && npx prisma generate && npx prisma migrate deploy && npm run build
```

### Backup Procedure

1. **Export:**
```bash
pg_dump "postgresql://..." > hamazalo_backup_$(date +%Y%m%d).sql
```

2. **Import/Restore:**
```bash
psql "postgresql://..." < hamazalo_backup_20260101.sql
```

3. Neon also supports point-in-time restore on paid plans.
4. Set up a cron job or Render Cron Service to run automated exports weekly.

---

## E. Deployment Verification Checklist

| Check | Expected Result | How to Verify |
|---|---|---|
| Render backend health | `{"status":"ok"}` | GET `https://your-api.onrender.com/health` |
| Database connection | No errors in Render logs | Check Render → Logs |
| Migrations applied | Tables created | Run `prisma studio` or check Neon console |
| Admin setup | 201 Created | POST `/api/auth/setup-admin` |
| Login | Returns JWT tokens | POST `/api/auth/login` |
| Frontend loads | App renders at Vercel URL | Open in browser |
| Frontend → Backend | API calls succeed | Open POS, check network tab |
| Auto-deploy | Push to main triggers build | Make a test commit |

---

## F. Summary Table — All Configuration Values

### Render Environment Variables

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | *From Neon — enter in Render dashboard* |
| `DIRECT_DATABASE_URL` | *From Neon — enter in Render dashboard* |
| `JWT_SECRET` | *Generate with `openssl rand -base64 64` — enter in Render dashboard* |
| `JWT_EXPIRES_IN` | `8h` |
| `JWT_REFRESH_SECRET` | *Generate with `openssl rand -base64 64` — enter in Render dashboard* |
| `JWT_REFRESH_EXPIRES_IN` | `7d` |
| `FRONTEND_URL` | Your Vercel deployment URL |

### Vercel Environment Variables

| Key | Value |
|---|---|
| `VITE_API_URL` | Your Render backend URL |

---

## G. Remaining Manual Steps

After deploying:

1. **Create the first administrator account** — visit `https://your-frontend.vercel.app/setup` and complete the form. This can only be done once (the endpoint blocks if an admin already exists).

2. **Configure company settings** — log in as admin, go to Settings, verify business name, location, phone, and exchange rates.

3. **Add product categories** — Categories → New Category.

4. **Add products** — Products → New Product. Configure water prices, plastics-per-sack, and cold/hot sack prices.

5. **Add Kool-Aid flavours and packaging configs** — Kool-Aid → (configure via API or add a UI for flavours/configs).

6. **Add suppliers** — Suppliers → New Supplier.

7. **Set exchange rate** — Settings → Exchange Rates → Add Rate (e.g., 1 USD = 196 LRD).

8. **Create cashier accounts** — Users → New User.

9. **Test a sale** — Log in as cashier, open shift, make a POS sale, verify receipt.
