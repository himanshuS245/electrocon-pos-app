import api from '@services/api';

export const createSO = async (data: any) => {
  const response = await api.post(`/sale_order`, data);
  return response?.data;
};

export const directSO = async (data: any) => {
  const response = await api.post(`/sale_order/direct`, data);
  return response?.data;
};

export const createGlobalSO = async (data: any) => {
  const response = await api.post(`/global_so`, data);
  return response?.data;
};

export const getGlobalSODetails = async (data: { so_ids: (string | number)[] }) => {
  const response = await api.post(`/global_so/details`, data);
  return response?.data;
};

export const getSO = async (filters: any = {}) => {
  const { company_id, status_ids, store_id, customer_id } = filters;

  const queryParams = new URLSearchParams();

  if (company_id) queryParams.append('company_id', company_id);
  if (status_ids) queryParams.append('status_ids', status_ids);
  if (store_id) queryParams.append('store_id', store_id);
  if (customer_id) queryParams.append('customer_id', customer_id);

  const response = await api.get(`/sale_order?${queryParams.toString()}`);
  return response?.data;
};

export const saveSO = async (data: any, so_id: number | string) => {
  const response = await api.put(`/sale_order/${so_id}/items`, data);
  return response?.data;
};

export const SOSummary = async (data: any, so_id: number | string) => {
  const response = await api.post(`/sale_order/summary/${so_id}`, data);
  return response?.data;
};

export const finalizeSO = async (so_id: number | string, data: any) => {
  const response = await api.put(`/sale_order/${so_id}/finalize`, data);
  return response?.data;
};

export const releaseSO = async (so_id: number | string, data: any) => {
  const response = await api.put(`/sale_order/${so_id}/release`, data);
  return response?.data;
};

export const getSOList = async (data: any) => {
  const response = await api.post(`/sale_order/list`, data);
  return response?.data;
};

export const getReceivabletax = async (data: any) => {
  const response = await api.post(`/sale_order/receivable_gst`, data);
  return response?.data;
};

export const getSOItems = async (so_id: number | string) => {
  const response = await api.get(`/sale_order/items/${so_id}`);
  return response?.data;
};

export const deleteSO = async (so_id: number | string) => {
  const response = await api.delete(`/sale_order/${so_id}`);
  return response?.data;
};

export const deleteSOItem = async (so_item_id: number | string) => {
  const response = await api.delete(`/sale_order/so_item/${so_item_id}`);
  return response?.data;
};

export const getCustomerNumberSearch = async (value: string) => {
  const response = await api.get(`/sale_order/customer-phone-no?searchTerm=${value}`);
  return response?.data;
};

export const getCustomerNameSearch = async (value: string) => {
  const response = await api.get(`/sale_order/customer-name?searchTerm=${value}`);
  return response?.data;
};

export const getSingleSO = async (id: number | string) => {
  const response = await api.get(`/sale_order/${id}`);
  return response?.data;
};

export const getVariantPrice = async (vendorId: number | string, variantId: number | string, storeId: number | string) => {
  const response = await api.get(`/product/details?vendorId=${vendorId}&variantId=${variantId}&storeId=${storeId}`);
  return response?.data;
};

export const getSOActivity = async (data: any) => {
  const response = await api.post(`/sales_order_activity/list`, data);
  return response?.data;
};

export const getSalesStatus = async () => {
  const response = await api.get(`/sale_order/status`);
  return response?.data;
};

export const getItemDataBySKU = async (params: any) => {
  const payload = typeof params === 'object' && params !== null ? params : { sku_number: params };
  const response = await api.post(`/sale_order/data-by-sku`, payload);
  return response?.data;
};

export const updateSO = async (so_id: number | string, data: any) => {
  const response = await api.put(`/sale_order/${so_id}`, data);
  return response?.data;
};

export const generateEinvoice = async (so_id: number | string, data: any) => {
  const response = await api.post(`/gsthero/generateEinvoice/${so_id}`, data);
  return response?.data;
};

export const generateEwaybill = async (so_id: number | string, data: any) => {
  const response = await api.post(`/gsthero/generateEwaybill/${so_id}`, data);
  return response?.data;
};

export const getEwayBillEInvoice = async (so_id: number | string) => {
  const response = await api.get(`/gsthero/getEwayBillEInvoice/${so_id}`);
  return response?.data;
};

export const checkGSTAPI = async (data: { searchGstin: string }) => {
  const response = await api.get(`/gsthero/getGSTINDetails`, {
    params: { searchGstin: data.searchGstin }
  });
  return response?.data;
};

export const getUpiQrImage = async (data: any) => {
  const response = await api.post(`accounts/general/upiqrimg`, data);
  return response?.data;
};

//! SO RETURN MODULE
export const createSOReturn = async (data: any) => {
  const response = await api.post(`sale_order/return-so`, data);
  return response?.data;
};

export const getAllSOReturn = async () => {
  const response = await api.get(`sale_order/return-so/get-all`);
  return response?.data;
};

export const getSOReturnList = async (data: any) => {
  const response = await api.post(`sale_order/return-so/return-list`, data);
  return response?.data;
};

export const getSOReturnStatus = async () => {
  const response = await api.get(`sale_order/return-so/return-status`);
  return response?.data;
};

export const deleteSOReturn = async (id: number | string) => {
  const response = await api.delete(`sale_order/return-so/${id}`);
  return response?.data;
};

export const deleteSOReturnItem = async (so_return_item_id: number | string) => {
  const response = await api.delete(`sale_order/return-so/item/${so_return_item_id}`);
  return response?.data;
};

export const approveSOReturn = async (id: number | string) => {
  const response = await api.put(`sale_order/return-so/approve/${id}`);
  return response?.data;
};

export const rejectSOReturn = async (id: number | string) => {
  const response = await api.put(`sale_order/return-so/reject/${id}`);
  return response?.data;
};

export const updateSOReturnItems = async (so_return_id: number | string, data: any) => {
  const response = await api.put(`sale_order/return-so/update-items/${so_return_id}`, data);
  return response?.data;
};

export const updateSOReturn = async (so_return_id: number | string, data: any) => {
  const response = await api.put(`sale_order/return-so/update/${so_return_id}`, data);
  return response?.data;
};

export const updateSOReturnSummary = async (so_return_id: number | string, data: any) => {
  const response = await api.put(`sale_order/return-so/summary/${so_return_id}`, data);
  return response?.data;
};

export const getSOReturnById = async (so_return_id: number | string) => {
  const response = await api.get(`sale_order/return-so/${so_return_id}`);
  return response?.data;
};

export const getSOReturnItemsById = async (so_return_id: number | string) => {
  const response = await api.get(`sale_order/return-so/items/${so_return_id}`);
  return response?.data;
};

export const getSOReturnActivity = async (data: any) => {
  const response = await api.post(`sale_order/return-so/activity`, data);
  return response?.data;
};

export const syncSOToTally = async (so_id: number | string) => {
  const response = await api.post(`/sale_order/tally-sync/${so_id}`);
  return response?.data;
};

const salesOrderService = {
  syncSOToTally,
  createSO,
  directSO,
  createGlobalSO,
  getGlobalSODetails,
  getSO,
  saveSO,
  SOSummary,
  finalizeSO,
  releaseSO,
  getSOList,
  getReceivabletax,
  getSOItems,
  deleteSO,
  deleteSOItem,
  getCustomerNumberSearch,
  getCustomerNameSearch,
  getSingleSO,
  getVariantPrice,
  getSOActivity,
  getSalesStatus,
  getItemDataBySKU,
  updateSO,
  generateEinvoice,
  generateEwaybill,
  getEwayBillEInvoice,
  checkGSTAPI,
  getUpiQrImage,
  createSOReturn,
  getAllSOReturn,
  getSOReturnList,
  getSOReturnStatus,
  deleteSOReturn,
  deleteSOReturnItem,
  approveSOReturn,
  rejectSOReturn,
  updateSOReturnItems,
  updateSOReturn,
  updateSOReturnSummary,
  getSOReturnById,
  getSOReturnItemsById,
  getSOReturnActivity,
};

export default salesOrderService;

// Direct Sale drafts (body = direct sale request + form_json)
export const createDirectSoDraft = async (data: any) => {
  const response = await api.post(`/direct_so_draft`, data);
  return response?.data;
};

export const updateDirectSoDraft = async (draft_id: string, data: any) => {
  const response = await api.put(`/direct_so_draft/${draft_id}`, data);
  return response?.data;
};

export const getDirectSoDraft = async (draft_id: string) => {
  const response = await api.get(`/direct_so_draft/${draft_id}`);
  return response?.data;
};

export const getDirectSoDraftList = async (data: any) => {
  const response = await api.post(`/direct_so_draft/list`, data);
  return response?.data;
};

export const getDirectSoDraftDropdown = async (params: any) => {
  const response = await api.get(`/direct_so_draft/dropdown`, { params });
  return response?.data;
};

export const getDirectSoDraftHistory = async (draft_id: string) => {
  const response = await api.get(`/direct_so_draft/history/${draft_id}`);
  return response?.data;
};

export const finalizeDirectSoDraft = async (draft_id: string) => {
  const response = await api.post(`/direct_so_draft/finalize/${draft_id}`);
  return response?.data;
};

// Cart -> one Direct Sale Draft per store. data = the Convert to SO screen body (customer + items + totals).
export const createDirectSoDraftsFromCart = async (cart_id: string, data: any) => {
  const response = await api.post(`/direct_so_draft/from_cart/${cart_id}`, data);
  return response?.data;
};

export const cancelDirectSoDraft = async (draft_id: string, data: any = {}) => {
  const response = await api.post(`/direct_so_draft/cancel/${draft_id}`, data);
  return response?.data;
};
