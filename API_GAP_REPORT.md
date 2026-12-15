# Velora API Gap Report

Audit basis: current React/Vite frontend source and the supplied MySQL DDL. No backend was inspected or changed. **Existing** below means frontend configuration/call sites only; it does not claim a server endpoint is deployed or working. Proposed DRF contract is in `API_ENDPOINTS.md`.

## Summary counts

- Product pages analyzed: **11**, plus the wildcard not-found route.
- SQL tables analyzed: **12**.
- SQL FK constraints: **13** (many-to-one / reverse one-to-many; no one-to-one or many-to-many).
- API-connected page-level feature groups: **10** (`/`, `/login`, `/dashboard`, `/donors`, `/inventory`, `/donations`, `/hospitals`, `/requests`, `/team`, `/api-config`); `/learn-more` is static.
- Frontend domain resources configured: **12/12 tables**.
- Existing configured path templates: **33** = 24 collection/detail CRUD paths + 5 auth paths + 4 procedure paths. This is frontend configuration, not verified deployed API.
- Existing resource method/path combinations in generic CRUD helper: **72** = 12 resources × (`GET list`, `POST`, `GET detail`, `PUT`, `PATCH`, `DELETE`). The visible catalog advertises only 48 combinations (omits detail GET and PATCH).
- Existing auth paths: **5**; login/register/logout are called, profile has an unused method, refresh is only a constant.
- Existing procedure wrappers: **4**, all unused by page code found in this audit; attached schema contains no procedure definitions.
- Required core CRUD coverage: **48/48 (100%)** if CRUD means list GET, create POST, replace PUT, delete DELETE for each of the 12 tables. All 12 have service methods and management-page create/edit/delete call sites. Detail GET and PATCH are supported by helper but not used by UI, so strict six-operation UI usage is **48/72 (66.7%)**; helper capability coverage is **72/72 (100%)**. These separate ratios avoid presenting helper methods as user-facing features.
- Existing API service route naming is not DRF-standard versioned naming: unversioned paths, no trailing slash, and current default is not the requested `/api/v1/` prefix.

## Identified existing paths

### Domain

For each listed base path the code configures `GET`/`POST` on the collection and `GET`/`PUT`/`PATCH`/`DELETE` on `/{id}`:

`/donors`, `/hospitals`, `/recipients`, `/blood-banks`, `/blood-stock`, `/donations`, `/requests`, `/transactions`, `/doctors`, `/staff`, `/blood-tests`, `/appointments`.

### Authentication

`POST /auth/login`, `POST /auth/register`, `POST /auth/logout`, `POST /auth/refresh` (constant, no implementation/call found), `GET /auth/me` (constant and service method; no page call found). Live login/register/logout are called by the app. The frontend sends login `{email,password}` and register `{name,email,password}`; it accepts an optional `{token,user}` response and falls back to a local display profile if fields are absent.

### Stored procedure wrappers

`GET /procedures/donors-by-blood-group?blood_group=...`, `GET /procedures/donations-by-donor/{donorId}`, `GET /procedures/recipients-by-hospital/{hospitalId}`, `GET /procedures/available-stock-by-bank/{bankId}`. The endpoint catalog says a procedure named donors-by-blood-group queries `blood_request`; this conflicts with its name. The actual SQL procedure definitions were not supplied, so procedure purpose/result fields cannot be verified.

## Gaps and mismatches to resolve before backend implementation

| Severity | Gap | Evidence / effect | Recommended resolution |
|---|---|---|---|
| High | Unversioned URLs and absent trailing slashes | Frontend paths are `/donors`; DRF example contract is `/api/v1/donors/`. DRF redirects may complicate JSON writes and CORS. | Agree on `/api/v1/` and trailing slash policy; configure one base URL or a documented adapter. |
| High | Pagination shape mismatch | Overview stores only `Array.isArray(result) ? result : []`; a normal DRF page object would become an empty list. | Normalize `results` in `getAll` or explicitly retain array responses. Add page controls before turning on pagination for large data sets. |
| High | Donor/hospital creates omit required primary keys | SQL declares `donor_id` and `hospital_id` PK without AUTO_INCREMENT; forms do not send these fields. | Decide and document ID allocation (prefer database-generated IDs via schema change only after owner approval, or collect IDs); otherwise create requests fail. |
| High | Blood issue is ordinary CRUD with no atomic business operation | Transaction form writes a ledger row; schema/UI do not specify an atomic stock decrement + request status update. | Backend should enforce issuance in a DB transaction and prevent oversell; recommended `POST /requests/{id}/fulfill/` contract is documented. |
| High | Auth accounts/roles absent from schema | UI calls auth paths, but no users/roles table is in 12-table DDL. | Select external identity provider or separately approve a user/role schema; specify password policy, token format, expiry/revocation and role matrix. |
| High | Health and personnel data authorization not documented in client contract | `blood_test` includes HIV/hepatitis/malaria outcomes; staff includes salary; donor/recipient have contact details. | Enforce least-privilege permissions on backend and field-level serializers; public endpoints must not return personal or screening data. |
| Medium | Procedure operations are stale/unverified | Four wrappers are configured but not called; supplied DDL has no `CREATE PROCEDURE` definitions; first procedure description disagrees with its name. | Verify original procedure SQL or replace with standard resource filters. Do not mark procedures as required until confirmed. |
| Medium | Catalog understates actual CRUD helper | `API_ENDPOINT_CATALOG` lists GET/POST/PUT/DELETE, while service supports detail GET and PATCH. | Update documentation/catalog when backend contract is approved; this audit intentionally leaves source untouched. |
| Medium | Filters/search are mostly client-side | `getAll` accepts query parameters, but pages load complete lists and filter locally. This increases payload and leaks full records to clients who may need only a filtered result. | Add documented server filters and pagination; avoid PII-wide endpoints and scope permissions. Frontend changes are separate. |
| Medium | Public overview reads full requests | Context loads `blood_request` publicly alongside stock and banks; public landing only needs pending count/summary, not recipient/hospital identity. | Replace public request list with aggregate count or permission-filtered summary; keep sensitive details authenticated. |
| Medium | Frontend payload/schema mismatches | Doctor/staff forms emit `gender: "Male"` while DDL staff CHECK only accepts lowercase `male/female/other`; doctor form may also use case variants. `donation_status` is MySQL SET but UI treats as scalar. | Normalize choice casing at serializer boundary and make SET serialization explicitly scalar or array; reject invalid choice values. |
| Medium | Client validates some constraints more strictly/differently than SQL | Donor form requires age although SQL allows NULL; stock form may require bank although FK is nullable; SQL lacks nonnegative stock CHECK; donation quantity only has `<350`, no minimum. | Decide API business rules separately from database constraints and document which are stronger; validate critical inventory invariants server-side. |
| Low | No dedicated dashboard/report endpoint | KPIs and charts aggregate fetched records in browser. Functional with seed-size data but costly at scale. | Optional `GET /reports/dashboard/` after metric definitions and expected data volume are established. |
| Low | Existing forms depend on lookup list endpoints but no relationship endpoints exist | Forms fetch hospitals, banks, donors, recipients, stock separately. | This is covered by resource list plus FK filters; nested routes are optional aliases, not a blocking gap. |

## Frontend coverage and CRUD review

| Table | UI module | List/read | Create | Update | Delete | API service |
|---|---|---:|---:|---:|---:|---:|
| donor | Donors & Appointments | Yes | Yes | Yes | Yes | Yes |
| hospital | Hospitals & Recipients | Yes | Yes | Yes | Yes | Yes |
| recipient | Hospitals & Recipients | Yes | Yes | Yes | Yes | Yes |
| blood_bank | Inventory / lookups | Yes | Yes | Yes | Yes | Yes |
| blood_stock | Inventory | Yes | Yes | Yes | Yes | Yes |
| blood_donation | Donations & Tests | Yes | Yes | Yes | Yes | Yes |
| blood_request | Requests & Ledger | Yes | Yes | Yes | Yes | Yes |
| blood_transaction | Requests & Ledger | Yes | Yes | Yes | Yes | Yes |
| doctor | Doctors & Staff | Yes | Yes | Yes | Yes | Yes |
| staff | Doctors & Staff | Yes | Yes | Yes | Yes | Yes |
| blood_test | Donations & Tests | Yes | Yes | Yes | Yes | Yes |
| appointment | Donors & Appointments | Yes | Yes | Yes | Yes | Yes |

“Read” in this table means collection reads used by pages; detail GET is present only as a helper. PATCH is also helper-only; current edit forms call PUT. The UI requests deletes for each entity, but backend FK policies must define whether referenced rows are protected, restricted, or safely archived. The supplied DDL does not specify `ON DELETE` actions.

## Custom endpoints and relationships

- Missing custom endpoint required by current visible page behavior: **none conclusively**; dashboard statistics and filters are computed client-side and procedures are not called.
- Recommended business endpoint: atomic request fulfillment/inventory issue to prevent stock and ledger divergence.
- Recommended public-safe operations: aggregate availability plus throttled appointment/request submission; current frontend instead uses general stock/bank/request resources and general create endpoints.
- Missing relationship endpoints: **none blocking**. FK filters on list endpoints can serve current forms/pages. There are 13 FK constraints and no declared one-to-one/many-to-many relations.
- Dashboard/reporting: no dedicated endpoint; current behavior is client aggregation. Optional if data scale requires it.

## DRF compatibility and remaining work

The proposed contract in `API_ENDPOINTS.md` uses DRF-compatible versioned resource paths, standard verbs, JSON, field validation, pagination conventions, status codes and permission requirements. It is documentation only. Before integrating a real backend, decide pagination adaptation, auth identity provider/roles, non-auto PK allocation, casing/SET conversion, public privacy boundaries, and transactional fulfillment semantics. No application or database behavior was changed by this API audit.

