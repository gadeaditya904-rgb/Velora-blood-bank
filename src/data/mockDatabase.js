export { BLOOD_GROUPS } from '../config/constants';

export const INITIAL_DATABASE = {
  donor: [],
  hospital: [],
  recipient: [],
  blood_bank: [],
  blood_stock: [],
  blood_donation: [],
  blood_request: [],
  blood_transaction: [],
  doctor: [],
  staff: [],
  blood_test: [],
  appointment: [],
};

// Primary keys used by the old bundled demo rows, for one-time localStorage cleanup.
export const LEGACY_SEED_IDS = {
  donor: { key: 'donor_id', ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  hospital: { key: 'hospital_id', ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  recipient: { key: 'recipient_id', ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  blood_bank: { key: 'bank_id', ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  blood_stock: { key: 'stock_id', ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  blood_donation: { key: 'donation_id', ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  blood_request: { key: 'request_id', ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  blood_transaction: { key: 'transaction_id', ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  doctor: { key: 'doctor_id', ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  staff: { key: 'staff_id', ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  blood_test: { key: 'test_id', ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  appointment: { key: 'appointment_id', ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
};
