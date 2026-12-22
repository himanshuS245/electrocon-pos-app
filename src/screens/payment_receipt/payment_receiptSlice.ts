import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { extraReducer } from "@/src/services";
import { fulfilledState } from "@/src/constants/common-constants";
import { addPayment, completePR, customerPaymentHistory, deleteCheque, deletePR, getPaymentList, getPaymentReceiptByID, getPRStatus, pendingCustomerAmount, pendingVendorAmount, updatePayment, vendorPaymentHistory } from "./payment_receiptService";
import { RootState } from "@/src/store";

export const GetPaymentList = createAsyncThunk(
    "payments/get-payments-list",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getPaymentList(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetPaymentList slice"
            );
        }
    }
);

export const GetPaymentReceiptByID = createAsyncThunk(
    "payments/get-payment-receipt-by-id",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await getPaymentReceiptByID(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetPaymentReceiptByID slice"
            );
        }
    }
);

export const AddPayment = createAsyncThunk(
    "payments/add-payment",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await addPayment(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From AddPayment slice"
            );
        }
    }
);

export const GetPRStatus = createAsyncThunk(
    "payments/get-pr-status",
    async (_, { rejectWithValue }) => {
        try {
            let res = await getPRStatus();
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetPRStatus slice"
            );
        }
    }
);

export const DeletePR = createAsyncThunk(
    "payments/delete-pr",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await deletePR(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From DeletePR slice"
            );
        }
    }
);

export const CompletePR = createAsyncThunk(
    "payments/complete-pr",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await completePR(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From CompletePR slice"
            );
        }
    }
);

export const UpdatePayment = createAsyncThunk(
    "payments/update-pr",
    async ({ id, data }: any, { rejectWithValue }) => {
        try {
            let res = await updatePayment(id, data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From UpdatePayment slice"
            );
        }
    }
);

export const GetPendingCustomerAmount = createAsyncThunk(
    "payments/pending-customer-amount-pr",
    async ({ id, company_id = null, store_id = null }: any, { rejectWithValue }) => {
        try {
            let res = await pendingCustomerAmount(id, company_id, store_id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetPendingCustomerAmount slice"
            );
        }
    }
);

export const GetCustomerPaymentHistory = createAsyncThunk(
    "payments/customer-payment-history-pr",
    async ({ id, company_id = null }: any, { rejectWithValue }) => {
        try {
            let res = await customerPaymentHistory(id, company_id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetCustomerPaymentHistory slice"
            );
        }
    }
);

export const GetVendorPaymentHistory = createAsyncThunk(
    "payments/vendor-payment-history-pr",
    async ({ id, company_id = null }: any, { rejectWithValue }) => {
        try {
            let res = await vendorPaymentHistory(id, company_id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetVendorPaymentHistory slice"
            );
        }
    }
);

export const GetPendingVendorAmount = createAsyncThunk(
    "payments/pending-vendor-amount-pr",
    async ({ id, type = "PO", company_id = null, store_id = null }: any, { rejectWithValue }) => {
        try {
            let res = await pendingVendorAmount(id, type, company_id, store_id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetPendingVendorAmount slice"
            );
        }
    }
);

export const DeleteCheque = createAsyncThunk(
    "payments/delete-cheque",
    async (upload_id: string, { rejectWithValue }) => {
        try {
            let res = await deleteCheque(upload_id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From DeleteCheque slice"
            );
        }
    }
);

interface PaymentState {
    payment: { isLoading: boolean; data: any[]; totalRecords: number };
    status: { isLoading: boolean; data: any[] };
    customerPaymentHistory: { isLoading: boolean; data: any[] };
    vendorPaymentHistory: { isLoading: boolean; data: any[] };
}

const initialValue: PaymentState = {
    payment: { isLoading: false, data: [], totalRecords: 0 },
    status: { isLoading: false, data: [] },
    customerPaymentHistory: { isLoading: false, data: [] },
    vendorPaymentHistory: { isLoading: false, data: [] },
};

const PaymentReceiptSlice = createSlice({
    name: "payments",
    initialState: initialValue,
    reducers: {},
    extraReducers: (builder) => {
        extraReducer(GetPaymentList, "payment", fulfilledState[2])(builder),
            extraReducer(GetPRStatus, "status", fulfilledState[1])(builder),
            extraReducer(GetCustomerPaymentHistory, "customerPaymentHistory", fulfilledState[2])(builder),
            extraReducer(GetVendorPaymentHistory, "vendorPaymentHistory", fulfilledState[2])(builder);
    },
});

export const payment_list = (state: RootState) => state.payments?.payment?.data;
export const payment_list_loading = (state: RootState) => state.payments?.payment?.isLoading;
export const payment_list_records = (state: RootState) => state.payments?.payment?.totalRecords;

export const pr_status = (state: RootState) => state.payments?.status?.data;
export const pr_status_loading = (state: RootState) => state.payments?.status?.isLoading;

export const customer_payment_history = (state: RootState) => state.payments?.customerPaymentHistory?.data;
export const customer_payment_history_loading = (state: RootState) => state.payments?.customerPaymentHistory?.isLoading;

export const vendor_payment_history = (state: RootState) => state.payments?.vendorPaymentHistory?.data;
export const vendor_payment_history_loading = (state: RootState) => state.payments?.vendorPaymentHistory?.isLoading;

export default PaymentReceiptSlice.reducer;