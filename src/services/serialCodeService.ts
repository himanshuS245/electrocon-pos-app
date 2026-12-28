import { api as API } from "@/src/services";

export const getSerialCodesByGrn = async (grnId: string) => {
    const response = await API.get(`/serial_code/by-grn/${grnId}`);
    return response?.data;
};

export const getSerialCodesBySo = async (soId: string) => {
    const response = await API.get(`/serial_code/by-so/${soId}`);
    return response?.data;
};

export const getSerialCodesByDc = async (dcId: string) => {
    const response = await API.get(`/serial_code/by-dc/${dcId}`);
    return response?.data;
};

export const getAvailableSerialCodes = async (params: {
    store_stock_id?: string | null;
    variant_id?: string | null;
    store_id?: string | null;
    so_item_id?: string | null;
    search?: string;
}) => {
    const response = await API.get(`/serial_code/available`, { params });
    return response?.data;
};

export const syncGrnItemSerialCodes = async (payload: {
    grn_item_id: string;
    codes: string[];
    removed_ids?: string[];
}) => {
    const response = await API.post(`/serial_code/sync-grn-item`, payload);
    return response?.data;
};

export const syncSoItemSerialCodes = async (payload: {
    so_item_id: string;
    codes: string[];
    removed_codes?: string[];
}) => {
    const response = await API.post(`/serial_code/sync-so-item`, payload);
    return response?.data;
};

export const syncDcItemSerialCodes = async (payload: {
    dc_item_id: string;
    codes: string[];
    removed_codes?: string[];
    release_so_codes?: string[];
}) => {
    const response = await API.post(`/serial_code/sync-dc-item`, payload);
    return response?.data;
};

export const validateSerialCode = async (payload: {
    code: string;
    company_id?: string | null;
    store_id?: string | null;
    grn_item_id?: string | null;
}) => {
    const response = await API.post(`/serial_code/validate`, payload);
    return response?.data;
};

export const validateSaleSerialCode = async (payload: {
    code: string;
    company_id?: string | null;
    store_id?: string | null;
    store_stock_id?: string | null;
    variant_id?: string | null;
    so_item_id?: string | null;
    dc_item_id?: string | null;
    draft_id?: string | null;
    bom_item_id?: string | null;
    mode?: string;
}) => {
    const response = await API.post(`/serial_code/validate-sale`, payload);
    return response?.data;
};

export const getSerialCodesBySoReturn = async (soReturnId: string) => {
    const response = await API.get(`/serial_code/by-so-return/${soReturnId}`);
    return response?.data;
};

export const getSerialCodesByPoReturn = async (poReturnId: string) => {
    const response = await API.get(`/serial_code/by-po-return/${poReturnId}`);
    return response?.data;
};

export const getReturnableSerialCodes = async (params: {
    type: "so_return" | "po_return";
    dc_item_id?: string | null;
    grn_item_id?: string | null;
    search?: string;
}) => {
    const response = await API.get(`/serial_code/returnable`, { params });
    return response?.data;
};

export const syncSoReturnItemSerialCodes = async (payload: {
    so_return_item_id: string;
    codes: string[];
    removed_codes?: string[];
}) => {
    const response = await API.post(`/serial_code/sync-so-return-item`, payload);
    return response?.data;
};

export const syncPoReturnItemSerialCodes = async (payload: {
    po_return_item_id: string;
    codes: string[];
    removed_codes?: string[];
}) => {
    const response = await API.post(`/serial_code/sync-po-return-item`, payload);
    return response?.data;
};

export const getSerialCodesList = async (payload: {
    store_id: string;
    variant_id: string;
    status?: string | null;
    searchValue?: string;
    pageSize: number;
    pageIndex: number;
    sortColumn?: string;
    orderBy?: "asc" | "desc";
}) => {
    const response = await API.post(`/serial_code/list`, payload);
    return response?.data;
};
