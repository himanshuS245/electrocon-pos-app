import api from '@services/api';

export const getPurchaseOrderList = async (data: any) => {
  const response = await api.post(`/purchase_order/list`, data);
  return response?.data;
};

export const directPo = async (data: any) => {
  const response = await api.post(`/purchase_order/direct`, data);
  return response?.data;
};

export const getAllPurchaseOrderList = async (filters: any = {}) => {
  const { company_id, status_ids, store_id, vendor_id } = filters;

  const queryParams = new URLSearchParams();

  if (company_id) queryParams.append('company_id', company_id);
  if (status_ids) queryParams.append('status_ids', status_ids);
  if (store_id) queryParams.append('store_id', store_id);
  if (vendor_id) queryParams.append('vendor_id', vendor_id);

  const response = await api.get(`/purchase_order?${queryParams.toString()}`);
  return response?.data;
};

export const createPurchaseOrder = async (data: any) => {
  const response = await api.post(`/purchase_order`, data);
  return response?.data;
};

export const deletePurchaseOrder = async (id: number | string) => {
  const response = await api.delete(`/purchase_order/${id}`);
  return response?.data;
};

export const getSinglePurchaseOrder = async (id: number | string) => {
  const response = await api.get(`/purchase_order/${id}`);
  return response?.data;
};

export const updatePurchaseOrder = async (id: number | string, data: any) => {
  const response = await api.put(`/purchase_order/${id}`, data);
  return response?.data;
};

export const newPurchaseOrderItem = async (id: number | string, data: any) => {
  const response = await api.put(`purchase_order/${id}/items`, data);
  return response?.data;
};

export const getPurchaseOrderItemByIdAPI = async (id: number | string) => {
  const response = await api.get(`purchase_order_items/items/${id}`);
  return response?.data;
};

export const deletePurchaseOrderItemByIdAPI = async (id: number | string) => {
  const response = await api.delete(`purchase_order_items/${id}`);
  return response?.data;
};

export const getReceivedItemAPIService = async (id: number | string) => {
  const response = await api.get(`/purchase_order/${id}/receiveItems`);
  return response?.data;
};

export const addReceiveItemAPIService = async (id: number | string, data: any) => {
  const response = await api.put(`purchase_order/${id}/receive`, { items: data });
  return response?.data;
};

export const finalizePurchaseOrderService = async (id: number | string) => {
  const response = await api.put(`purchase_order/${id}/approve`);
  return response?.data;
};

export const getPOSummaryService = async (data: any, po_id: number | string) => {
  const response = await api.post(`/purchase_order/summary/${po_id}`, data);
  return response?.data;
};

export const getPurchaseStatusService = async () => {
  const response = await api.get(`/purchase_order/status`);
  return response?.data;
};

export const getPOSearchGRNService = async (query: string, vendor_id: number | string, store_id: number | string) => {
  const response = await api.get(`/purchase_order/po-search?searchTerm=${query}&vendor_id=${vendor_id}&store_id=${store_id}`);
  return response?.data;
};

export const getPoItemsByPoIdService = async (id: number | string) => {
  const response = await api.get(`/purchase_order/po-details/${id}`);
  return response?.data;
};

export const poSentService = async (id: number | string) => {
  const response = await api.put(`purchase_order/${id}/sent`);
  return response?.data;
};

export const poNotApproveService = async (id: number | string, reason: string) => {
  const response = await api.put(`purchase_order/${id}/notapprove?po_reason=${reason}`);
  return response?.data;
};

export const variantByCodeService = async ({ key, value, store_id }: { key: string, value: string, store_id: any }) => {
  const response = await api.get(`purchase_order/item-by-code?${key}=${encodeURIComponent(value)}&store_id=${store_id}`);
  return response?.data;
};

export const getDamageReasonService = async (id: number | string = '') => {
  const response = await api.get(`purchase_order/return-reason/getbyid/${id}`);
  return response?.data;
};

export const createPOReturnService = async (data: any) => {
  const response = await api.post(`purchase_order/return-po`, data);
  return response?.data;
};

export const getAllPOReturnService = async () => {
  const response = await api.get(`purchase_order/return-po/get-all`);
  return response?.data;
};

export const getPOReturnListService = async (data: any) => {
  const response = await api.post(`purchase_order/return-po/return-list`, data);
  return response?.data;
};

export const getPOReturnStatusService = async () => {
  const response = await api.get(`purchase_order/return-po/return-status`);
  return response?.data;
};

export const deletePOReturnService = async (id: number | string) => {
  const response = await api.delete(`purchase_order/return-po/${id}`);
  return response?.data;
};

export const deletePOReturnItemService = async (po_return_item_id: number | string) => {
  const response = await api.delete(`purchase_order/return-po/item/${po_return_item_id}`);
  return response?.data;
};

export const approvePOReturnService = async (id: number | string) => {
  const response = await api.put(`purchase_order/return-po/approve/${id}`);
  return response?.data;
};

export const rejectPOReturnService = async (id: number | string) => {
  const response = await api.put(`purchase_order/return-po/reject/${id}`);
  return response?.data;
};

export const updatePOReturnItemsService = async (po_return_id: number | string, data: any) => {
  const response = await api.put(`purchase_order/return-po/update-items/${po_return_id}`, data);
  return response?.data;
};

export const updatePOReturnService = async (po_return_id: number | string, data: any) => {
  const response = await api.put(`purchase_order/return-po/update/${po_return_id}`, data);
  return response?.data;
};

export const updatePOReturnSummaryService = async (po_return_id: number | string, data: any) => {
  const response = await api.put(`purchase_order/return-po/summary/${po_return_id}`, data);
  return response?.data;
};

export const getPOReturnByIdService = async (po_return_id: number | string) => {
  const response = await api.get(`purchase_order/return-po/${po_return_id}`);
  return response?.data;
};

export const getPOReturnItemsByIdService = async (po_return_id: number | string) => {
  const response = await api.get(`purchase_order/return-po/items/${po_return_id}`);
  return response?.data;
};

export const getPoActivityService = async (id: number | string) => {
  const response = await api.get(`/purchase_order_activity/${id}`);
  return response?.data;
};

export const checkUnassignedStockPoApi = async (data: any) => {
  const response = await api.post(`/purchase_order/check-unassigned-stock`, data);
  return response?.data;
};
