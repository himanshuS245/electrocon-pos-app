import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { extraReducer } from "@/src/services";
import { fulfilledState } from "@/src/constants/common-constants";
import { getDCReceipt, getGRNReceipt, getInquiryReceipt, getPOReceipt, getPOReturnReceipt, getSOReturnReceipt, getSOReceipt } from "./receiptService";
import { RootState } from "@/src/store";
import { getBanksApi } from "../company/companyService";
import salesOrderService from "../salesOrder/salesOrderService";

export const GetPOReceipt = createAsyncThunk(
    "receipt/get-po-receipt",
    async (id: number | string, { rejectWithValue }) => {
        try {
            let res = await getPOReceipt(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetPOReceipt slice"
            );
        }
    }
);

export const GetPOReturnReceipt = createAsyncThunk(
    "receipt/get-po-return-receipt",
    async (id: number | string, { rejectWithValue }) => {
        try {
            let res = await getPOReturnReceipt(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetPOReturnReceipt slice"
            );
        }
    }
);

export const GetGRNReceipt = createAsyncThunk(
    "receipt/get-grn-receipt",
    async (id: number | string, { rejectWithValue }) => {
        try {
            let res = await getGRNReceipt(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetGRNReceipt slice"
            );
        }
    }
);

export const GetSOReceipt = createAsyncThunk(
    "receipt/get-so-receipt",
    async (id: number | string, { rejectWithValue }) => {
        try {
            let res = await getSOReceipt(id);
            if (res?.data) {
                const soData = res?.data;
                const { company_id, so_id, so_net_payable, store_id, so_number } = soData;

                const [banksRes, ewayEinvoiceRes, upiQrRes] = await Promise.allSettled([
                    getBanksApi(company_id),
                    salesOrderService.getEwayBillEInvoice(so_id),
                    so_net_payable > 0 ? salesOrderService.getUpiQrImage({
                        amount: so_net_payable,
                        store_id: store_id,
                        billpayment: so_number
                    }) : Promise.resolve(null)
                ]);

                // Process Bank Details - Match Web selection logic (Default bank or first one)
                let selectedBank = null;
                if (banksRes.status === 'fulfilled' && banksRes.value?.success && Array.isArray(banksRes.value?.data)) {
                    const bankData = banksRes.value.data;
                    selectedBank = bankData.find((bank: any) => bank.is_default === 1) || bankData[0] || null;
                }

                soData.bankDetails = selectedBank;
                soData.eway_einvoice_data = (ewayEinvoiceRes.status === 'fulfilled' && ewayEinvoiceRes.value?.success) ? ewayEinvoiceRes.value?.data : null;
                soData.upi_qr_data = (upiQrRes.status === 'fulfilled' && upiQrRes.value?.success) ? {
                    loading: false,
                    imageSource: upiQrRes.value?.data?.qr
                } : null;
            }
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetSOReceipt slice"
            );
        }
    }
);

export const GetSOReturnReceipt = createAsyncThunk(
    "receipt/get-so-return-receipt",
    async (id: number | string, { rejectWithValue }) => {
        try {
            let res = await getSOReturnReceipt(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetSOReturnReceipt slice"
            );
        }
    }
);

export const GetInquiryReceipt = createAsyncThunk(
    "receipt/get-inquiry-receipt",
    async (id: number | string, { rejectWithValue }) => {
        try {
            let res = await getInquiryReceipt(id);
            if (res?.data) {
                const inquiryData = res?.data;
                const { company_id } = inquiryData;

                // Fetch Bank Details
                const banksRes = await getBanksApi(company_id);

                let selectedBank = null;
                if (banksRes?.success && Array.isArray(banksRes?.data)) {
                    const bankData = banksRes.data;
                    selectedBank = bankData.find((bank: any) => bank.is_default === 1) || bankData[0] || null;
                }

                inquiryData.bankDetails = selectedBank;
            }
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetInquiryReceipt slice"
            );
        }
    }
);

export const GetDeliveryChallanReceipt = createAsyncThunk(
    "receipt/get-dc-receipt",
    async (id: number | string, { rejectWithValue }) => {
        try {
            let res = await getDCReceipt(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetDeliveryChallanReceipt slice"
            );
        }
    }
);

interface ReceiptState {
    po: { isLoading: boolean; data: any[] };
    pr: { isLoading: boolean; data: any[] };
    grn: { isLoading: boolean; data: any[] };
    so: { isLoading: boolean; data: any[] };
    sr: { isLoading: boolean; data: any[] };
    inquiry: { isLoading: boolean; data: any[] };
    dc: { isLoading: boolean; data: any[] };
    groupImagesBase64: { isLoading: boolean; data: any[] };
}

const initialValue: ReceiptState = {
    po: { isLoading: false, data: [] },
    pr: { isLoading: false, data: [] },
    grn: { isLoading: false, data: [] },
    so: { isLoading: false, data: [] },
    sr: { isLoading: false, data: [] },
    inquiry: { isLoading: false, data: [] },
    dc: { isLoading: false, data: [] },
    groupImagesBase64: { isLoading: false, data: [] },
};

const ReceiptSlice = createSlice({
    name: "receipt",
    initialState: initialValue,
    reducers: {
        setGroupImagesBase64: (state, action) => {
            state.groupImagesBase64.data = action.payload;
        },
    },
    extraReducers: (builder) => {
        extraReducer(GetPOReceipt, "po", fulfilledState[1])(builder),
            extraReducer(GetPOReturnReceipt, "pr", fulfilledState[1])(builder),
            extraReducer(GetSOReceipt, "so", fulfilledState[1])(builder),
            extraReducer(GetSOReturnReceipt, "sr", fulfilledState[1])(builder),
            extraReducer(GetInquiryReceipt, "inquiry", fulfilledState[1])(builder),
            extraReducer(GetGRNReceipt, "grn", fulfilledState[1])(builder),
            extraReducer(GetDeliveryChallanReceipt, "dc", fulfilledState[1])(builder);
    },
});

export const pr = (state: RootState) => state.receipt?.pr?.data;
export const pr_loading = (state: RootState) => state.receipt?.pr?.isLoading;

export const po = (state: RootState) => state.receipt?.po?.data;
export const po_loading = (state: RootState) => state.receipt?.po?.isLoading;

export const grn = (state: RootState) => state.receipt?.grn?.data;
export const grn_loading = (state: RootState) => state.receipt?.grn?.isLoading;

export const so = (state: RootState) => state.receipt?.so?.data;
export const so_loading = (state: RootState) => state.receipt?.so?.isLoading;

export const sr = (state: RootState) => state.receipt?.sr?.data;
export const sr_loading = (state: RootState) => state.receipt?.sr?.isLoading;

export const inquiry = (state: RootState) => state.receipt?.inquiry?.data;
export const inquiry_loading = (state: RootState) => state.receipt?.inquiry?.isLoading;

export const dc = (state: RootState) => state.receipt?.dc?.data;
export const dc_loading = (state: RootState) => state.receipt?.dc?.isLoading;

export const getGroupImagesBase64 = (state: RootState) => state.receipt?.groupImagesBase64?.data;
export const getGroupImagesBase64_loading = (state: RootState) => state.receipt?.groupImagesBase64?.isLoading;

export const { setGroupImagesBase64 } = ReceiptSlice.actions;

export default ReceiptSlice.reducer;