# Velora Database Schema to API Mapping

Source: user-supplied MySQL DDL attachment. Field names and constraints below reflect that DDL, not inferred Django model choices. All 12 entities have configured frontend CRUD service groups. Proposed API paths are versioned under `/api/v1/`; see `API_ENDPOINTS.md` for operation semantics, payloads, statuses and permissions.

## Table mapping

| SQL table / PK | Columns and schema constraints | Foreign-key relationships | Frontend module and API resource |
|---|---|---|---|
| `donor` / `donor_id` | `name` NOT NULL; `age` CHECK >=18 but nullable; `blood_group` NOT NULL; `phone` UNIQUE, nullable; `city` DEFAULT `Unknown`; `email` UNIQUE, nullable | Parent of donations, tests, appointments. All nullable FK references from child tables. | Donors & Appointments; `/donors/` |
| `hospital` / `hospital_id` | `Address`, `city`, `phone CHAR(10) UNIQUE`, `register_number`, `contact_persson`; all nullable. Exact mixed-case/typo names are schema identifiers. | Parent of recipients and doctors. | Hospitals & Recipients; Doctors & Staff; `/hospitals/` |
| `recipient` / `recipient_id` | `hospital_id` nullable; `name` NOT NULL; `age` CHECK >=0 but nullable; `blood_group` NOT NULL; `phone` UNIQUE nullable; `city` DEFAULT `Unknown`; `gender` NOT NULL | FK `hospital_id` → `hospital.hospital_id` | Hospitals & Recipients; request form; `/recipients/` |
| `blood_bank` / `bank_id` AUTO_INCREMENT | `bank_name` NOT NULL; `address`, `city`, `state`, `phone` nullable; `email` UNIQUE nullable | Parent of stock, donations, appointments. | Inventory, Donors & Appointments, Donations & Tests; `/blood-banks/` |
| `blood_stock` / `stock_id` AUTO_INCREMENT | `bank_id` nullable; `blood_group` NOT NULL; `component_type` nullable; `units_available` DEFAULT 0 (no non-negative CHECK in supplied DDL); collection/expiry dates nullable | FK `bank_id` → `blood_bank.bank_id`; referenced by transactions | Inventory, dashboard, landing availability; `/blood-stock/` |
| `blood_donation` / `donation_id` AUTO_INCREMENT | donor/bank nullable; `donation_date` NOT NULL; `blood_group` VARCHAR(3) NOT NULL; quantity nullable CHECK <350 (no lower bound in DDL); `hemoglobin_level` NOT NULL; `donation_status` MySQL SET('pending','done') nullable | `donor_id` → donor; `bank_id` → blood_bank; parent of blood tests | Donations & Tests, dashboard; `/donations/` |
| `blood_request` / `request_id` AUTO_INCREMENT | recipient/hospital nullable; `blood_group` ENUM eight groups but nullable; `request_date` NOT NULL; priority ENUM High/Low nullable; request_status ENUM Pending/Done nullable | `recipient_id` → recipient; `hospital_id` → hospital; parent of transactions | Requests & Ledger, dashboard, landing; `/requests/` |
| `blood_transaction` / `transaction_id` AUTO_INCREMENT | request/stock nullable; `transaction_date` and `units_issued` NOT NULL; type ENUM Donation/Issue/Transfer/Return/Discard nullable; status ENUM Pending/Completed nullable | `request_id` → blood_request; `stock_id` → blood_stock | Requests & Ledger, dashboard; `/transactions/` |
| `doctor` / `doctor_id` AUTO_INCREMENT | doctor_name NOT NULL; `specilization` NOT NULL DEFAULT `general`; hospital nullable; phone VARCHAR(10) NOT NULL UNIQUE + length=10 CHECK; email NOT NULL UNIQUE; experience NOT NULL DEFAULT 0 + CHECK >=0; licence_number NOT NULL UNIQUE | FK hospital_id → hospital | Doctors & Staff; `/doctors/` |
| `staff` / `staff_id` AUTO_INCREMENT | staff_name, gender, phone, email, address NOT NULL; gender CHECK male/female/other; phone VARCHAR(10) UNIQUE + length=10 CHECK; email UNIQUE; role NOT NULL DEFAULT helper; salary DECIMAL(10,2) NOT NULL DEFAULT 15000 + CHECK >0 | No declared FK | Doctors & Staff; `/staff/` |
| `blood_test` / `test_id` AUTO_INCREMENT | donation_id/donor_id nullable; blood_group, HIV_result, Hepatitis_result, malaria_result, test_date NOT NULL | `donation_id` → blood_donation; `donor_id` → donor | Donations & Tests, dashboard alerts; `/blood-tests/` |
| `appointment` / `appointment_id` AUTO_INCREMENT | donor/bank nullable; appointment_date, appointment_time, purpose, appointment_status NOT NULL; remarks nullable | `donor_id` → donor; `bank_id` → blood_bank | Donors & Appointments and public landing booking; `/appointments/` |

## Relationship inventory

The schema contains **13 foreign-key constraints**. Each child-to-parent FK defines a many-to-one relationship; viewed parent-to-child, it is one-to-many. Since no FK column is declared `NOT NULL`, the FK can be nullable. The DDL declares no one-to-one or many-to-many relationships.

| Child FK | Parent key | Cardinality |
|---|---|---|
| `recipient.hospital_id` | `hospital.hospital_id` | Many recipients to zero/one hospital; hospital to many recipients |
| `blood_stock.bank_id` | `blood_bank.bank_id` | Many stock batches to zero/one bank; bank to many stock batches |
| `blood_donation.donor_id` | `donor.donor_id` | Many donations to zero/one donor; donor to many donations |
| `blood_donation.bank_id` | `blood_bank.bank_id` | Many donations to zero/one bank; bank to many donations |
| `blood_request.recipient_id` | `recipient.recipient_id` | Many requests to zero/one recipient; recipient to many requests |
| `blood_request.hospital_id` | `hospital.hospital_id` | Many requests to zero/one hospital; hospital to many requests |
| `blood_transaction.request_id` | `blood_request.request_id` | Many transactions to zero/one request; request to many transactions |
| `blood_transaction.stock_id` | `blood_stock.stock_id` | Many transactions to zero/one stock batch; stock batch to many transactions |
| `doctor.hospital_id` | `hospital.hospital_id` | Many doctors to zero/one hospital; hospital to many doctors |
| `blood_test.donation_id` | `blood_donation.donation_id` | Many test rows to zero/one donation; donation to many tests |
| `blood_test.donor_id` | `donor.donor_id` | Many test rows to zero/one donor; donor to many tests |
| `appointment.donor_id` | `donor.donor_id` | Many appointments to zero/one donor; donor to many appointments |
| `appointment.bank_id` | `blood_bank.bank_id` | Many appointments to zero/one bank; bank to many appointments |

Each listed constraint represents the cardinalities described; a child table has two independent FK relationships in several cases. No join table or explicit one-to-one constraint exists.

## Mapping rules and caveats

- Primary keys are returned as identifiers. `donor_id` and `hospital_id` are declared PKs without `AUTO_INCREMENT`; create forms currently omit those IDs, which conflicts with the DDL and needs a backend/database decision. The other 10 PKs are AUTO_INCREMENT.
- Nullable database fields may still be required by the current frontend form. API validation should distinguish frontend requirements from SQL `NOT NULL` constraints; the API must not falsely document them as database constraints.
- Preserve exact schema spellings/case on the wire until a separately approved compatibility mapping exists: `Address`, `contact_persson`, `specilization`, `HIV_result`, `Hepatitis_result`.
- A MySQL `SET` column (`blood_donation.donation_status`) can represent multiple values, unlike an ENUM or a normal single string. Frontend examples use one value (`pending` or `done`). The backend contract should explicitly restrict to one value or serialize as a list; do not assume equivalence without a decision.
- The SQL imposes no unique constraint on `register_number`; current UI lookup labels that look like generated IDs are presentation values, not proof of a database key.
- Authentication users/roles are not represented by any supplied table. Auth endpoints therefore rely on an external identity store/token provider and are not schema-backed.
- HIV/hepatitis/malaria results are sensitive health information. Protect `blood_test` reads/writes with clinical permissions and never include them in public, general dashboard, or stock responses.

