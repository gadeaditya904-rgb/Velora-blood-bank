# Velora API Endpoint Inventory

This is a **proposed Django REST Framework contract**, not implemented routes. Existing unversioned frontend routes are listed in `API_GAP_REPORT.md`. Proposed URLs use `/api/v1/`, REST resource names and trailing slashes. `{id}` denotes that resource's primary key. All JSON examples omit generated IDs on create unless stated. Schema column spelling/case is preserved, including `Address`, `contact_persson`, `specilization`, `HIV_result` and `Hepatitis_result`.

## Shared contract

- Authentication: bearer token or configured DRF session authentication. All operational CRUD is authenticated; writes require the relevant role. Public landing reads are limited to blood availability and center listings. Public appointment/request writes require throttling and server-side validation.
- List: `GET /resource/` → `200` with `{"count":N,"next":null,"previous":null,"results":[...]}`. Query params: `page`, `page_size`, `ordering`, `search` and applicable field filters. Frontend currently expects arrays, so pagination needs a client adapter or explicit array contract.
- Detail: `GET /resource/{id}/` → `200` representation; `404` if absent.
- Create: `POST /resource/` → `201` created representation; `400` validation; `401/403` authorization; `409` conflict if a unique/business constraint conflict is represented that way.
- Replace: `PUT /resource/{id}/` → `200`; `400/404/409` as applicable.
- Partial update: `PATCH /resource/{id}/` → `200`; same errors as PUT.
- Delete: `DELETE /resource/{id}/` → `204`; `404` absent; `409` if referenced records prevent deletion. Return a consistent validation/error JSON body for non-204 errors.
- IDs are server-generated for auto-increment tables. `donor_id` and `hospital_id` are primary keys without AUTO_INCREMENT in the supplied DDL; the API must require these IDs on create unless the actual database configuration supplies them by another mechanism. Do not assume generated IDs for these two tables.
- Dates use `YYYY-MM-DD`; time uses `HH:MM[:SS]`; decimals are JSON numbers. Never return secrets or password hashes.

## Authentication

| Method and URL | Purpose / tables | Body and response | Status / access |
|---|---|---|---|
| `POST /api/v1/auth/login/` | Authenticate; account store is **not represented** in supplied schema | Required `{ "email": "staff@example.org", "password": "…" }`; response `{ "token": "…", "user": {"name":"…","email":"…","role":"…"} }` | `200`, `400`, `401`, `429`; public, rate-limited |
| `POST /api/v1/auth/register/` | Register; account store not in schema | Required `{ "name":"…", "email":"…", "password":"…" }`; same safe session response | `201`, `400`, `409`, `429`; public only if self-registration is intended, otherwise admin-only |
| `POST /api/v1/auth/logout/` | Revoke current session/token | No body; `{ "detail":"Logged out." }` optional | `200` or `204`, `401`; authenticated |
| `POST /api/v1/auth/refresh/` | Refresh access token | Required refresh credential per chosen scheme; response `{ "token":"…" }` | `200`, `400`, `401`; authenticated/refresh credential |
| `GET /api/v1/auth/me/` | Current safe profile | No body; `{ "name":"…", "email":"…", "role":"…" }` | `200`, `401`; authenticated |

## Domain resources

Every resource below supports `GET list`, `GET {id}`, `POST`, `PUT {id}`, `PATCH {id}`, and `DELETE {id}` at the stated collection/detail paths. Standard request/response fields are the table columns listed. Database-generated primary keys are returned on reads and omitted on create except donor/hospital as noted above. List query parameters are `page`, `page_size`, `ordering`, `search`, plus the resource-specific filters shown. Read access is authenticated except where explicitly public.

| Resource / URLs | Table, fields, constraints and filters | Access |
|---|---|---|
| `/donors/`, `/donors/{id}/` | `donor`: `donor_id`, `name`, `age`, `blood_group`, `phone`, `city`, `email`. Create requires `donor_id`, `name`, `blood_group`; age must be >=18 when supplied; phone/email unique; city defaults to `Unknown`. Filters: `blood_group`, `city`, `search`. | Staff/authorized donor desk; no public list |
| `/hospitals/`, `/hospitals/{id}/` | `hospital`: `hospital_id`, `Address`, `city`, `phone`, `register_number`, `contact_persson`. Create requires `hospital_id` per DDL; `phone` unique (CHAR(10)); remaining columns nullable. Filters: `city`, `search`. | Authenticated operations |
| `/recipients/`, `/recipients/{id}/` | `recipient`: `recipient_id`, `hospital_id`, `name`, `age`, `blood_group`, `phone`, `city`, `gender`. Create requires `recipient_id`, `name`, `blood_group`, `gender`; `hospital_id` nullable FK; age >=0; phone unique; city defaults `Unknown`. Filters: `hospital_id`, `blood_group`, `city`, `search`. | Authorized hospital staff; no public list |
| `/blood-banks/`, `/blood-banks/{id}/` | `blood_bank`: `bank_id`, `bank_name`, `address`, `city`, `state`, `phone`, `email`. Create requires `bank_name`; `bank_id` auto; email unique; other columns nullable. Filters: `city`, `state`, `search`. | Authenticated; safe center directory fields may be public |
| `/blood-stock/`, `/blood-stock/{id}/` | `blood_stock`: `stock_id`, `bank_id`, `blood_group`, `component_type`, `units_available`, `collection_date`, `expiry_date`. Create requires `blood_group`; `bank_id` nullable FK; auto `stock_id`; units default 0. Filters: `bank_id`, `blood_group`, `component_type`, `expiry_before`, `expiry_after`, `available_only`. Public list should be aggregated/redacted if required by product policy. | Staff; public availability read may expose only aggregate counts |
| `/donations/`, `/donations/{id}/` | `blood_donation`: `donation_id`, `donor_id`, `bank_id`, `donation_date`, `blood_group`, `quantity`, `hemoglobin_level`, `donation_status`. Create requires `donation_date`, `blood_group`, `hemoglobin_level`; donor/bank nullable FKs; quantity <350; `donation_status` is MySQL `SET('pending','done')`, not a normal enum. Filters: donor/bank/group/status/date range. | Authorized donor/lab staff |
| `/requests/`, `/requests/{id}/` | `blood_request`: `request_id`, `recipient_id`, `hospital_id`, `blood_group`, `request_date`, `priority`, `request_status`. Create requires `request_date`; schema enum choices for group, priority High/Low, status Pending/Done; both FK fields nullable. Filters: hospital/recipient/group/priority/status/date range. | Authorized staff; limited public create endpoint flow as product requires |
| `/transactions/`, `/transactions/{id}/` | `blood_transaction`: `transaction_id`, `request_id`, `stock_id`, `transaction_date`, `units_issued`, `transaction_type`, `status`. Create requires `transaction_date`, `units_issued`; request/stock nullable FKs; types Donation/Issue/Transfer/Return/Discard; status Pending/Completed. Filters: request, stock, type, status, date range. | Inventory/request roles; ledger deletion should generally be restricted |
| `/doctors/`, `/doctors/{id}/` | `doctor`: `doctor_id`, `doctor_name`, `specilization`, `hospital_id`, `phone`, `email`, `experience`, `licence_number`. Create requires doctor_name, specilization, phone, email, licence_number; `hospital_id` nullable; defaults general/0; phone exactly 10 chars; experience >=0; phone/email/licence unique. Filters: hospital, specilization, search. | Admin/authorized staff; restrict licence/contact fields |
| `/staff/`, `/staff/{id}/` | `staff`: `staff_id`, `staff_name`, `gender`, `phone`, `email`, `address`, `role`, `salary`. Create requires staff_name, gender, phone, email, address; defaults role helper/salary 15000; gender male/female/other; phone exactly 10 chars; salary >0; phone/email unique. Filters: role, gender, search. | Admin; salary restricted to authorized roles |
| `/blood-tests/`, `/blood-tests/{id}/` | `blood_test`: `test_id`, `donation_id`, `donor_id`, `blood_group`, `HIV_result`, `Hepatitis_result`, `malaria_result`, `test_date`. Create requires blood_group, all three result fields and test_date; donation/donor nullable FKs. Filters: donation, donor, blood_group, date range. | Strictly clinical/lab roles; highly sensitive health data |
| `/appointments/`, `/appointments/{id}/` | `appointment`: `appointment_id`, `donor_id`, `bank_id`, `appointment_date`, `appointment_time`, `purpose`, `appointment_status`, `remarks`. Create requires date/time/purpose/status; donor/bank nullable FKs; remarks nullable. Filters: donor, bank, status, date range. | Authorized staff; public booking may create only, without donor-list access |

For each table, successful `GET`/`POST`/`PUT`/`PATCH` responses return its representation with the exact schema field names. Relationship fields are integer FK IDs. A serializer may add documented read-only labels, but must not replace these IDs or leak related sensitive fields.

## Frontend-required and recommended custom operations

| Method and URL | Status | Purpose and body/response | Status / access |
|---|---|---|---|
| `GET /api/v1/public/availability/` | Proposed, supports landing | Aggregate units by blood group/component and optional center. Query: `blood_group`, `component_type`, `city`. Response `{ "results":[{"blood_group":"A+","component_type":"Whole Blood","units_available":42,"bank_count":2}] }`; must not expose donor/recipient identity. | `200`, `400`, `429`; public read |
| `POST /api/v1/public/appointments/` | Proposed public-safe facade for existing appointment create | Same appointment fields; server applies abuse protection and may require a contact/consent workflow. Returns safe created appointment summary, not donor data. | `201`, `400`, `429`; public throttled |
| `POST /api/v1/public/requests/` | Proposed public-safe facade for existing request create | `{recipient_id,hospital_id,blood_group,request_date,priority,request_status}`; server should set/validate initial status rather than trust arbitrary client state. Returns request ID/status. | `201`, `400`, `429`; public throttled or authenticated hospital role |
| `POST /api/v1/requests/{id}/fulfill/` | Recommended business operation; not currently called by UI | Atomically validate pending request, eligible stock, screening and quantity; create transaction, decrement stock and update request status together. Body `{ "stock_id": 1, "units_issued": 2 }`; response includes updated request and transaction. Prevent negative stock and duplicate fulfillment. | `200/201`, `400`, `403`, `404`, `409`; authorized inventory/request role |

Dashboard KPIs are currently derived from loaded collections, so a dashboard aggregate endpoint is **optional**. If data volume makes client aggregation impractical, add `GET /api/v1/reports/dashboard/` with documented date range and metrics, and keep values consistent with `blood_stock`, `blood_request`, `blood_donation`, `blood_test`, and `blood_transaction`.

## Relationship and procedure endpoints

FK filters in the resource lists provide relationship retrieval without duplicating nested routes. If explicit nested URLs are desired, use read-only routes such as `GET /api/v1/hospitals/{id}/recipients/`, `GET /api/v1/donors/{id}/donations/`, and `GET /api/v1/blood-banks/{id}/stock/`; these are optional aliases, not missing CRUD requirements.

The frontend config has four legacy procedure wrappers; definitions were not included in the supplied schema, so SQL behavior is unverified. Prefer these versioned read-only query equivalents if still needed:

| Existing unversioned wrapper | Proposed versioned query | Filter / caveat |
|---|---|---|
| `GET /procedures/donors-by-blood-group?blood_group=...` | `GET /api/v1/donors/?blood_group=...` | Current catalog note says the named procedure actually queries `blood_request`; verify SQL before treating as donor lookup. Do not expose donor PII publicly. |
| `GET /procedures/donations-by-donor/{donorId}` | `GET /api/v1/donations/?donor_id={id}` | Authenticated, donor privacy applies. |
| `GET /procedures/recipients-by-hospital/{hospitalId}` | `GET /api/v1/recipients/?hospital_id={id}` | Authenticated, recipient privacy applies. |
| `GET /procedures/available-stock-by-bank/{bankId}` | `GET /api/v1/blood-stock/?bank_id={id}&available_only=true` | Expose only the permitted availability data. |

