# Velora — Blood Bank Management System (React Frontend)

Complete, responsive React frontend for **Velora**, built from the `Blood_Bank_Management_System` MySQL schema (12 tables + 4 stored procedures) with a centralized REST API layer and an environment-toggled seed database, ready for Vercel deployment.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Seed Data Mode vs Live Backend Mode

- **Mode A (`VITE_ENABLE_SEED_DATA=true`, default):** Runs against an isolated in-browser `localStorage` seed store (`src/data/mockDatabase.js` + `src/api/mockService.js`) with SQL constraint checks (`age >= 18`, `quantity < 350`, 10-digit phones, unique constraints, etc.).
- **Mode B (`VITE_ENABLE_SEED_DATA=false`):** Sends all requests to your REST backend at `VITE_API_BASE_URL`. Zero fake records are shown; empty backend responses render empty states and connection failures render retry banners.
- See [deployment.md](./deployment.md) for complete GitHub-to-Vercel deployment instructions.

## Available Scripts

- `npm run dev` — Start local Vite dev server (`http://localhost:5173`)
- `npm test` — Run Vitest unit & routing/component tests
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` — Preview production build locally

## Project Structure

- `database/schema.sql` — MySQL `Blood_Bank_Management_System` schema
- `docs/API_ENDPOINTS.md` — Complete backend REST API and Stored Procedure contract
- `vercel.json` — Vercel SPA fallback rewrites and security headers
- `src/config/constants.js` — Shared blood groups and domain enums
- `src/api/config.js` — Centralized `ENDPOINTS`, `AUTH_ENDPOINTS`, & `API_CONFIG`
- `src/api/client.js` — Centralized HTTP transport, auth token handling, timeouts, & error normalization
- `src/api/mockService.js` — Isolated seed data service
- `src/api/services/` — `bloodBankApi.js` (12 tables + 4 stored procedures) & `authService.js`
- `src/pages/` — Landing Page, Operations Dashboard, Donors & Appointments, Banks & Stock, Donations & Labs, Hospitals & Recipients, Requests & Ledger, Doctors & Staff, API Configuration Explorer, and custom 404 page
