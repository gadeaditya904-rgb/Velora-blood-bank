# Velora Authentication and Google Login Setup

## Current project status — read first

This repository contains the React/Vite frontend and now includes a Django REST authentication backend in `backend/`. The backend verifies Google ID tokens on the server and issues Velora JWTs. Follow `backend/README.md` to configure and run it. There is no `AUTHENTICATION_SETUP.md` in the repository.

The existing login screen uses email and password:

- In seed mode (VITE_ENABLE_SEED_DATA=true, the current default), sign-in and registration use a browser-local demo store. This is for development/demo use only.
- In live mode (VITE_ENABLE_SEED_DATA=false), the frontend calls /api/auth/login, /api/auth/register, and /api/auth/logout under the configured API base URL. If the server returns a token, the frontend sends it on later requests as Authorization: Bearer … .
- When VITE_GOOGLE_CLIENT_ID is configured, the Google button sends the Google ID-token credential to POST /api/auth/google/ relative to VITE_API_BASE_URL. This always uses the live API, even if seed mode is selected. The frontend requires a Velora token (token or access) and a user object with email; it never accepts the Google ID token as the Velora token.
- A profile method for /api/auth/me exists but no page calls it. A refresh path constant exists, but no refresh operation is implemented.
- The new local Django API runs on port 8000 and uses SQLite by default; MySQL can be configured separately in `backend/.env`.

**Google login requires both frontend and backend environment variables.** The backend verifies the credential against `GOOGLE_CLIENT_ID`; the frontend uses a JavaScript callback, not a Google redirect callback.

This guide explains how to configure credentials and the backend contract still required.

## 1. Google Cloud Console setup

Open the [Google Cloud Console](https://console.cloud.google.com/) and sign in with the Google account that should own/administer the project. Google may adjust menu labels; see its current [Google Identity Services client ID guide](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).

1. In the project picker, select the Velora project. If you do not have one, choose **New project**, name it, create it, then select it.
2. Open **Google Auth Platform** from the navigation menu. If prompted, choose **Get started**.
3. Open **Branding** (OAuth consent screen). Set an accurate app name, support email, developer contact email, and requested home page/privacy/terms links. Use domains you control, then save.
4. Open **Audience**. Choose **Internal** only if users belong to the eligible Google Workspace organization. Otherwise select **External**. When an External app is in Testing, add each tester's Google account under **Test users**. Untested accounts may get access_denied. See Google's [OAuth app status guidance](https://developers.google.com/identity/protocols/oauth2/production-readiness/overview).
5. Open **Data Access** and request only identity scopes needed for sign-in, normally openid, email, and profile. Do not request unrelated Google data.
6. Open **Clients**, choose **Create client**, select **Web application**, and enter a recognizable name.
7. Configure Authorized JavaScript origins as described below. Configure Authorized redirect URIs only if the implemented flow requires one; see the next section.
8. Save/create the client. Copy its **Client ID** to your private configuration notes. If Google shows a **Client secret**, keep it server-side. Never put it in frontend code, Vite variables, Git, or chat.
9. Set the Client ID as VITE_GOOGLE_CLIENT_ID in the frontend root .env, then restart Vite. This client ID is public; never put the client secret in a VITE_ variable.

Official console help: [OAuth branding](https://support.google.com/cloud/answer/15549049?hl=en), [Audience settings](https://support.google.com/cloud/answer/15549945?hl=en).

### Authorized JavaScript origins

An origin is the scheme, hostname, and optional port where the browser-loaded app runs. It has no path. For this Vite development server, add:

    http://localhost:5173

For a deployed frontend, add its real origin, for example:

    https://your-domain.com

These are examples only. Use the exact URL shown in the browser. http://localhost:5173, http://127.0.0.1:5173, and another port are different origins. Google permits localhost for development; use HTTPS for production.

### Redirect URI vs frontend origin vs backend URL

A **JavaScript origin** identifies the site running Google sign-in JavaScript. A **redirect URI** is a complete URL used by an OAuth redirect/authorization-code flow. They are not interchangeable.

The implemented frontend GIS flow is: Google returns an ID-token credential to a frontend JavaScript callback; the frontend sends that credential to the backend; the backend must verify it and issue a Velora session/token. For this callback-based flow, configure the frontend origin. A Google redirect URI is not needed unless the backend integration changes to a redirect or authorization-code flow.

**Current code does not use a Google redirect or callback URL. Do not register a guessed callback path.** If a future backend selects a redirect/code flow, its developer must supply the exact callback URL; configure that exact value in Authorized redirect URIs. The backend host alone is insufficient to determine the callback path.

Example environments (replace with actual URLs):

- Development frontend origin: http://localhost:5173
- Development backend base URL: http://localhost:8000
- Production frontend origin: https://your-domain.com
- Production backend base URL: https://api.your-domain.com

For a browser GIS button, the frontend origin is the JavaScript origin. The backend is where the ID token is verified; its base URL is not automatically a JavaScript origin. A redirect URI, if the chosen flow requires one, is a specific backend callback path defined by that implementation. See Google's [GIS integration guide](https://developers.google.com/identity/gsi/web/guides/integrate).

## 2. Credentials and whether they are required

| Variable | Purpose / source | Requirement in this project |
|---|---|---|
| GOOGLE_CLIENT_ID / VITE_GOOGLE_CLIENT_ID | Web application OAuth client in Google Auth Platform → Clients. The frontend reads VITE_GOOGLE_CLIENT_ID; the backend uses the ID as the token audience. | Required for the current Google button. Configure it in the frontend root .env. |
| GOOGLE_CLIENT_SECRET | Client details in Google Cloud. | Not used by the current frontend. Usually unnecessary for GIS ID-token verification; required only if a selected confidential backend authorization-code exchange uses it. Server-side only. |
| DJANGO_SECRET_KEY | Generate a cryptographically random key for Django, for example with Python: python -c "import secrets; print(secrets.token_urlsafe(64))" | Required in `backend/.env`; never put in a VITE_ variable. |
| DB_NAME | Database name from your MySQL provider/administrator. | Optional locally because Django uses SQLite by default; required with DB_ENGINE=mysql. |
| DB_USER | MySQL username from the provider/administrator. | Optional with SQLite; required with MySQL. |
| DB_PASSWORD | MySQL password from the provider/administrator. | Optional with SQLite; required with MySQL; keep secret. |
| DB_HOST | MySQL hostname from the provider (often localhost for local development). | Optional with SQLite; required with MySQL. |
| DB_PORT | MySQL port from provider (commonly 3306; use the assigned value). | Optional with SQLite; required with MySQL. |
| VITE_API_BASE_URL | Frontend API host/prefix; local Django default is http://localhost:8000/api. | Used when frontend is configured to contact the live API. |
| VITE_ENABLE_SEED_DATA | true selects local browser seed data; false selects live API mode. | Optional; current default is true. |
| VITE_API_TIMEOUT_MS | Frontend API request timeout in milliseconds. | Optional; current default is 10000. |

The Google Client ID/Secret, Django secret key, and MySQL credentials are different things. Google ID tokens must be verified server-side; a browser-supplied name or email is not proof of identity. See Google's [server-side ID-token verification guidance](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).

## 3. Environment files

### Frontend `.env`

The Vite project root (same directory as package.json) contains .env.example. Copy it to .env and replace values only when needed:

    VITE_API_BASE_URL=http://localhost:8000/api
    VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_WEB_CLIENT_ID.apps.googleusercontent.com
    VITE_ENABLE_SEED_DATA=true
    VITE_API_TIMEOUT_MS=10000

For live API mode, set VITE_ENABLE_SEED_DATA=false and set VITE_API_BASE_URL to the actual API host/prefix. For Django on the example port, use http://localhost:8000/api; Google sign-in then calls http://localhost:8000/api/auth/google/. Set VITE_GOOGLE_CLIENT_ID to the Web application client ID and restart Vite. Every VITE_ value is bundled into browser code. **Never put a Google client secret, Django secret, database password, or JWT signing secret in this frontend file.**

The repository's .gitignore excludes .env, .env.local, and local variants. Keep secrets in local ignored files or hosting-provider secret settings; commit only placeholders. Do not share credential values in screenshots, logs, commits, or chat.

### Backend `backend/.env`

The Django server reads its own `backend/.env`, separate from the Vite root `.env`. Copy `backend/.env.example` and follow [backend/README.md](backend/README.md) to set a private Django key and the Google Client ID. SQLite is the default; MySQL credentials are needed only when `DB_ENGINE=mysql` is selected. In production set `DJANGO_DEBUG=false`, use HTTPS, restrict allowed hosts/origins, and store secrets in the hosting provider's secret settings, not Git.

Restart Vite after changing its variables. Restart Django and worker processes after changing backend variables. Do not print secret values to verify configuration.

### Try the frontend locally

1. In the project root, copy .env.example to .env if you have not already done so.
2. Set VITE_GOOGLE_CLIENT_ID to your Web application Client ID.
3. Set VITE_API_BASE_URL=http://localhost:8000/api if your Django server uses the example port, and set VITE_ENABLE_SEED_DATA=false.
4. Start Vite with npm run dev and open http://localhost:5173. The Google origin must be listed in Google Cloud.
5. Start the Django server separately. It must allow the frontend origin and implement POST /api/auth/google/ as described below.

Without that backend endpoint, Google can display its account chooser, but Velora sign-in will end with a network/API error. This is expected until the backend is added.

## 4. Configure development and production

| Environment | Frontend origin | Backend base URL |
|---|---|---|
| Development | http://localhost:5173 | http://localhost:8000 |
| Production | https://your-domain.com | https://api.your-domain.com |

These are examples, not current Velora service URLs. For a GIS browser button, add the frontend origin to Authorized JavaScript origins. The backend base URL is not automatically a JavaScript origin. Add an Authorized redirect URI only if a future implementation defines a redirect/code callback, and use its exact full URL. No such route exists today.

Configure backend CORS separately to allow the exact frontend origin; Google OAuth settings do not configure API CORS. In production use HTTPS for frontend-to-backend token submission. Have the backend verify Google's ID token, then issue Velora's own application session/token; do not use Google's ID token as the long-lived API token.

## 5. Google login activation checklist

Google sign-in completes only when Django is running, both environment files have matching Google Client IDs, and the endpoint is reachable.

- [ ] Google Cloud project created or selected.
- [ ] Google Auth Platform configured.
- [ ] Branding/consent screen configured.
- [ ] Audience selected; test users added when External app is in Testing.
- [ ] Web OAuth Client ID generated.
- [ ] Development and production JavaScript origins configured.
- [ ] Redirect URI configured only if the implemented flow needs it and supplies the exact callback.
- [ ] VITE_GOOGLE_CLIENT_ID set in the frontend root .env.
- [ ] GOOGLE_CLIENT_SECRET configured server-side only if required by the chosen flow.
- [ ] Django secret generated and stored outside the frontend.
- [ ] MySQL credentials configured in backend environment.
- [ ] Backend database connectivity verified.
- [x] Frontend Google Identity Services button and client-ID configuration implemented.
- [x] Django POST /api/auth/google/ endpoint implemented in `backend/`.
- [x] Backend verifies Google token signature, issuer, audience, expiry, and verified email.
- [ ] Velora application token/cookie flow verified.
- [ ] Refresh rotation/logout invalidation tested if JWT refresh is implemented.
- [ ] Protected APIs reject unauthenticated/unauthorized requests.

## 6. Troubleshooting

- **400 redirect_uri_mismatch:** There is no callback in current code. For a future redirect/code flow, compare the exact callback from backend configuration with Authorized redirect URIs. Scheme, host, port, path, and trailing slash must match. Do not enter only the frontend origin.
- **origin_mismatch:** Compare the browser origin (scheme + hostname + port) with Authorized JavaScript origins. Remove paths and trailing slash. Add localhost and 127.0.0.1 separately if both are used.
- **403 access_denied:** Check Audience, organization policy, and that the exact Google account is listed as a test user for an External app in Testing.
- **Invalid Google Client ID:** Use the Web application Client ID from the correct Cloud project, with no extra spaces/quotes. Do not use the secret in its place. Backend audience must match.
- **Consent screen not configured:** Finish Branding, Audience, and required Data Access settings and save. Request only necessary scopes.
- **App in testing / user not a tester:** Add the account in Google Auth Platform → Audience → Test users. Wider release may require publishing/verification steps based on audience and scopes.
- **Invalid/expired Google ID token:** Django verifies it with Google's maintained library, checking signature, issuer, audience, and expiry. Obtain a fresh credential. Never trust an unverified decoded token.
- **CORS errors:** Allow the exact frontend origin in `backend/.env` under `CORS_ALLOWED_ORIGINS`. This is separate from Google origin configuration.
- **Django database connection error:** SQLite is the local default. For MySQL, confirm backend loaded DB_NAME, DB_USER, DB_PASSWORD, DB_HOST, DB_PORT; verify MySQL service, network/firewall, permissions, and driver. Do not expose connection strings in errors/logs.
- **JWT authentication failure:** Send the Velora application access token in Authorization: Bearer …, not the Google ID token. Check expiry and backend signing configuration. The current frontend has no refresh call.
- **Google button is disabled or absent:** Set VITE_GOOGLE_CLIENT_ID in the frontend root .env and restart Vite. It must be the Web application client ID.
- **Google succeeds but Velora displays an error:** The backend must implement the contract below and return its own application token plus a user object. A Google ID token alone is not a Velora session.

## 7. Implemented backend contract

The frontend sends this request to the configured API base URL plus /auth/google/:

    POST /api/auth/google/
    Content-Type: application/json
    { "credential": "<Google ID token from Google Identity Services>" }

Expected success response:

    HTTP 200
    {
      "token": "<Velora application access token>",
      "user": {
        "name": "Example User",
        "email": "user@example.com",
        "role": "Staff"
      }
    }

The frontend also accepts the token field as access for compatibility with common JWT response formats. The server must return a user object with email. The frontend stores the server token/user in its existing session state and sends the token as a Bearer token. Do not return Google's credential as token. Return a clear 400 for malformed/invalid credentials, 401 for rejected identity, and a JSON detail/message for user-readable errors.

The Django implementation is in `backend/accounts/views.py`. It verifies signature, issuer, expiry, and audience against `GOOGLE_CLIENT_ID`, requires Google's verified email, uses `sub` as the stable Google identity, and issues Velora JWTs. It applies login throttling and exact CORS allowlisting. It uses Django's auth tables and a separate Google identity table because the supplied blood-bank SQL schema has no user/account table. Never expose a Google client secret to the frontend.

## 8. Credentials I Need to Configure Manually

| Variable | Where to obtain it | Mandatory? |
|---|---|---|
| GOOGLE_CLIENT_ID / VITE_GOOGLE_CLIENT_ID | Google Cloud Console → Google Auth Platform → Clients → Web application client | Required for the frontend Google button; set as VITE_GOOGLE_CLIENT_ID in the Vite .env |
| GOOGLE_CLIENT_SECRET | Same OAuth client details | Only for a selected backend code-exchange flow that needs it; never in frontend |
| DJANGO_SECRET_KEY | Generate securely and put in `backend/.env` | Required |
| DB_NAME, DB_USER, DB_PASSWORD, DB_HOST, DB_PORT | MySQL provider/database administrator | Required only if selecting MySQL; SQLite is the local default |
| VITE_API_BASE_URL | Local backend or deployed API host/prefix | Required for the frontend to reach the backend; local default is `http://localhost:8000/api` |
| VITE_ENABLE_SEED_DATA | Set in frontend root .env | Optional; false enables live API mode |
| VITE_API_TIMEOUT_MS | Set in frontend root .env | Optional; defaults to 10000 ms |

Keep `VITE_` values in the frontend environment and Django/database secrets in `backend/.env` or the backend host's secret settings. Never commit or share secret values. A client secret accidentally committed to a sample file should be rotated in Google Cloud Console; removing it from the file does not revoke it.

