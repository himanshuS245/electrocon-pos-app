import api from '@services/api';

export interface DashboardCardsResponse {
    currentMonthApprovedPOTotal: string;
    todayApprovedPOTotal: string;
    currentMonthFinalizedSOTotal: string;
    todayFinalizedSOTotal: string;
    currentMonthPOInwardByGRN: string;
    todayPOInwardByGRN: string;
    currentMonthSOByDC: string;
    todaySOByDC: string;
}

export interface CashBankResponse {
    cash: {
        today: number;
        month: number;
    };
    bank: {
        today: number;
        month: number;
    };
}

export interface ProductData {
    product_variant_name: string;
    category_name: string;
    company_name?: string;
    total_quantity: number | string;
    base_uom_code: string;
    vendors?: string;
    store_name?: string;
    low_stock_limit?: number | string;
}

export interface PaginatedResponse<T> {
    data: T[];
    totalRecords: number;
    globalLowStockCount?: number;
    globalZeroStockCount?: string;
}

export const getDashboardCards = async (params: any): Promise<DashboardCardsResponse> => {
    const response = await api.get(`/dashboard/cards`, { params });
    return response.data.data;
};

export const getDashboardStock = async (data: any): Promise<PaginatedResponse<any>> => {
    const response = await api.post(`/dashboard/lowstockproducts/list`, data);
    return response.data.data;
};

export const getCashBankAPI = async (id: number): Promise<CashBankResponse> => {
    const response = await api.get(`/dashboard/cashBankCard/${id}`);
    return response.data.data;
};

export const getTopFiveSalesProductsService = async (data: any): Promise<PaginatedResponse<ProductData>> => {
    const response = await api.post(`/dashboard/topfive/sales`, data);
    return response.data.data;
};

export const getTopFivePurchaseProductsService = async (data: any): Promise<PaginatedResponse<ProductData>> => {
    const response = await api.post(`/dashboard/topfive/purchase`, data);
    return response.data.data;
};

export const getCompanies = async (): Promise<any[]> => {
    const res = await api.get('/companies');
    return res.data.data;
};

export const getPriceWarningsService = async (data: any): Promise<PaginatedResponse<any>> => {
    const response = await api.post(`/dashboard/pricewarnings/list`, data);
    return response.data.data;
};
