# Velora — Blood Bank Management System (React Frontend)

Complete, responsive React frontend for **Velora**, built directly from the `Blood_Bank_Management_System` MySQL schema (12 tables + 4 stored procedures) and pre-configured with a REST API service layer for backend integration.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Mock Mode vs Live Backend Mode

- By default (`VITE_USE_MOCK_API=true` in `.env`), the frontend runs against an in-browser `localStorage` mock store pre-populated with the SQL seed rows and SQL constraint checks (`age >= 18`, `quantity < 350`, 10-digit phones, unique constraints, etc.).
- When your backend server is ready at `http://localhost:5000/api`:
  1. Set `VITE_USE_MOCK_API=false` in `.env` (or toggle **Mock DB / Live API** in the top navigation bar or `/api-config` page).
  2. Vite dev proxy automatically forwards `/api/*` requests to `http://localhost:5000`.

## Project Structure

- `database/schema.sql` — MySQL `Blood_Bank_Management_System` schema.
- `docs/API_ENDPOINTS.md` — Complete backend REST API and Stored Procedure contract.
- `src/api/config.js` — Centralized `ENDPOINTS` registry & `API_CONFIG`.
- `src/api/client.js` — Unified HTTP + Mock Database client.
- `src/api/services/bloodBankApi.js` — CRUD services for all 12 tables + 4 stored procedures.
- `src/pages/` — Landing Page, Operations Dashboard, Donors & Appointments, Banks & Stock, Donations & Labs, Hospitals & Recipients, Requests & Ledger, Doctors & Staff, and API Configuration Explorer.
