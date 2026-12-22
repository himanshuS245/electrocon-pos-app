import { api as API } from "@/src/services";

export interface ChargeTypeItem {
    charge_type_id: string;
    title: string;
    applicable_for: 'SALES' | 'PURCHASE';
    account_slug?: string;
    sales_account_id?: string;
    purchase_account_id?: string;
    purchase_accounting_treatment?: 'EXPENSE' | 'INVENTORY_COST';
    is_gst_applicable: number | boolean;
    is_active: number;
    account_name?: string;
    account_number?: string;
}

// ── Paginated List ─────────────────────────────────────────────────────────────
export const getChargeMasterListAPI = async (data: any) => {
    const response = await API.post(`/charge_master/list`, data);
    return response?.data;
};

// ── Active Charge Types (For SO / PO Dropdowns) ───────────────────────────────
export const getActiveChargeTypesAPI = async () => {
    const response = await API.get(`/charge_master/active`);
    return response?.data;
};

// ── Get Single Charge Type ───────────────────────────────────────────────────
export const getChargeTypeByIdAPI = async (id: string | number) => {
    const response = await API.get(`/charge_master/${id}`);
    return response?.data;
};

// ── Create Charge Type ───────────────────────────────────────────────────────
export const createChargeTypeAPI = async (data: any) => {
    const response = await API.post(`/charge_master`, data);
    return response?.data;
};

// ── Update Charge Type ───────────────────────────────────────────────────────
export const updateChargeTypeAPI = async (id: string | number, data: any) => {
    const response = await API.put(`/charge_master/${id}`, data);
    return response?.data;
};

// ── Delete Charge Type ───────────────────────────────────────────────────────
export const deleteChargeTypeAPI = async (id: string | number) => {
    const response = await API.delete(`/charge_master/${id}`);
    return response?.data;
};
