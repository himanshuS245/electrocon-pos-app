import API from "./api";

export const getStock = async (data: any) => {
    let response = await API.post(`/stock/list`, data);
    return response?.data;
};

export const getStoreStockAPI = async (data: { variant_id: string; vendor_id: string }) => {
    let response = await API.get(`/stock/${data.variant_id}?vendor_id=${data.vendor_id}`);
    return response?.data;
};

export const getSkuByMSIds = async (data: any[]) => {
    let response = await API.post(`/stock/skubyMSids`, data);
    return response?.data;
};

export const getPaginatedStockDetailsByMasterStockId = async (data: any) => {
    let response = await API.post(`/stock/master_stocklist`, data);
    return response?.data;
};

export const saveProductLocation = async (data: any) => {
    let response = await API.post(`/stock/location`, data);
    return response?.data;
};

export const getLocationSummaryService = async (data: any) => {
    let response = await API.post(`/stock/location-summary`, data);
    return response?.data;
};

export const getStockByLocationIdService = async (location_id: string) => {
    let response = await API.get(`/stock/location-stock/${location_id}`);
    return response?.data;
};
