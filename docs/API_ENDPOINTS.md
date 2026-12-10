# Velora — Backend API Endpoint Contract

Base URL (configured via `VITE_API_BASE_URL`): `http://localhost:5000/api`

All JSON field names match the `Blood_Bank_Management_System` MySQL schema columns directly so the frontend integrates cleanly with Express/Node, Spring Boot, or FastAPI backends.

---

## 1. Entity REST Endpoints (12 Tables)

### Donors (`donor`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/donors` | List all donors (optional `?blood_group=B+&city=Mumbai`) |
| `GET` | `/api/donors/:donor_id` | Get donor by ID |
| `POST` | `/api/donors` | Register donor (`age >= 18`, unique `phone` & `email`) |
| `PUT` | `/api/donors/:donor_id` | Update donor details |
| `DELETE` | `/api/donors/:donor_id` | Remove donor |

### Hospitals (`hospital`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/hospitals` | List all hospitals |
| `GET` | `/api/hospitals/:hospital_id` | Get hospital by ID |
| `POST` | `/api/hospitals` | Create hospital (`hospital_id`, `Address`, `city`, `phone` (unique), `register_number`, `contact_persson`) |
| `PUT` | `/api/hospitals/:hospital_id` | Update hospital |
| `DELETE` | `/api/hospitals/:hospital_id` | Delete hospital |

### Recipients (`recipient`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/recipients` | List all recipients (optional `?hospital_id=1`) |
| `GET` | `/api/recipients/:recipient_id` | Get recipient by ID |
| `POST` | `/api/recipients` | Create recipient (`age >= 0`, FK `hospital_id`) |
| `PUT` | `/api/recipients/:recipient_id` | Update recipient |
| `DELETE` | `/api/recipients/:recipient_id` | Delete recipient |

### Blood Banks (`blood_bank`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/blood-banks` | List all blood banks |
| `GET` | `/api/blood-banks/:bank_id` | Get blood bank by ID |
| `POST` | `/api/blood-banks` | Register blood bank (unique `email`) |
| `PUT` | `/api/blood-banks/:bank_id` | Update blood bank |
| `DELETE` | `/api/blood-banks/:bank_id` | Delete blood bank |

### Blood Stock (`blood_stock`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/blood-stock` | List all stock batches (optional `?bank_id=1&blood_group=A+`) |
| `GET` | `/api/blood-stock/:stock_id` | Get stock batch by ID |
| `POST` | `/api/blood-stock` | Add stock batch (`Whole Blood` / `Plasma` / `Platelets`) |
| `PUT` | `/api/blood-stock/:stock_id` | Update stock units / expiry |
| `DELETE` | `/api/blood-stock/:stock_id` | Delete stock batch |

### Blood Donations (`blood_donation`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/donations` | List all donations |
| `GET` | `/api/donations/:donation_id` | Get donation by ID |
| `POST` | `/api/donations` | Record donation (`quantity < 350`, `donation_status`: `'pending'` \| `'done'`) |
| `PUT` | `/api/donations/:donation_id` | Update donation status/metrics |
| `DELETE` | `/api/donations/:donation_id` | Delete donation |

### Blood Requests (`blood_request`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/requests` | List all blood requests |
| `GET` | `/api/requests/:request_id` | Get request by ID |
| `POST` | `/api/requests` | Create blood request (`priority`: `'High'` \| `'Low'`, `request_status`: `'Pending'` \| `'Done'`) |
| `PUT` | `/api/requests/:request_id` | Update request status/priority |
| `DELETE` | `/api/requests/:request_id` | Delete request |

### Blood Transactions (`blood_transaction`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/transactions` | List all transactions |
| `GET` | `/api/transactions/:transaction_id` | Get transaction by ID |
| `POST` | `/api/transactions` | Record transaction (`transaction_type`: `'Donation'|'Issue'|'Transfer'|'Return'|'Discard'`, `status`: `'Pending'|'Completed'`) |
| `PUT` | `/api/transactions/:transaction_id` | Update transaction |
| `DELETE` | `/api/transactions/:transaction_id` | Delete transaction |

### Doctors (`doctor`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/doctors` | List all doctors |
| `GET` | `/api/doctors/:doctor_id` | Get doctor by ID |
| `POST` | `/api/doctors` | Add doctor (`specilization`, 10-digit `phone`, `experience >= 0`, unique `licence_number`) |
| `PUT` | `/api/doctors/:doctor_id` | Update doctor |
| `DELETE` | `/api/doctors/:doctor_id` | Delete doctor |

### Staff (`staff`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/staff` | List all staff |
| `GET` | `/api/staff/:staff_id` | Get staff member by ID |
| `POST` | `/api/staff` | Add staff (`gender`: `'male'|'female'|'other'`, 10-digit `phone`, `salary > 0`) |
| `PUT` | `/api/staff/:staff_id` | Update staff |
| `DELETE` | `/api/staff/:staff_id` | Delete staff |

### Blood Tests (`blood_test`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/blood-tests` | List all screening tests |
| `GET` | `/api/blood-tests/:test_id` | Get screening test by ID |
| `POST` | `/api/blood-tests` | Record test (`HIV_result`, `Hepatitis_result`, `malaria_result`) |
| `PUT` | `/api/blood-tests/:test_id` | Update test result |
| `DELETE` | `/api/blood-tests/:test_id` | Delete test |

### Appointments (`appointment`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/appointments` | List all donor appointments |
| `GET` | `/api/appointments/:appointment_id` | Get appointment by ID |
| `POST` | `/api/appointments` | Book appointment (`donor_id`, `bank_id`, `appointment_date`, `appointment_time`, `purpose`, `appointment_status`) |
| `PUT` | `/api/appointments/:appointment_id` | Update appointment status/remarks |
| `DELETE` | `/api/appointments/:appointment_id` | Cancel/delete appointment |

---

## 2. Stored Procedure Endpoints

| Method | Endpoint | SQL Procedure | Notes |
|--------|----------|---------------|-------|
| `GET` | `/api/procedures/donors-by-blood-group?blood_group=B%2B` | `CALL GetDonorsByBloodGroup(?)` | Note: Current SQL procedure queries `blood_request`; frontend also supports filtering `donor` table directly via `/api/donors?blood_group=...`. |
| `GET` | `/api/procedures/donations-by-donor/:donor_id` | `CALL GetDonationsByDonor(?)` | Returns `blood_donation` rows for `donor_id`. |
| `GET` | `/api/procedures/recipients-by-hospital/:hospital_id` | `CALL GetRecipientsByHospital(?)` | Returns `recipient` rows for `hospital_id`. |
| `GET` | `/api/procedures/available-stock-by-bank/:bank_id` | `CALL GetAvailableStockByBank(?)` | Returns `bank_id`, `blood_group`, `units_available` from `blood_stock`. |
