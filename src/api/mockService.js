import { INITIAL_DATABASE } from '../data/mockDatabase';

const STORAGE_DB_KEY = 'velora_mock_db_v1';
const CLEARED_STORAGE_DB_KEY = 'velora_mock_db_v2';

export const ENTITY_META = {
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

function createSeedError(message, status = 400) {
  const err = new Error(message);
  err.name = 'ApiError';
  err.status = status;
  err.code = status === 404 ? 'NOT_FOUND' : 'VALIDATION_ERROR';
  return err;
}

export function loadMockDb() {
  try {
    const raw = localStorage.getItem(STORAGE_DB_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
    const clearedRaw = localStorage.getItem(CLEARED_STORAGE_DB_KEY);
    if (clearedRaw) {
      const restored = structuredClone(INITIAL_DATABASE);
      const savedRows = JSON.parse(clearedRaw);
      for (const meta of Object.values(ENTITY_META)) {
        const existingRows = savedRows[meta.table];
        if (!Array.isArray(existingRows)) continue;
        const merged = new Map(restored[meta.table].map((row) => [Number(row[meta.pk]), row]));
        existingRows.forEach((row) => merged.set(Number(row[meta.pk]), row));
        restored[meta.table] = Array.from(merged.values());
      }
      saveMockDb(restored);
      localStorage.removeItem(CLEARED_STORAGE_DB_KEY);
      return restored;
    }
  } catch {
    // Fall back to initial records if storage is unavailable or corrupted.
  }
  const cloned = structuredClone(INITIAL_DATABASE);
  try {
    localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(cloned));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  return cloned;
}

export function saveMockDb(db) {
  try {
    localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function resetMockDb() {
  const cloned = structuredClone(INITIAL_DATABASE);
  saveMockDb(cloned);
  return cloned;
}

function validatePayload(table, payload, existingRows, editingId = null) {
  const pkKey = Object.values(ENTITY_META).find((m) => m.table === table)?.pk;
  const others = existingRows.filter(
    (row) => editingId == null || Number(row[pkKey]) !== Number(editingId)
  );

  if (table === 'donor') {
    if (!payload.name?.trim()) throw createSeedError('Donor name is required.');
    if (!Number.isFinite(Number(payload.age)) || Number(payload.age) < 18) {
      throw createSeedError('SQL CHECK constraint: Donor age must be >= 18.');
    }
    if (payload.phone && others.some((r) => r.phone === payload.phone)) {
      throw createSeedError('UNIQUE constraint: Phone number already exists in donor.');
    }
    if (
      payload.email &&
      others.some((r) => r.email?.toLowerCase() === payload.email.toLowerCase())
    ) {
      throw createSeedError('UNIQUE constraint: Email already exists in donor.');
    }
  }

  if (table === 'hospital') {
    if (!payload.Address?.trim()) throw createSeedError('Hospital address is required.');
    if (payload.phone && others.some((r) => r.phone === payload.phone)) {
      throw createSeedError('UNIQUE constraint: Hospital phone already exists.');
    }
  }

  if (table === 'recipient') {
    if (!payload.name?.trim()) throw createSeedError('Recipient name is required.');
    if (!Number.isFinite(Number(payload.age)) || Number(payload.age) < 0) {
      throw createSeedError('SQL CHECK constraint: Recipient age must be >= 0.');
    }
    if (payload.phone && others.some((r) => r.phone === payload.phone)) {
      throw createSeedError('UNIQUE constraint: Recipient phone already exists.');
    }
  }

  if (table === 'blood_bank') {
    if (!payload.bank_name?.trim()) throw createSeedError('Blood bank name is required.');
    if (
      payload.email &&
      others.some((r) => r.email?.toLowerCase() === payload.email.toLowerCase())
    ) {
      throw createSeedError('UNIQUE constraint: Blood bank email already exists.');
    }
  }

  if (table === 'blood_stock') {
    if (Number(payload.units_available) < 0 || !Number.isFinite(Number(payload.units_available))) {
      throw createSeedError('Units available must be >= 0.');
    }
    if (payload.collection_date && payload.expiry_date && payload.expiry_date < payload.collection_date) {
      throw createSeedError('Expiry date cannot be earlier than collection date.');
    }
  }

  if (table === 'blood_donation') {
    if (Number(payload.quantity) >= 350 || Number(payload.quantity) <= 0) {
      throw createSeedError('SQL CHECK constraint: Donation quantity must be > 0 and < 350 ml.');
    }
    if (Number(payload.hemoglobin_level) <= 0) {
      throw createSeedError('Hemoglobin level must be greater than 0.');
    }
  }

  if (table === 'blood_transaction') {
    if (Number(payload.units_issued) <= 0) {
      throw createSeedError('Units issued must be at least 1.');
    }
  }

  if (table === 'doctor') {
    if (!payload.doctor_name?.trim()) throw createSeedError('Doctor name is required.');
    if (!/^\d{10}$/.test(String(payload.phone || ''))) {
      throw createSeedError('SQL CHECK constraint: Doctor phone must be exactly 10 digits.');
    }
    if (Number(payload.experience) < 0) {
      throw createSeedError('SQL CHECK constraint: Experience must be >= 0.');
    }
    if (others.some((r) => r.phone === payload.phone)) {
      throw createSeedError('UNIQUE constraint: Doctor phone already exists.');
    }
    if (others.some((r) => r.email?.toLowerCase() === payload.email?.toLowerCase())) {
      throw createSeedError('UNIQUE constraint: Doctor email already exists.');
    }
    if (others.some((r) => r.licence_number === payload.licence_number)) {
      throw createSeedError('UNIQUE constraint: Licence number already exists.');
    }
  }

  if (table === 'staff') {
    if (!payload.staff_name?.trim()) throw createSeedError('Staff name is required.');
    if (!/^\d{10}$/.test(String(payload.phone || ''))) {
      throw createSeedError('SQL CHECK constraint: Staff phone must be exactly 10 digits.');
    }
    if (Number(payload.salary) <= 0) {
      throw createSeedError('SQL CHECK constraint: Salary must be > 0.');
    }
    if (others.some((r) => r.phone === payload.phone)) {
      throw createSeedError('UNIQUE constraint: Staff phone already exists.');
    }
    if (others.some((r) => r.email?.toLowerCase() === payload.email?.toLowerCase())) {
      throw createSeedError('UNIQUE constraint: Staff email already exists.');
    }
  }
}

export function handleMockRequest(path, options = {}) {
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
    throw createSeedError(`Unknown mock API route: ${method} ${path}`, 404);
  }

  const { table, pk } = ENTITY_META[matchedPrefix];
  const rows = db[table] || [];
  const idPart = cleanPath === matchedPrefix ? null : cleanPath.slice(matchedPrefix.length + 1);

  if (method === 'GET') {
    if (idPart) {
      const found = rows.find((r) => String(r[pk]) === String(idPart));
      if (!found) throw createSeedError(`${table} record #${idPart} not found.`, 404);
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
    const body = options.body
      ? typeof options.body === 'string'
        ? JSON.parse(options.body)
        : options.body
      : {};
    validatePayload(table, body, rows, null);
    const maxId = rows.reduce((max, r) => Math.max(max, Number(r[pk]) || 0), 0);
    const nextId = body[pk] ? Number(body[pk]) : maxId + 1;
    if (rows.some((r) => Number(r[pk]) === nextId)) {
      throw createSeedError(`PRIMARY KEY constraint: ${pk} #${nextId} already exists.`);
    }
    const created = { ...body, [pk]: nextId };
    db[table] = [...rows, created];
    saveMockDb(db);
    return created;
  }

  if (method === 'PUT' || method === 'PATCH') {
    const body = options.body
      ? typeof options.body === 'string'
        ? JSON.parse(options.body)
        : options.body
      : {};
    const idx = rows.findIndex((r) => String(r[pk]) === String(idPart));
    if (idx === -1) throw createSeedError(`${table} record #${idPart} not found.`, 404);
    const merged = method === 'PATCH' ? { ...rows[idx], ...body } : body;
    validatePayload(table, merged, rows, idPart);
    const updated = { ...rows[idx], ...merged, [pk]: rows[idx][pk] };
    db[table] = rows.map((r, i) => (i === idx ? updated : r));
    saveMockDb(db);
    return updated;
  }

  if (method === 'DELETE') {
    const idx = rows.findIndex((r) => String(r[pk]) === String(idPart));
    if (idx === -1) throw createSeedError(`${table} record #${idPart} not found.`, 404);
    db[table] = rows.filter((_, i) => i !== idx);
    saveMockDb(db);
    return { deleted: true, [pk]: Number(idPart) };
  }

  throw createSeedError(`Unsupported HTTP method: ${method}`, 405);
}
