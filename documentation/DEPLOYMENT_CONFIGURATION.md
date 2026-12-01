# Hamazalo Enterprise — Deployment Configuration

## Overview

- **Backend:** Render Web Service
- **Frontend:** Vercel
- **Database:** Render PostgreSQL (built-in)
- **Repository:** https://github.com/fborbor242-lang/business

---

## STEP 1 — Create Render PostgreSQL Database

1. Go to https://render.com and sign in
2. Click **New** → **PostgreSQL**
3. Fill in:
   - Name: `hamazalo-db`
   - Region: closest to Liberia (use **Frankfurt** or **Ohio**)
   - Plan: **Free** (or Starter for production)
4. Click **Create Database**
5. Wait ~2 minutes for it to provision
6. On the database page, copy these two values:
   - **Internal Database URL** → this is your `DATABASE_URL`
   - **External Database URL** → this is your `DIRECT_DATABASE_URL`

---

## STEP 2 — Create Render Web Service (Backend)

1. Click **New** → **Web Service**
2. Connect your GitHub account → select `fborbor242-lang/business`
3. Configure:

| Setting | Value |
|---|---|
| Name | `hamazalo-enterprise-api` |
| Region | Same region as your database |
| Branch | `main` |
| Root Directory | `backend` |
| Runtime | `Node` |
| Build Command | `npm ci && npx prisma generate && npx prisma migrate deploy && npm run build` |
| Start Command | `npm run start:prod` |
| Plan | Free |

4. Click **Add Environment Variable** and add each one below:

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Paste the **Internal Database URL** from Step 1 |
| `DIRECT_DATABASE_URL` | Paste the **External Database URL** from Step 1 |
| `JWT_SECRET` | Click **Generate** or type any long random string (min 32 chars) |
| `JWT_EXPIRES_IN` | `8h` |
| `JWT_REFRESH_SECRET` | Click **Generate** or type another long random string |
| `JWT_REFRESH_EXPIRES_IN` | `7d` |
| `FRONTEND_URL` | `https://hamazalo-enterprise.vercel.app` (update after Vercel deploy) |
| `LOG_LEVEL` | `info` |

5. Click **Create Web Service**
6. Wait for the build to complete (~5 minutes)
7. Your backend URL will be: `https://hamazalo-enterprise-api.onrender.com`

### Verify backend is running
Open this URL in your browser:
```
https://hamazalo-enterprise-api.onrender.com/health
```
You should see:
```json
{"status":"ok","timestamp":"...","service":"hamazalo-enterprise-api"}
```

---

## STEP 3 — Deploy Frontend on Vercel

1. Go to https://vercel.com and sign in with GitHub
2. Click **Add New** → **Project**
3. Import `fborbor242-lang/business`
4. Configure:

| Setting | Value |
|---|---|
| Project Name | `hamazalo-enterprise` |
| Framework Preset | `Vite` |
| Root Directory | `frontend` |
| Build Command | `npm ci && npm run build` |
| Output Directory | `dist` |

5. Click **Environment Variables** and add:

| Key | Value |
|---|---|
| `VITE_API_URL` | `https://hamazalo-enterprise-api.onrender.com` |

6. Click **Deploy**
7. Wait ~3 minutes
8. Your frontend URL will be: `https://hamazalo-enterprise.vercel.app`

---

## STEP 4 — Update CORS on Render

After Vercel gives you the final URL:

1. Go to Render → your Web Service → **Environment**
2. Update `FRONTEND_URL` to your exact Vercel URL
3. Render will auto-redeploy

---

## STEP 5 — Create Administrator Account

1. Open your Vercel URL in the browser
2. Go to `/setup`
3. Fill in your administrator details
4. Click **Create Administrator**
5. Log in at `/login`

---

## Summary Table

### Render Environment Variables

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | From Render PostgreSQL → Internal URL |
| `DIRECT_DATABASE_URL` | From Render PostgreSQL → External URL |
| `JWT_SECRET` | Long random string — keep secret |
| `JWT_EXPIRES_IN` | `8h` |
| `JWT_REFRESH_SECRET` | Another long random string — keep secret |
| `JWT_REFRESH_EXPIRES_IN` | `7d` |
| `FRONTEND_URL` | Your Vercel URL |
| `LOG_LEVEL` | `info` |

### Vercel Environment Variables

| Key | Value |
|---|---|
| `VITE_API_URL` | Your Render backend URL |

---

## Auto-Deploy Setup

Both services auto-deploy when you push to `main`:
- **Render** — connected to GitHub, deploys on every push to `main`
- **Vercel** — connected to GitHub, deploys on every push to `main`

No extra configuration needed — this is automatic once both services are connected to your GitHub repository.

---

## Backup and Restore

### Backup (run from your machine)
```bash
pg_dump "RENDER_EXTERNAL_DATABASE_URL" > hamazalo_backup.sql
```

### Restore
```bash
psql "RENDER_EXTERNAL_DATABASE_URL" < hamazalo_backup.sql
```

Render also provides automatic daily backups on paid plans.
