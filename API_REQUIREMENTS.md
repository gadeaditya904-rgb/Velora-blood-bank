# Velora API Requirements

Status labels: **Existing** means a path/method is configured or called by the frontend today. **Required proposal** means the recommended DRF contract for a future backend; it is not implemented here. The supplied MySQL schema is the source of truth. This document audits the frontend and describes APIs only.

## Scope and current frontend

The app is React + Vite + React Router. Its API client is in `src/api/client.js`, endpoint constants in `src/api/config.js`, services in `src/api/services/`, shared overview loading in `src/context/VeloraContext.jsx`, and the endpoint demo in `src/pages/ApiIntegrationPage.jsx`. It supports seed/mock mode and a live JSON API mode. The live base URL defaults to `http://localhost:5000/api`; endpoint paths are currently unversioned and omit trailing slashes.

There are 11 product routes plus a not-found fallback: `/`, `/learn-more`, `/login`, `/dashboard`, `/donors`, `/inventory`, `/donations`, `/hospitals`, `/requests`, `/team`, `/api-config`. The dashboard and operational pages are guarded by `ProtectedRoute`; API configuration is further role-gated in the UI. UI route guards are not a substitute for backend authorization.

## Page and user-action mapping

| Page / feature | User action and current data behavior | Tables | Existing frontend API use | Required API behavior |
|---|---|---|---|---|
| Landing `/` | View current blood availability, centers and pending requests; submit donation appointment or blood request. Overview loads stock, banks and requests without a signed-in user. | `blood_stock`, `blood_bank`, `blood_request`, `appointment`, plus request form `recipient`, `hospital` | GET `/blood-stock`, `/blood-banks`, `/requests`; POST `/appointments`, `/requests` | Public read limited to non-identifying availability/center data; validated and rate-limited appointment/request creation. Do not expose donor/recipient records publicly. |
| Learn more `/learn-more` | Read-only donation guidance | None | None | None. |
| Login `/login` | Sign in or register account | No matching account table in supplied schema | POST `/auth/login`, `/auth/register` | Authentication provider/user store must be specified outside these 12 tables. Return access token and safe user profile. |
| Dashboard `/dashboard` | View totals, stock distribution, request states, donation activity, alerts and recent transactions; refresh data | `donor`, `recipient`, `blood_stock`, `blood_bank`, `hospital`, `blood_request`, `blood_test`, `blood_transaction`, `blood_donation` | Context GETs the first seven; page GETs `/transactions`, `/donations`; statistics are derived client-side | Secure reads for source collections. Summary/report endpoint is optional, not currently required; if added, it must derive from the same schema and preserve current metric definitions. |
| Donors & appointments `/donors` | Search/filter donors and appointments; create, edit, delete both; choose donor and bank from lists | `donor`, `appointment`, `blood_bank` | CRUD for `/donors`, `/appointments`; GET `/blood-banks` | List/detail/create/update/delete; unique contact validation; relation IDs must refer to existing donor/bank. Search/filter can be server-side query params. |
| Inventory `/inventory` | Browse/filter stock and banks; add/edit/delete stock batches and bank records; review units, component, collection and expiry | `blood_stock`, `blood_bank` | CRUD for `/blood-stock`, `/blood-banks` | Same CRUD; validate FK and non-negative units; protect stock changes and prevent invalid issue/expiry operations. |
| Donations & screening `/donations` | Browse/create/edit/delete donations and screening results; choose donors/banks/donations | `blood_donation`, `blood_test`, `donor`, `blood_bank` | CRUD for `/donations`, `/blood-tests`; GET `/donors`, `/blood-banks` | Same CRUD; validate all references, constraints, screening results and release eligibility. Restrict HIV/hepatitis results to authorized clinical roles. |
| Hospitals & recipients `/hospitals` | Manage hospital and recipient records; select hospital | `hospital`, `recipient` | CRUD for `/hospitals`, `/recipients` | Same CRUD; validate relation and unique phone values; protect personal/contact details. |
| Requests & transactions `/requests` | Manage requests and transaction ledger; choose recipient, hospital, stock; filter status/priority | `blood_request`, `blood_transaction`, `recipient`, `hospital`, `blood_stock` | CRUD for `/requests`, `/transactions`; GET `/recipients`, `/hospitals`, `/blood-stock` | Same CRUD plus recommended atomic fulfillment operation so issue, stock decrement and request status cannot diverge. |
| Doctors & staff `/team` | Manage clinicians and staff; select hospital for doctor | `doctor`, `staff`, `hospital` | CRUD for `/doctors`, `/staff`; GET `/hospitals` | Same CRUD; enforce unique phone/email/licence, phone length, experience/salary/gender rules. Limit salary and licence visibility by role. |
| API configuration `/api-config` | Set live API base URL, switch seed/live mode, inspect endpoint/procedure catalog and run API checks | All API resources; no SQL writes from this page | Uses configured services and test requests; mode/base URL are browser settings | No extra business endpoint required. Server must enforce CORS, authentication and authorization independent of this page. |

## Existing frontend API surface

- 12 resource service groups: donors, hospitals, recipients, blood banks, blood stock, donations, requests, transactions, doctors, staff, blood tests, appointments.
- Each generic resource service implements collection `GET`/`POST`, detail `GET`/`PUT`/`PATCH`/`DELETE` (72 resource method/path combinations in client code). The visible endpoint catalog lists only `GET`/`POST`/`PUT`/`DELETE`, so it understates the actual helper.
- Auth paths: `POST /auth/login`, `POST /auth/register`, `POST /auth/logout`, `POST /auth/refresh` (constant only; no caller), `GET /auth/me` (method exists; no caller). Login/register/logout are called. Live login body is `{email,password}`; registration is `{name,email,password}`. Client accepts optional `{token,user}` and has fallbacks.
- Four configured/wrapped procedure reads: donors by blood group, donations by donor, recipients by hospital, and available stock by bank. Their actual SQL definitions were not in the supplied schema attachment, and app pages do not call them.
- `getAll(queryParams)` serializes query params, but current screens mostly fetch whole collections and filter/aggregate locally. `getById` and `patch` exist in the helper but no page call was found.
- Current callers expect entity `GET` responses to be JSON arrays. If DRF pagination is enabled, the response must be adapted to `{count,next,previous,results}` or the frontend must normalize `results`; silently treating that object as an empty array loses records.

## Proposed DRF contract conventions

Use `/api/v1/`, trailing slashes, JSON, integer IDs, ISO-8601 dates (`YYYY-MM-DD`) and 24-hour times (`HH:MM[:SS]`). Follow the endpoint inventory and schema mapping in the companion files. For authenticated endpoints use the chosen DRF-compatible token/session scheme consistently. Do not store passwords or expose raw authentication records through these domain resources.

Suggested list response: `{"count": 1, "next": null, "previous": null, "results": [{...}]}`. If retaining the current frontend's array contract, document and implement that explicitly or adapt `getAll`; do not mix response formats. Create returns the created representation with `201`; update returns representation with `200`; delete returns empty `204`.

Baseline errors: `400` validation, `401` missing/expired authentication, `403` insufficient permission, `404` absent resource, `409` uniqueness or business conflict where the API chooses conflict semantics, `429` throttling, `500` unexpected server error. DRF validation errors should consistently return field-keyed JSON details.

Suggested query parameters for lists: `page`, `page_size`, `ordering`; use field filters such as `blood_group`, `bank_id`, `hospital_id`, `donor_id`, status, date ranges and `search` only on fields relevant to that resource. These are recommended API capabilities; current frontend filters are primarily local and do not prove every parameter is required today.

## Relationship and privacy requirements

The SQL declares 10 foreign keys, all nullable because none of their FK columns is declared `NOT NULL`. Each is a many-to-one from the child to its parent (and one-to-many in reverse); there are no declared one-to-one or many-to-many relationships. Use FK IDs in write payloads. Read serializers may include a small safe nested summary only when useful, but avoid returning entire related personal records. Protect donor/recipient contacts, doctor licence data, staff salary and especially lab screening results with role permissions. Public availability responses should aggregate or omit identifying information.

