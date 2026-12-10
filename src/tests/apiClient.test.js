import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  apiRequest,
  clearAuthToken,
  getUseMockApi,
  onUnauthorized,
  setAuthToken,
  setUseMockApi,
} from '../api/client';
import { bloodBankApi } from '../api/services/bloodBankApi';

describe('Centralized API client and seed toggle', () => {
  it('performs CRUD and enforces SQL constraints in Seed Mode (Mode A)', async () => {
    setUseMockApi(true);
    expect(getUseMockApi()).toBe(true);

    const donors = await bloodBankApi.donors.getAll();
    expect(Array.isArray(donors)).toBe(true);
    expect(donors.length).toBeGreaterThan(0);

    await expect(
      bloodBankApi.donors.create({
        name: 'Underage Donor',
        age: 16,
        blood_group: 'O+',
        phone: '9000000001',
        email: 'underage@example.com',
      })
    ).rejects.toThrow(/age must be >= 18/i);

    const created = await bloodBankApi.donors.create({
      name: 'Valid Donor',
      age: 25,
      blood_group: 'O+',
      phone: '9000000099',
      email: 'valid.donor@example.com',
    });
    expect(created.donor_id).toBeGreaterThan(10);

    await bloodBankApi.donors.remove(created.donor_id);
  });

  it('calls live fetch and returns zero fake records when Seed Mode is disabled (Mode B)', async () => {
    setUseMockApi(false);
    expect(getUseMockApi()).toBe(false);

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => [],
    });
    vi.stubGlobal('fetch', fetchMock);

    const donors = await bloodBankApi.donors.getAll();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/donors$/);
    expect(donors).toEqual([]);
  });

  it('attaches Authorization Bearer token and clears token on 401 Unauthorized', async () => {
    setUseMockApi(false);
    setAuthToken('jwt-demo-token');
    const unauthorizedSpy = vi.fn();
    const unsub = onUnauthorized(unauthorizedSpy);

    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      headers: { get: () => 'application/json' },
      json: async () => ({ message: 'Token expired' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRequest('/donors')).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer jwt-demo-token');
    expect(unauthorizedSpy).toHaveBeenCalledTimes(1);

    unsub();
    clearAuthToken();
  });

  it('normalizes network/CORS failures into user-friendly ApiError', async () => {
    setUseMockApi(false);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(apiRequest('/blood-stock')).rejects.toMatchObject({
      name: 'ApiError',
      code: 'NETWORK_ERROR',
      isNetworkError: true,
    });
  });
});
