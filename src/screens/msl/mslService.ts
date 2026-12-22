import { api as API } from '@/src/services';

// ── MSL Status ───────────────────────────────────────────────────────────────
export const getMslStatusApi = async () => {
    const response = await API.get('/msl/status');
    return response?.data;
};

// ── MSL Paginated List ───────────────────────────────────────────────────────
export const getMslPaginatedApi = async (data: any) => {
    const response = await API.post('/msl/list', data);
    return response?.data;
};

// ── Single MSL ───────────────────────────────────────────────────────────────
export const getMslByIdApi = async (msl_id: string | number) => {
    const response = await API.get(`/msl/${msl_id}`);
    return response?.data;
};

// ── Create MSL ───────────────────────────────────────────────────────────────
export const createMslApi = async (data: any) => {
    const response = await API.post('/msl', data);
    return response?.data;
};

// ── Update MSL ───────────────────────────────────────────────────────────────
export const updateMslApi = async (msl_id: string | number, data: any) => {
    const response = await API.put(`/msl/${msl_id}`, data);
    return response?.data;
};

// ── Update MSL Status ────────────────────────────────────────────────────────
export const updateMslStatusApi = async (msl_id: string | number, msl_status_id: number) => {
    const response = await API.put(`/msl/${msl_id}/status`, { msl_status_id });
    return response?.data;
};

// ── Delete MSL ───────────────────────────────────────────────────────────────
export const deleteMslApi = async (msl_id: string | number) => {
    const response = await API.delete(`/msl/${msl_id}`);
    return response?.data;
};

// ── Generate PO from MSL ──────────────────────────────────────────────────────
export const generateReorderFromMslApi = async (msl_id: string | number, po_status_name = 'Draft') => {
    const response = await API.post(`/msl/${msl_id}/generate-po`, { po_status_name });
    return response?.data;
};

// ── Search Variant for MSL ───────────────────────────────────────────────────
// Reuses the SO variant-search endpoint (same logic as web MslForm)
export const searchVariantForMslApi = async (data: {
    searchValue: string;
    store_id: string | number;
    zeroStock?: boolean;
    stock_mode?: number;
}) => {
    const response = await API.post('/product_var/search-so', data);
    return response?.data;
};
