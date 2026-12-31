import { api as API } from '@/src/services';

export const getDcPackages = async (dcId: string) => {
    const response = await API.get(`/delivery_challan/${dcId}/packages`);
    return response?.data;
};

export const createDcPackage = async (dcId: string, payload: any) => {
    const response = await API.post(`/delivery_challan/${dcId}/packages`, payload);
    return response?.data;
};

export const updateDcPackage = async (packageId: string, payload: any) => {
    const response = await API.put(`/delivery_challan/packages/${packageId}`, payload);
    return response?.data;
};

export const deleteDcPackage = async (packageId: string) => {
    const response = await API.delete(`/delivery_challan/packages/${packageId}`);
    return response?.data;
};

export const validateDcPackageSerial = async (payload: {
    dc_item_id: string;
    package_id?: string | null;
    code: string;
    current_codes?: string[];
}) => {
    const response = await API.post(`/delivery_challan/packages/validate-serial`, payload);
    return response?.data;
};

export const getDcPackingReceipt = async (dcId: string, packageId: string | null = null) => {
    const url = packageId
        ? `/receipt/dc_packing/${encodeURIComponent(dcId)}?package_id=${encodeURIComponent(packageId)}`
        : `/receipt/dc_packing/${encodeURIComponent(dcId)}`;
    const response = await API.get(url);
    return response?.data;
};
