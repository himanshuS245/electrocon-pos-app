import { api as API } from "@/src/services";

export const getSerialCodesByGrn = async (grnId: string) => {
    const response = await API.get(`/serial_code/by-grn/${grnId}`);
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

export const validateSerialCode = async (payload: {
    code: string;
    company_id?: string | null;
    store_id?: string | null;
    grn_item_id?: string | null;
}) => {
    const response = await API.post(`/serial_code/validate`, payload);
    return response?.data;
};
