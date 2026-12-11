import { apiRequest } from '../client';
import { ENDPOINTS } from '../config';

function createCrudService(endpointGroup) {
  return {
    getAll: (queryParams = {}, options = {}) => {
      const qs = new URLSearchParams(
        Object.entries(queryParams).filter(([, v]) => v !== undefined && v !== null && v !== '')
      ).toString();
      const url = qs ? `${endpointGroup.base}?${qs}` : endpointGroup.base;
      return apiRequest(url, { ...options, method: 'GET' });
    },
    getById: (id) => apiRequest(endpointGroup.byId(id), { method: 'GET' }),
    create: (payload) =>
      apiRequest(endpointGroup.base, {
        method: 'POST',
        body: payload instanceof FormData ? payload : JSON.stringify(payload),
      }),
    update: (id, payload) =>
      apiRequest(endpointGroup.byId(id), {
        method: 'PUT',
        body: payload instanceof FormData ? payload : JSON.stringify(payload),
      }),
    patch: (id, payload) =>
      apiRequest(endpointGroup.byId(id), {
        method: 'PATCH',
        body: payload instanceof FormData ? payload : JSON.stringify(payload),
      }),
    remove: (id) =>
      apiRequest(endpointGroup.byId(id), {
        method: 'DELETE',
      }),
  };
}

export const bloodBankApi = {
  donors: createCrudService(ENDPOINTS.donors),
  hospitals: createCrudService(ENDPOINTS.hospitals),
  recipients: createCrudService(ENDPOINTS.recipients),
  bloodBanks: createCrudService(ENDPOINTS.bloodBanks),
  bloodStock: createCrudService(ENDPOINTS.bloodStock),
  donations: createCrudService(ENDPOINTS.donations),
  requests: createCrudService(ENDPOINTS.requests),
  transactions: createCrudService(ENDPOINTS.transactions),
  doctors: createCrudService(ENDPOINTS.doctors),
  staff: createCrudService(ENDPOINTS.staff),
  bloodTests: createCrudService(ENDPOINTS.bloodTests),
  appointments: createCrudService(ENDPOINTS.appointments),

  procedures: {
    getDonorsByBloodGroup: (bloodGroup) =>
      apiRequest(ENDPOINTS.procedures.getDonorsByBloodGroup(bloodGroup), { method: 'GET' }),
    getDonationsByDonor: (donorId) =>
      apiRequest(ENDPOINTS.procedures.getDonationsByDonor(donorId), { method: 'GET' }),
    getRecipientsByHospital: (hospitalId) =>
      apiRequest(ENDPOINTS.procedures.getRecipientsByHospital(hospitalId), { method: 'GET' }),
    getAvailableStockByBank: (bankId) =>
      apiRequest(ENDPOINTS.procedures.getAvailableStockByBank(bankId), { method: 'GET' }),
  },
};
