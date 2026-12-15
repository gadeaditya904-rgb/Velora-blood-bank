# Velora authentication backend

This Django REST API provides real account authentication for the existing Velora frontend. It includes Google ID-token verification and Velora JWT sessions, plus email/password login and registration. It does not yet implement the blood-bank inventory, donor, hospital, request, or reporting APIs.

## Local setup (Windows PowerShell)

1. Open a terminal in this `backend` folder.
2. Create and activate a Python environment:

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```

3. Install backend packages:

   ```powershell
   python -m pip install -r requirements.txt
   ```

4. Create the private backend environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

5. Edit `backend/.env`. Set `DJANGO_SECRET_KEY` to a random value generated with:

   ```powershell
   python -c "import secrets; print(secrets.token_urlsafe(64))"
   ```

   Set `GOOGLE_CLIENT_ID` to the same Google Web Client ID as the frontend's `VITE_GOOGLE_CLIENT_ID`. Leave `DB_ENGINE=sqlite` for a simple local setup. Never put a Google client secret in the frontend `.env` or a `VITE_` variable.

6. Create the local database tables and start Django:

   ```powershell
   python manage.py migrate
   python manage.py runserver 8000
   ```

The API is available at `http://localhost:8000/api/auth/`.

## Start the frontend

In a second terminal, from the repository root (the folder containing `package.json`), set these values in the frontend `.env`:

```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
```

Use the same Web Client ID in `backend/.env` as `GOOGLE_CLIENT_ID`. The Google Cloud OAuth client must list `http://localhost:5173` as an authorized JavaScript origin. Restart Vite after editing its `.env`, then run:

```powershell
npm run dev
```

Open `http://localhost:5173/login`. Google authentication will not use the browser seed-data mode: successful login requires the live Django endpoint.

## Authentication endpoints

| Method | URL | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/google/` | Verify `{ "credential": "<Google ID token>" }`, find/create a user, return Velora JWTs and user profile. |
| `POST` | `/api/auth/login/` | Verify `{ "email": "...", "password": "..." }`, return Velora JWTs and profile. |
| `POST` | `/api/auth/register/` | Create `{ "name": "...", "email": "...", "password": "..." }`, return Velora JWTs and profile. |
| `POST` | `/api/auth/logout/` | Authenticated logout acknowledgement. The frontend clears its local access token; JWT access tokens expire after 20 minutes. |
| `GET` | `/api/auth/me/` | Return the authenticated profile. |

Successful login response:

```json
{
  "token": "<Velora access JWT>",
  "refresh": "<Velora refresh JWT>",
  "user": {
    "name": "Example User",
    "email": "person@example.com",
    "role": "Staff"
  }
}
```

Google's ID token is checked server-side for its signature, issuer, expiry and audience. The backend requires Google's verified email claim and maps the stable `sub` claim to a Velora account. It never accepts the Google ID token as the Velora session token. Google token verification requires an internet connection from the backend.

## Optional MySQL configuration

Create/select the MySQL database and set `DB_ENGINE=mysql`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT` in `backend/.env`. Then run `python manage.py migrate`. For a beginner local run, SQLite is already configured and requires no database server.

## Security and scope notes

- `backend/.env` is ignored by Git. Keep production secrets in the hosting provider's secret manager.
- Set `DJANGO_DEBUG=false`, configure real `DJANGO_ALLOWED_HOSTS`, and set `CORS_ALLOWED_ORIGINS` to the exact HTTPS frontend origin in production.
- The existing MySQL blood-bank schema does not define a user/account table. This authentication backend uses Django's own user tables and adds a Google identity table; it does not migrate or implement the other blood-bank CRUD endpoints.
- The Google endpoint is rate-limited. The backend issues short-lived access tokens and a refresh token. The current frontend stores/uses the access token; a refresh workflow is not wired into the frontend yet.
