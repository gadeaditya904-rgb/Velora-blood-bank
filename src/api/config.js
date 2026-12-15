const seedEnvRaw =
  import.meta.env.VITE_ENABLE_SEED_DATA ?? import.meta.env.VITE_USE_MOCK_API;

const parsedTimeout = Number(import.meta.env.VITE_API_TIMEOUT_MS);

export const API_CONFIG = {
  baseUrl: (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api')
    .trim()
    .replace(/\/+$/, ''),
  seedDataEnabled: seedEnvRaw !== 'false',
  // Backward-compatible alias
  defaultUseMock: seedEnvRaw !== 'false',
  timeoutMs: Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : 10000,
};

// A Google web client ID is public and may be embedded in the frontend bundle.
// Never place the corresponding client secret in a VITE_ variable.
export const GOOGLE_CLIENT_ID = String(import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

export const AUTH_ENDPOINTS = {
  login: '/auth/login',
  register: '/auth/register',
  google: '/auth/google/',
  logout: '/auth/logout',
  refresh: '/auth/refresh',
  profile: '/auth/me',
};

export const ENDPOINTS = {
  // Core Entity CRUD Endpoints mapped 1:1 to Blood_Bank_Management_System tables
  donors: {
    base: '/donors',
    byId: (id) => `/donors/${id}`,
  },
  hospitals: {
    base: '/hospitals',
    byId: (id) => `/hospitals/${id}`,
  },
  recipients: {
    base: '/recipients',
    byId: (id) => `/recipients/${id}`,
  },
  bloodBanks: {
    base: '/blood-banks',
    byId: (id) => `/blood-banks/${id}`,
  },
  bloodStock: {
    base: '/blood-stock',
    byId: (id) => `/blood-stock/${id}`,
  },
  donations: {
    base: '/donations',
    byId: (id) => `/donations/${id}`,
  },
  requests: {
    base: '/requests',
    byId: (id) => `/requests/${id}`,
  },
  transactions: {
    base: '/transactions',
    byId: (id) => `/transactions/${id}`,
  },
  doctors: {
    base: '/doctors',
    byId: (id) => `/doctors/${id}`,
  },
  staff: {
    base: '/staff',
    byId: (id) => `/staff/${id}`,
  },
  bloodTests: {
    base: '/blood-tests',
    byId: (id) => `/blood-tests/${id}`,
  },
  appointments: {
    base: '/appointments',
    byId: (id) => `/appointments/${id}`,
  },

  // Stored Procedure Endpoints mapped to MySQL Procedures
  procedures: {
    getDonorsByBloodGroup: (bloodGroup) =>
      `/procedures/donors-by-blood-group?blood_group=${encodeURIComponent(bloodGroup)}`,
    getDonationsByDonor: (donorId) =>
      `/procedures/donations-by-donor/${donorId}`,
    getRecipientsByHospital: (hospitalId) =>
      `/procedures/recipients-by-hospital/${hospitalId}`,
    getAvailableStockByBank: (bankId) =>
      `/procedures/available-stock-by-bank/${bankId}`,
  },
};

export const API_ENDPOINT_CATALOG = [
  {
    table: 'donor',
    resource: 'Donors',
    path: '/donors',
    pk: 'donor_id',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    constraints: 'age >= 18, phone UNIQUE, email UNIQUE, city DEFAULT "Unknown"',
    samplePayload: {
      donor_id: 11,
      name: 'Aarav Kulkarni',
      age: 24,
      blood_group: 'O+',
      phone: '9876543220',
      city: 'Mumbai',
      email: 'aarav@gmail.com',
    },
  },
  {
    table: 'hospital',
    resource: 'Hospitals',
    path: '/hospitals',
    pk: 'hospital_id',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    constraints: 'phone CHAR(10) UNIQUE, exact keys: Address, contact_persson',
    samplePayload: {
      hospital_id: 11,
      Address: 'Link Road, Malad',
      city: 'Mumbai',
      phone: '9820011223',
      register_number: 9,
      contact_persson: 'Dr. Verma',
    },
  },
  {
    table: 'recipient',
    resource: 'Recipients',
    path: '/recipients',
    pk: 'recipient_id',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    constraints: 'age >= 0, phone UNIQUE, FK hospital_id -> hospital(hospital_id)',
    samplePayload: {
      recipient_id: 11,
      hospital_id: 1,
      name: 'Siddharth Joshi',
      age: 34,
      blood_group: 'A+',
      phone: '9988776660',
      city: 'Mumbai',
      gender: 'Male',
    },
  },
  {
    table: 'blood_bank',
    resource: 'Blood Banks',
    path: '/blood-banks',
    pk: 'bank_id',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    constraints: 'AUTO_INCREMENT PK, email UNIQUE',
    samplePayload: {
      bank_name: 'Velora Central Bank',
      address: 'BKC Complex',
      city: 'Mumbai',
      state: 'Maharashtra',
      phone: '9876543299',
      email: 'central@velora.org',
    },
  },
  {
    table: 'blood_stock',
    resource: 'Blood Stock',
    path: '/blood-stock',
    pk: 'stock_id',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    constraints: 'AUTO_INCREMENT PK, FK bank_id -> blood_bank(bank_id), units_available DEFAULT 0',
    samplePayload: {
      bank_id: 1,
      blood_group: 'O+',
      component_type: 'Whole Blood',
      units_available: 18,
      collection_date: '2026-12-01',
      expiry_date: '2027-01-12',
    },
  },
  {
    table: 'blood_donation',
    resource: 'Blood Donations',
    path: '/donations',
    pk: 'donation_id',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    constraints: 'quantity < 350, donation_status IN ("pending","done"), FK donor_id, bank_id',
    samplePayload: {
      donor_id: 1,
      bank_id: 1,
      donation_date: '2026-12-05',
      blood_group: 'A+',
      quantity: 300,
      hemoglobin_level: 14,
      donation_status: 'done',
    },
  },
  {
    table: 'blood_request',
    resource: 'Blood Requests',
    path: '/requests',
    pk: 'request_id',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    constraints: 'priority ENUM("High","Low"), request_status ENUM("Pending","Done"), FK recipient_id, hospital_id',
    samplePayload: {
      recipient_id: 1,
      hospital_id: 1,
      blood_group: 'O+',
      request_date: '2026-12-05',
      priority: 'High',
      request_status: 'Pending',
    },
  },
  {
    table: 'blood_transaction',
    resource: 'Blood Transactions',
    path: '/transactions',
    pk: 'transaction_id',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    constraints: 'transaction_type ENUM("Donation","Issue","Transfer","Return","Discard"), status ENUM("Pending","Completed")',
    samplePayload: {
      request_id: 1,
      stock_id: 1,
      transaction_date: '2026-12-05',
      units_issued: 2,
      transaction_type: 'Issue',
      status: 'Completed',
    },
  },
  {
    table: 'doctor',
    resource: 'Doctors',
    path: '/doctors',
    pk: 'doctor_id',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    constraints: 'phone LENGTH=10 UNIQUE, experience >= 0, licence_number UNIQUE, exact key: specilization',
    samplePayload: {
      doctor_name: 'Dr. Neha Kulkarni',
      specilization: 'Hematology',
      hospital_id: 1,
      phone: '9876501099',
      email: 'neha.k@velora.org',
      experience: 11,
      licence_number: 'MH-LIC-1099',
    },
  },
  {
    table: 'staff',
    resource: 'Staff',
    path: '/staff',
    pk: 'staff_id',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    constraints: 'gender IN ("male","female","other"), phone LENGTH=10 UNIQUE, salary > 0',
    samplePayload: {
      staff_name: 'Kiran Mane',
      gender: 'Male',
      phone: '9123401099',
      email: 'kiran.m@velora.org',
      address: 'Dadar, Mumbai',
      role: 'Technician',
      salary: 26000.0,
    },
  },
  {
    table: 'blood_test',
    resource: 'Blood Tests',
    path: '/blood-tests',
    pk: 'test_id',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    constraints: 'FK donation_id -> blood_donation, donor_id -> donor',
    samplePayload: {
      donation_id: 1,
      donor_id: 1,
      blood_group: 'A+',
      HIV_result: 'Negative',
      Hepatitis_result: 'Negative',
      malaria_result: 'Negative',
      test_date: '2026-12-05',
    },
  },
  {
    table: 'appointment',
    resource: 'Appointments',
    path: '/appointments',
    pk: 'appointment_id',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    constraints: 'FK donor_id -> donor, bank_id -> blood_bank',
    samplePayload: {
      donor_id: 1,
      bank_id: 1,
      appointment_date: '2026-12-15',
      appointment_time: '10:30:00',
      purpose: 'Blood Donation',
      appointment_status: 'Scheduled',
      remarks: 'Morning slot',
    },
  },
];

export const PROCEDURE_CATALOG = [
  {
    name: 'GetDonorsByBloodGroup',
    method: 'GET',
    path: '/procedures/donors-by-blood-group?blood_group=B+',
    param: 'blood_group (ENUM: A+, A-, B+, B-, O+, O-, AB+, AB-)',
    sql: 'CALL GetDonorsByBloodGroup(?)',
    note: 'In schema.sql, this procedure queries blood_request; the UI can display both matching donors and matching blood requests.',
  },
  {
    name: 'GetDonationsByDonor',
    method: 'GET',
    path: '/procedures/donations-by-donor/:donor_id',
    param: 'donor_id (INT)',
    sql: 'CALL GetDonationsByDonor(?)',
    note: 'Returns all blood_donation records belonging to the specified donor_id.',
  },
  {
    name: 'GetRecipientsByHospital',
    method: 'GET',
    path: '/procedures/recipients-by-hospital/:hospital_id',
    param: 'hospital_id (INT)',
    sql: 'CALL GetRecipientsByHospital(?)',
    note: 'Returns all recipient records registered under the specified hospital_id.',
  },
  {
    name: 'GetAvailableStockByBank',
    method: 'GET',
    path: '/procedures/available-stock-by-bank/:bank_id',
    param: 'bank_id (INT)',
    sql: 'CALL GetAvailableStockByBank(?)',
    note: 'Returns bank_id, blood_group, and units_available from blood_stock for the specified bank_id.',
  },
];
