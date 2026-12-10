# Velora — Deployment & Operations Guide

Step-by-step guide for developing, building, testing, and deploying the **Velora Blood Bank Management System** frontend to **Vercel** via **GitHub**.

---

## 1. Project Overview

**Velora** is a responsive React Single-Page Application (SPA) designed for blood bank logistics, donor and appointment management, inventory batch tracking, infectious disease lab screening, hospital requests, and transaction ledgers.

It supports two runtime modes controlled by an environment variable (`VITE_ENABLE_SEED_DATA`):
- **Mode A — Seed Data Enabled (`VITE_ENABLE_SEED_DATA=true`)**: Uses an isolated in-browser `localStorage` seed dataset (`src/data/mockDatabase.js` + `src/api/mockService.js`) so every page, dashboard KPI, search filter, stored procedure explorer, and CRUD workflow works immediately without a backend.
- **Mode B — Seed Data Disabled (`VITE_ENABLE_SEED_DATA=false`)**: Sends all requests to your configured REST API (`VITE_API_BASE_URL`). Zero fake records are injected; empty responses show clean empty states, and network/server errors display user-friendly retry banners.

---

## 2. Technology Stack and Detected Versions

| Layer | Technology | Version |
|-------|------------|---------|
| UI Framework | React & React DOM | `^19.1.0` |
| Build Tool | Vite | `^6.3.5` (tested with `6.4.6`) |
| Vite React Plugin | `@vitejs/plugin-react` | `^4.5.0` |
| Routing | `react-router-dom` | `^7.6.0` |
| Icons | `lucide-react` | `^0.511.0` |
| Testing | Vitest, React Testing Library, jsdom | Dev dependencies |
| Language / Module | JavaScript (ESM `"type": "module"`, JSX) | ES2022 |
| Styling | Custom CSS design system (`src/styles/index.css`) | — |
| Package Manager | npm (`package-lock.json`) | npm `11.x` |

---

## 3. System Requirements

- **Node.js:** `>= 20.0.0` (verified on Node.js `v24.19.0`; Vercel supports Node 20.x / 22.x / 24.x).
- **npm:** `>= 10.0.0`.
- **Git:** Installed locally for GitHub integration.
- **Accounts:** A [GitHub](https://github.com) account and a [Vercel](https://vercel.com) account.

> **Windows PowerShell Note:** If PowerShell blocks `npm` due to execution policy (`npm.ps1 cannot be loaded`), run `npm.cmd` instead (e.g., `npm.cmd install`, `npm.cmd run dev`, `npm.cmd run build`).

---

## 4. Project Folder Structure

```text
Velora-blood-bank-main/
├── .env.example                  # Safe template for Vite environment variables
├── .gitignore                    # Excludes node_modules, dist, .env*, logs
├── deployment.md                 # Complete Vercel & GitHub deployment guide
├── index.html                    # Document shell, favicon, Google Fonts
├── package.json                  # Dependencies, scripts, Node engine constraint
├── package-lock.json             # Deterministic dependency lockfile
├── vercel.json                   # Vercel SPA rewrites & security headers
├── vite.config.js                # Vite build, chunk splitting, & dev proxy config
├── vitest.config.js              # Vitest + jsdom test configuration
├── public/
│   └── favicon.svg               # SVG app icon
├── database/
│   └── schema.sql                # Reference MySQL schema (12 tables + procedures)
├── docs/
│   └── API_ENDPOINTS.md          # Backend REST API & stored procedure contract
└── src/
    ├── App.jsx                   # ErrorBoundary, lazy routes, 404 fallback
    ├── main.jsx                  # React 19 entry point
    ├── api/
    │   ├── client.js             # Centralized HTTP client, timeouts, auth & errors
    │   ├── config.js             # Centralized ENDPOINTS, AUTH_ENDPOINTS & env config
    │   ├── mockService.js        # Isolated seed database & SQL constraint engine
    │   └── services/
    │       ├── authService.js    # Auth scaffold (login/logout/me) for live backend
    │       └── bloodBankApi.js   # CRUD + stored procedure service wrappers
    ├── components/
    │   ├── BloodBadge.jsx
    │   ├── ConfirmDialog.jsx     # Accessible confirmation modal
    │   ├── DataTable.jsx         # Searchable, responsive table with loading/empty states
    │   ├── ErrorBoundary.jsx     # Global React error recovery UI
    │   ├── Layout.jsx            # Header, skip link, nav, auth alert banner, footer
    │   ├── Modal.jsx             # Native <dialog> modal with light-dismiss & Esc
    │   ├── StateFeedback.jsx     # LoadingState, EmptyState, ErrorState components
    │   ├── StatusBadge.jsx
    │   └── ToastContainer.jsx
    ├── config/
    │   └── constants.js          # Shared blood groups, statuses, and domain enums
    ├── context/
    │   └── VeloraContext.jsx     # Global state, mode toggle, toasts, overview data
    ├── data/
    │   └── mockDatabase.js       # Initial SQL seed records (imported only by mockService)
    ├── pages/
    │   ├── ApiIntegrationPage.jsx
    │   ├── ClinicalStaffPage.jsx
    │   ├── DashboardPage.jsx
    │   ├── DonationsTestsPage.jsx
    │   ├── DonorsAppointmentsPage.jsx
    │   ├── HospitalsRecipientsPage.jsx
    │   ├── InventoryPage.jsx
    │   ├── LandingPage.jsx
    │   ├── NotFoundPage.jsx      # Custom 404 page
    │   └── RequestsTransactionsPage.jsx
    ├── styles/
    │   └── index.css             # Responsive design tokens, tables, dialogs, states
    └── tests/
        ├── setup.js
        ├── apiClient.test.js
        └── routingAndPages.test.jsx
```

---

## 5. Installation Instructions

1. Clone or open the project folder:
   ```bash
   cd Velora-blood-bank-main
   ```
2. Install dependencies from `package-lock.json`:
   ```bash
   npm install
   ```
   *(On Windows PowerShell if scripts are restricted, use `npm.cmd install`.)*

---

## 6. Local Development Setup

1. Create a local `.env` file from `.env.example`:
   ```bash
   # macOS / Linux / Git Bash
   cp .env.example .env

   # Windows PowerShell
   Copy-Item .env.example .env
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
3. Open your browser at `http://localhost:5173`.

---

## 7. Environment Variables Explanation

Vite only embeds variables prefixed with `VITE_` into the client bundle. Never place database passwords, private signing keys, or server credentials in `VITE_` variables.

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_BASE_URL` | `http://localhost:5000/api` | Base URL of your REST backend (no trailing slash needed). |
| `VITE_ENABLE_SEED_DATA` | `true` | `true` enables local seed data mode; `false` forces live backend API requests. |
| `VITE_API_TIMEOUT_MS` | `10000` | Request timeout in milliseconds before aborting fetch calls. |

*(Legacy alias `VITE_USE_MOCK_API` is still recognized as a fallback if `VITE_ENABLE_SEED_DATA` is unset, though `VITE_ENABLE_SEED_DATA` takes precedence.)*

---

## 8. Seed Data Enable / Disable Instructions

### Enable Seed Data (Mode A — Demo / Standalone Frontend)
Set in `.env` (or in Vercel Project Environment Variables):
```env
VITE_ENABLE_SEED_DATA=true
```
Behavior:
- Loads sample data for all 12 SQL tables into `localStorage`.
- All dashboards, tables, search filters, forms, CRUD operations, and stored procedure demos work offline.
- Changing `VITE_ENABLE_SEED_DATA` automatically resets any previously cached runtime mode override.

### Disable Seed Data (Mode B — Live Backend Production)
Set in `.env` (or in Vercel Project Environment Variables):
```env
VITE_ENABLE_SEED_DATA=false
VITE_API_BASE_URL=https://your-backend-domain.com/api
```
Behavior:
- Every request calls `fetch()` against `VITE_API_BASE_URL`.
- No fake or seed records are loaded or shown.
- Empty database arrays render clean empty states (`No records found`).
- Offline or failing backends display actionable error banners with a **Retry Request** button.

---

## 9. API Backend Configuration

All endpoint definitions live in `src/api/config.js` (`ENDPOINTS`, `AUTH_ENDPOINTS`, `API_CONFIG`).
Transport logic (timeouts, `Authorization: Bearer <token>` headers, `FormData` multipart handling, `401`/`403` handling, CORS/network errors) lives in `src/api/client.js`.

When deploying a backend:
1. Ensure your backend implements the endpoints listed in `docs/API_ENDPOINTS.md`.
2. Enable **CORS** on your backend to allow your Vercel domain (e.g., `https://your-app.vercel.app`) and `http://localhost:5173` for local dev.
3. Set `VITE_API_BASE_URL` to your HTTPS backend API URL.

---

## 10. Production Build Instructions

Verify the exact build Vercel runs:

```bash
npm run build
```

This creates the optimized static bundle inside `dist/`. To preview the production build locally:

```bash
npm run preview
```

---

## 11. Vercel Account Setup

1. Go to [https://vercel.com/signup](https://vercel.com/signup).
2. Choose **Continue with GitHub** so Vercel can access your repositories and trigger automatic deployments.

---

## 12. GitHub Repository Setup

1. Initialize Git in the project root (if not already initialized):
   ```bash
   git init
   git branch -M main
   ```
2. Verify `.env` files are excluded before staging:
   ```bash
   git status
   ```
   Confirm `.env` does **not** appear in untracked files (`.gitignore` excludes `.env`, `.env.local`, `.env.*.local`, `node_modules/`, and `dist/`).
3. Create an initial commit:
   ```bash
   git add .
   git commit -m "Prepare Velora frontend for production and Vercel deployment"
   ```
4. Create a new repository on GitHub (via [https://github.com/new](https://github.com/new)) named e.g. `velora-blood-bank` (do **not** initialize with a duplicate README if pushing an existing repo).

---

## 13. Pushing the Project to GitHub

Link your local repository to GitHub and push `main`:

```bash
git remote add origin https://github.com/<your-username>/velora-blood-bank.git
git push -u origin main
```

---

## 14. Connecting GitHub with Vercel

1. Log in to the [Vercel Dashboard](https://vercel.com/dashboard).
2. Click **Add New… → Project**.
3. Under **Import Git Repository**, select your `velora-blood-bank` repository and click **Import**.
4. Grant repository permissions if prompted.

---

## 15. Configuring Vercel Project Settings

Vercel automatically detects Vite, and `vercel.json` locks in the exact settings:
- **Framework Preset:** `Vite`
- **Root Directory:** `./`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Install Command:** `npm install`

Do not override the Output Directory to `build`; Vite outputs to `dist`.

---

## 16. Configuring Production Environment Variables

In the Vercel import screen (or **Project → Settings → Environment Variables**):

**For standalone demo deployment (with seed data):**
- `VITE_ENABLE_SEED_DATA` = `true`
- `VITE_API_BASE_URL` = `http://localhost:5000/api`
- `VITE_API_TIMEOUT_MS` = `10000`

**For live backend deployment:**
- `VITE_ENABLE_SEED_DATA` = `false`
- `VITE_API_BASE_URL` = `https://api.your-backend-domain.com/api`
- `VITE_API_TIMEOUT_MS` = `10000`

Select **Production**, **Preview**, and **Development** scopes as needed, then click **Save**.

---

## 17. Deploying the Project

1. Click **Deploy** in Vercel.
2. Vercel runs `npm install`, then `npm run build`, and uploads `dist/`.
3. Once complete, Vercel provides your live HTTPS URL (e.g., `https://velora-blood-bank.vercel.app`).

---

## 18. Testing the Deployed Application

After deployment completes, verify:
1. Open the root URL (`/`) and verify the landing page, KPI tiles, and blood bank snapshot load without console errors.
2. Navigate to `/dashboard`, `/donors`, `/inventory`, `/donations`, `/hospitals`, `/requests`, `/team`, `/api-config`.
3. **Refresh the browser (`F5` / `Ctrl+R`) directly on a nested route** like `/dashboard` or `/donors` — `vercel.json` rewrites it to `index.html` so it loads cleanly instead of returning a Vercel 404.
4. Visit a non-existent path like `/does-not-exist` and verify the custom **Error 404 — Page Not Found** view appears with working **Return to Homepage** and **Go Back** buttons.
5. Test opening modals (`Esc` key and clicking outside dismisses them), adding/editing/deleting a record (in seed mode), and testing desktop + mobile viewport widths.

---

## 19. Custom Domain Configuration

1. In your Vercel project, go to **Settings → Domains**.
2. Enter your domain (e.g., `velora.yourdomain.com`) and click **Add**.
3. Add the DNS `A` or `CNAME` record shown by Vercel at your DNS provider.
4. Vercel automatically provisions and renews TLS/HTTPS certificates.

---

## 20. Troubleshooting Common Deployment Errors

| Symptom | Cause | Fix |
|---------|-------|-----|
| **404 on page refresh** (`/dashboard`) | Missing SPA rewrite rules | Ensure `vercel.json` is committed at the repo root with the `/index.html` rewrite rule. |
| **Blank page after deploy** | Wrong Output Directory or runtime JS error | Confirm Output Directory is `dist` and check browser DevTools Console. |
| **Env var changes not appearing** | Vite bakes `VITE_*` variables at build time | After editing Environment Variables in Vercel, trigger a **Redeploy** (Deployments → `...` → Redeploy). |
| **CORS error in Live API mode** | Backend missing `Access-Control-Allow-Origin` | Allow your `https://*.vercel.app` and custom domain origins in backend CORS middleware. |
| **Mixed Content blocked** | Frontend on `https://` calling `http://` backend | Host your backend on `https://` in production. |
| **Build fails on Node version** | Outdated Node runtime | Check Vercel **Settings → General → Node.js Version** is `20.x` or `22.x` / `24.x`. |

---

## 21. How to Update the Project After Deployment

1. Make your code changes locally.
2. Run tests and verify the production build:
   ```bash
   npm test
   npm run build
   ```
3. Commit and push to GitHub:
   ```bash
   git add .
   git commit -m "Update frontend functionality"
   git push origin main
   ```

---

## 22. How to Redeploy New Changes

- **Automatic Redeploy (Recommended):** Pushing to `main` automatically triggers a new Vercel **Production** build and deployment. Pushing to any feature branch (e.g., `git push origin feature/new-ui`) automatically creates an isolated **Preview Deployment** URL.
- **Manual Redeploy (after env var updates):** Open Vercel Dashboard → **Deployments** → click `•••` on the latest deployment → **Redeploy**.

---

## 23. How to Configure a Future Backend

1. Deploy your Express/Node, FastAPI, or Spring Boot API with HTTPS enabled and the MySQL schema (`database/schema.sql`).
2. Configure backend CORS to allow your Vercel production domain (and `Authorization` / `Content-Type` headers).
3. Update Vercel Environment Variables:
   - `VITE_ENABLE_SEED_DATA=false`
   - `VITE_API_BASE_URL=https://your-backend-api.com/api`
4. Trigger a Vercel redeploy so the production build picks up the new `VITE_*` values.
5. If endpoint paths change in your backend, update only `src/api/config.js` — no individual UI pages need to change.

---

## 24. Rollback Instructions

If a deployment introduces a regression:
1. Open your project in the **Vercel Dashboard → Deployments**.
2. Locate the previous healthy deployment in the list.
3. Click the `•••` menu → **Instant Rollback** (or **Promote to Production**).
4. Traffic switches back immediately with zero rebuild wait time.

---

## 25. Production Maintenance Checklist

- [ ] `npm audit` shows 0 high/critical vulnerabilities.
- [ ] `npm test` and `npm run build` pass before every merge to `main`.
- [ ] `.env` files are never committed to GitHub.
- [ ] Only safe public values use `VITE_*` prefixes.
- [ ] `VITE_ENABLE_SEED_DATA` is set intentionally (`true` for demo, `false` for live API).
- [ ] Backend CORS and HTTPS certificates are verified when Live API mode is active.
- [ ] Custom 404 route and nested route refreshes work after each deployment.
