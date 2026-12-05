import { API_CONFIG } from './config';
import { INITIAL_DATABASE } from '../data/mockDatabase';

const STORAGE_DB_KEY = 'velora_mock_db_v1';
const STORAGE_MODE_KEY = 'velora_api_mode';
const STORAGE_URL_KEY = 'velora_api_base_url';

export function getUseMockApi() {
  const saved = localStorage.getItem(STORAGE_MODE_KEY);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  return API_CONFIG.defaultUseMock;
}

export function setUseMockApi(useMock) {
  localStorage.setItem(STORAGE_MODE_KEY, String(Boolean(useMock)));
}

export function getApiBaseUrl() {
  return localStorage.getItem(STORAGE_URL_KEY) || API_CONFIG.baseUrl;
}

export function setApiBaseUrl(url) {
  const trimmed = (url || '').trim().replace(/\/+$/, '');
  if (trimmed) {
    localStorage.setItem(STORAGE_URL_KEY, trimmed);
  } else {
    localStorage.removeItem(STORAGE_URL_KEY);
  }
}

export function loadMockDb() {
  try {
    const raw = localStorage.getItem(STORAGE_DB_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Fallback to initial seed
  }
  const cloned = structuredClone(INITIAL_DATABASE);
  localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(cloned));
  return cloned;
}

export function saveMockDb(db) {
  localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(db));
}

export function resetMockDb() {
  const cloned = structuredClone(INITIAL_DATABASE);
  saveMockDb(cloned);
  return cloned;
}

const ENTITY_META = {
  '/donors': { table: 'donor', pk: 'donor_id' },
  '/hospitals': { table: 'hospital', pk: 'hospital_id' },
  '/recipients': { table: 'recipient', pk: 'recipient_id' },
  '/blood-banks': { table: 'blood_bank', pk: 'bank_id' },
  '/blood-stock': { table: 'blood_stock', pk: 'stock_id' },
  '/donations': { table: 'blood_donation', pk: 'donation_id' },
  '/requests': { table: 'blood_request', pk: 'request_id' },
  '/transactions': { table: 'blood_transaction', pk: 'transaction_id' },
  '/doctors': { table: 'doctor', pk: 'doctor_id' },
  '/staff': { table: 'staff', pk: 'staff_id' },
  '/blood-tests': { table: 'blood_test', pk: 'test_id' },
  '/appointments': { table: 'appointment', pk: 'appointment_id' },
};

function validatePayload(table, payload, existingRows, editingId = null) {
  const others = existingRows.filter((row) => {
    const pkKey = Object.values(ENTITY_META).find((m) => m.table === table)?.pk;
    return editingId == null || Number(row[pkKey]) !== Number(editingId);
  });

  if (table === 'donor') {
    if (!payload.name?.trim()) throw new Error('Donor name is required.');
    if (Number(payload.age) < 18) throw new Error('SQL CHECK constraint: Donor age must be >= 18.');
    if (payload.phone && others.some((r) => r.phone === payload.phone)) {
      throw new Error('UNIQUE constraint: Phone number already exists in donor.');
    }
    if (payload.email && others.some((r) => r.email?.toLowerCase() === payload.email.toLowerCase())) {
      throw new Error('UNIQUE constraint: Email already exists in donor.');
    }
  }

  if (table === 'hospital') {
    if (payload.phone && others.some((r) => r.phone === payload.phone)) {
      throw new Error('UNIQUE constraint: Hospital phone already exists.');
    }
  }

  if (table === 'recipient') {
    if (!payload.name?.trim()) throw new Error('Recipient name is required.');
    if (Number(payload.age) < 0) throw new Error('SQL CHECK constraint: Recipient age must be >= 0.');
    if (payload.phone && others.some((r) => r.phone === payload.phone)) {
      throw new Error('UNIQUE constraint: Recipient phone already exists.');
    }
  }

  if (table === 'blood_bank') {
    if (!payload.bank_name?.trim()) throw new Error('Blood bank name is required.');
    if (payload.email && others.some((r) => r.email?.toLowerCase() === payload.email.toLowerCase())) {
      throw new Error('UNIQUE constraint: Blood bank email already exists.');
    }
  }

  if (table === 'blood_donation') {
    if (Number(payload.quantity) >= 350 || Number(payload.quantity) <= 0) {
      throw new Error('SQL CHECK constraint: Donation quantity must be > 0 and < 350 ml.');
    }
  }

  if (table === 'doctor') {
    if (!payload.doctor_name?.trim()) throw new Error('Doctor name is required.');
    if (!/^\d{10}$/.test(String(payload.phone || ''))) {
      throw new Error('SQL CHECK constraint: Doctor phone must be exactly 10 digits.');
    }
    if (Number(payload.experience) < 0) {
      throw new Error('SQL CHECK constraint: Experience must be >= 0.');
    }
    if (others.some((r) => r.phone === payload.phone)) {
      throw new Error('UNIQUE constraint: Doctor phone already exists.');
    }
    if (others.some((r) => r.email?.toLowerCase() === payload.email?.toLowerCase())) {
      throw new Error('UNIQUE constraint: Doctor email already exists.');
    }
    if (others.some((r) => r.licence_number === payload.licence_number)) {
      throw new Error('UNIQUE constraint: Licence number already exists.');
    }
  }

  if (table === 'staff') {
    if (!payload.staff_name?.trim()) throw new Error('Staff name is required.');
    if (!/^\d{10}$/.test(String(payload.phone || ''))) {
      throw new Error('SQL CHECK constraint: Staff phone must be exactly 10 digits.');
    }
    if (Number(payload.salary) <= 0) {
      throw new Error('SQL CHECK constraint: Salary must be > 0.');
    }
    if (others.some((r) => r.phone === payload.phone)) {
      throw new Error('UNIQUE constraint: Staff phone already exists.');
    }
    if (others.some((r) => r.email?.toLowerCase() === payload.email?.toLowerCase())) {
      throw new Error('UNIQUE constraint: Staff email already exists.');
    }
  }
}

function handleMockRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const db = loadMockDb();
  const [cleanPath, queryString] = path.split('?');
  const params = new URLSearchParams(queryString || '');

  // Stored Procedure Routes
  if (cleanPath === '/procedures/donors-by-blood-group' && method === 'GET') {
    const bg = params.get('blood_group');
    return {
      procedure: 'GetDonorsByBloodGroup',
      blood_group: bg,
      // Both matching donors and blood_requests are included so UI shows complete context
      donors: db.donor.filter((d) => d.blood_group === bg),
      blood_requests: db.blood_request.filter((r) => r.blood_group === bg),
    };
  }

  if (cleanPath.startsWith('/procedures/donations-by-donor/') && method === 'GET') {
    const donorId = Number(cleanPath.split('/').pop());
    return db.blood_donation.filter((d) => Number(d.donor_id) === donorId);
  }

  if (cleanPath.startsWith('/procedures/recipients-by-hospital/') && method === 'GET') {
    const hospitalId = Number(cleanPath.split('/').pop());
    return db.recipient.filter((r) => Number(r.hospital_id) === hospitalId);
  }

  if (cleanPath.startsWith('/procedures/available-stock-by-bank/') && method === 'GET') {
    const bankId = Number(cleanPath.split('/').pop());
    return db.blood_stock
      .filter((s) => Number(s.bank_id) === bankId)
      .map(({ bank_id, blood_group, units_available, component_type, stock_id }) => ({
        stock_id,
        bank_id,
        blood_group,
        component_type,
        units_available,
      }));
  }

  // Entity CRUD Routes
  const matchedPrefix = Object.keys(ENTITY_META).find(
    (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)
  );

  if (!matchedPrefix) {
    throw new Error(`Unknown mock API route: ${method} ${path}`);
  }

  const { table, pk } = ENTITY_META[matchedPrefix];
  const rows = db[table] || [];
  const idPart = cleanPath === matchedPrefix ? null : cleanPath.slice(matchedPrefix.length + 1);

  if (method === 'GET') {
    if (idPart) {
      const found = rows.find((r) => String(r[pk]) === String(idPart));
      if (!found) throw new Error(`${table} record #${idPart} not found.`);
      return found;
    }
    let filtered = [...rows];
    for (const [k, v] of params.entries()) {
      if (v) {
        filtered = filtered.filter((r) => String(r[k]) === String(v));
      }
    }
    return filtered;
  }

  if (method === 'POST') {
    const body = options.body ? JSON.parse(options.body) : {};
    validatePayload(table, body, rows, null);
    const maxId = rows.reduce((max, r) => Math.max(max, Number(r[pk]) || 0), 0);
    const nextId = body[pk] ? Number(body[pk]) : maxId + 1;
    if (rows.some((r) => Number(r[pk]) === nextId)) {
      throw new Error(`PRIMARY KEY constraint: ${pk} #${nextId} already exists.`);
    }
    const created = { ...body, [pk]: nextId };
    db[table] = [...rows, created];
    saveMockDb(db);
    return created;
  }

  if (method === 'PUT') {
    const body = options.body ? JSON.parse(options.body) : {};
    const idx = rows.findIndex((r) => String(r[pk]) === String(idPart));
    if (idx === -1) throw new Error(`${table} record #${idPart} not found.`);
    validatePayload(table, body, rows, idPart);
    const updated = { ...rows[idx], ...body, [pk]: rows[idx][pk] };
    db[table] = rows.map((r, i) => (i === idx ? updated : r));
    saveMockDb(db);
    return updated;
  }

  if (method === 'DELETE') {
    const idx = rows.findIndex((r) => String(r[pk]) === String(idPart));
    if (idx === -1) throw new Error(`${table} record #${idPart} not found.`);
    db[table] = rows.filter((_, i) => i !== idx);
    saveMockDb(db);
    return { deleted: true, [pk]: Number(idPart) };
  }

  throw new Error(`Unsupported HTTP method: ${method}`);
}

export async function apiRequest(path, options = {}) {
  const forceLive = options.forceLive === true;
  if (!forceLive && getUseMockApi()) {
    // Simulate realistic lightweight async response
    await new Promise((resolve) => setTimeout(resolve, 60));
    return handleMockRequest(path, options);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_CONFIG.timeoutMs);

  try {
    const url = `${getApiBaseUrl()}${path}`;
    const response = await fetch(url, {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      body: options.body,
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      const msg =
        (typeof data === 'object' && (data.error || data.message)) ||
        `HTTP ${response.status} ${response.statusText}`;
      throw new Error(msg);
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(`Request timed out after ${API_CONFIG.timeoutMs / 1000}s`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
