import api from '@services/api';

// Delivery Challan APIs
export const getDeliveryChallanList = async (data: any) => {
    const response = await api.post(`/delivery_challan/list`, data);
    return response.data;
};

export const getDeliveryChallanNumber = async (company_id: number) => {
    const response = await api.get(`/delivery_challan/getAllDC/${company_id}`);
    return response.data;
};

export const getDeliveryChallan = async (id: number) => {
    const response = await api.get(`/delivery_challan/${id}`);
    return response.data;
};

export const createDeliveryChallan = async (data: any) => {
    const response = await api.post(`/delivery_challan/create-with-items`, data);
    return response.data;
};

export const updateDeliveryChallan = async (id: number, data: any) => {
    const response = await api.put(`/delivery_challan/${id}`, data);
    return response.data;
};

export const deleteDeliveryChallan = async (id: number) => {
    const response = await api.delete(`/delivery_challan/${id}`);
    return response.data;
};

export const getDeliveryChallanItems = async (id: number) => {
    const response = await api.get(`/delivery_challan/items/${id}`);
    return response.data;
};

export const addDeliveryChallanItems = async (id: number, data: any) => {
    const response = await api.put(`/delivery_challan/items/${id}`, data);
    return response.data;
};

export const deleteDeliveryChallanItem = async (item_id: number) => {
    const response = await api.delete(`/delivery_challan/item/${item_id}`);
    return response.data;
};

// Item search for popup (filter by store and customer)
export const searchChallanItems = async (params: any) => {
    const response = await api.get(`/delivery_challan/search/finalized-so`, { params });
    return response.data;
};

export const createDCstatus = async (data: any) => {
    const response = await api.post(`/delivery_challan/status`, data);
    return response.data;
};

export const DCsummarySR = async (dc_id: number, data: any) => {
    const response = await api.post(`/delivery_challan/summary/${dc_id}`, data);
    return response.data;
};

export const updateDCstatus = async (id: number, data: any) => {
    const response = await api.put(`/delivery_challan/status/${id}`, data);
    return response.data;
};

export const deleteDCstatus = async (id: number) => {
    const response = await api.delete(`/delivery_challan/delete-status/${id}`);
    return response.data;
};

export const handleDCstatusSequence = async (data: any) => {
    const response = await api.put(`/delivery_challan/status/sequence`, data);
    return response.data;
};

export const getDCstatus = async (id: number) => {
    const response = await api.get(`/delivery_challan/status/${id}`);
    return response.data;
};

export const updateDCStatusFromDD = async (dc_id: number, status_id: number) => {
    const response = await api.put(`/delivery_challan/${dc_id}/status/${status_id}`);
    return response.data;
};

export const toggleDCstatusActive = async (data: any) => {
    const response = await api.put(`/delivery_challan/status/toggle-active`, data);
    return response.data;
}

// export const completeDc = async (dc_id) => {
//     const response = await api.put(`/delivery_challan/complete/${dc_id}`);
//     return response.data;
// };

export const dcActivity = async (data: any) => {
    let response = await api.post(`/delivery_challan/activity/list`, data);
    return response?.data;
};