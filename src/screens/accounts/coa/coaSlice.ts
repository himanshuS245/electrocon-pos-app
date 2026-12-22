import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import extraReducer from '@services/extraReducer';
import { fulfilledState } from '@constants/common-constants';
import { RootState } from '@store';
import {
  getAllAccountsAPI,
  addAccountAPI,
  updateAccountAPI,
  getAccountsAPI,
  disableAccountAPI,
  getSingleAccountAPI,
  uploadCOAAccountExcel,
  getPaymentList,
  getPaymentReceiptByID,
  addPayment,
  getPRStatus,
  deletePR,
  completePR,
  updatePayment,
  pendingCustomerAmount,
  customerPaymentHistory,
  vendorPaymentHistory,
  pendingVendorAmount,
  deleteCheque,
} from './coaService';

interface COAState {
  accounts: { data: any[]; isLoading: boolean; error: string | null };
  account: { isLoading: boolean, data: any },
  root: { isLoading: boolean, data: any[] },
  payment: { isLoading: boolean; data: any[]; totalRecords: number };
  status: { isLoading: boolean; data: any[] };
  customerPaymentHistory: { isLoading: boolean; data: any[] };
  vendorPaymentHistory: { isLoading: boolean; data: any[] };
}

const initialState: COAState = {
  accounts: { data: [], isLoading: false, error: null },
  account: { isLoading: false, data: {} },
  root: { isLoading: false, data: [] },
  payment: { isLoading: false, data: [], totalRecords: 0 },
  status: { isLoading: false, data: [] },
  customerPaymentHistory: { isLoading: false, data: [] },
  vendorPaymentHistory: { isLoading: false, data: [] },
};

export const fetchAllAccountsForCompany = createAsyncThunk(
  'coa/fetchAllForCompany',
  async ({ company_id, status, fy_id }: { company_id: string | number; status: string | number; fy_id?: string | number | null }, { rejectWithValue }) => {
    try {
      return await getAllAccountsAPI(company_id, status, fy_id);
    } catch (err: any) {
      return rejectWithValue(err || 'Failed to fetch accounts');
    }
  }
);

export const AddAccount = createAsyncThunk(
  "coa/add-account",
  async (data, { rejectWithValue }) => {
    try {
      let res = await addAccountAPI(data);
      return res;
    } catch (error: any) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);

export const UpdateAccount = createAsyncThunk(
  "coa/update-account",
  async (data: { account_id: string | number; data: any }, { rejectWithValue }) => {
    try {
      let res = await updateAccountAPI(data.account_id, data.data);
      return res;
    } catch (error: any) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);

export const GetAccount = createAsyncThunk(
  "coa/get-account",
  async (data: { parent_id: string | number | null; company_id: string | number; fy_id?: string | number | null }, { rejectWithValue }) => {
    try {
      let res = await getAccountsAPI(data.parent_id, data.company_id, data.fy_id);
      return res;
    } catch (error: any) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);

export const DisableAccount = createAsyncThunk(
  "coa/disable-account",
  async (account_id: string | number, { rejectWithValue }) => {
    try {
      let res = await disableAccountAPI(account_id);
      return res;
    } catch (error: any) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);

export const GetSingleAccount = createAsyncThunk(
  "coa/get-single-account",
  async (account_id: string | number, { rejectWithValue }) => {
    try {
      let res = await getSingleAccountAPI(account_id);
      return res;
    } catch (error: any) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);

export const UploadCOAAccountExcel = createAsyncThunk(
  "coa/upload-coa-account-excel",
  async (data: { company_id: string | number; formData: any }, { rejectWithValue }) => {
    try {
      let res = await uploadCOAAccountExcel(data.company_id, data.formData);
      return res;
    } catch (error: any) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);



export const GetPaymentList = createAsyncThunk(
  "payments/get-payments-list",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await getPaymentList(data);

      return res;
    } catch (error) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);

export const GetPaymentReceiptByID = createAsyncThunk(
  "payments/get-payment-receipt-by-id",
  async (id: number, { rejectWithValue }) => {
    try {
      let res = await getPaymentReceiptByID(id);
      return res;
    } catch (error) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);

export const AddPayment = createAsyncThunk(
  "payments/add-payment",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await addPayment(data);

      return res;
    } catch (error) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);

export const GetPRStatus = createAsyncThunk(
  "payments/get-pr-status",
  async (_, { rejectWithValue }) => {
    try {
      let res = await getPRStatus();

      return res;
    } catch (error) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);

export const DeletePR = createAsyncThunk(
  "payments/delete-pr",
  async (id: any, { rejectWithValue }) => {
    try {
      let res = await deletePR(id);

      return res;
    } catch (error) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);

export const CompletePR = createAsyncThunk(
  "payments/complete-pr",
  async (id: number, { rejectWithValue }) => {
    try {
      let res = await completePR(id);

      return res;
    } catch (error) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);

export const UpdatePayment = createAsyncThunk(
  "payments/update-pr",
  async ({ id, data }: { id: number, data: any }, { rejectWithValue }) => {
    try {
      let res = await updatePayment(id, data);

      return res;
    } catch (error) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);

export const GetPendingCustomerAmount = createAsyncThunk(
  "payments/pending-customer-amount-pr",
  async ({ id, company_id = null, store_id = null }: any, { rejectWithValue }) => {
    try {
      let res = await pendingCustomerAmount(id, company_id, store_id);
      return res;
    } catch (error) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);
//! CUSTOMER PAYMENT HISTORY
export const GetCustomerPaymentHistory = createAsyncThunk(
  "payments/customer-payment-history-pr",
  async ({ id, company_id = null }: any, { rejectWithValue }) => {
    try {
      let res = await customerPaymentHistory(id, company_id);
      return res;
    } catch (error) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);
//! VENDOR PAYMENT HISTORY
export const GetVendorPaymentHistory = createAsyncThunk(
  "payments/vendor-payment-history-pr",
  async ({ id, company_id = null }: any, { rejectWithValue }) => {
    try {
      let res = await vendorPaymentHistory(id, company_id);
      return res;
    } catch (error) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);

export const GetPendingVendorAmount = createAsyncThunk(
  "payments/pending-vendor-amount-pr",
  async ({ id, type = "PO", company_id = null, store_id = null }: any, { rejectWithValue }) => {
    try {
      let res = await pendingVendorAmount(id, type, company_id, store_id);

      return res;
    } catch (error) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);

export const DeleteCheque = createAsyncThunk(
  "payments/delete-cheque",
  async (upload_id: any, { rejectWithValue }) => {
    try {
      let res = await deleteCheque(upload_id);
      return res;
    } catch (error) {
      return rejectWithValue(error || 'Failed to fetch accounts');
    }
  }
);


const coaSlice = createSlice({
  name: 'coa',
  initialState,
  reducers: {
    clearAccountsLocally: (state) => {
      state.accounts.data = [];
    },
  },
  extraReducers: (builder) => {
    extraReducer(GetAccount, "accounts", fulfilledState[1])(builder),
      extraReducer(GetSingleAccount, "account", fulfilledState[1])(builder),
      extraReducer(fetchAllAccountsForCompany, 'accounts', fulfilledState[1])(builder),
      extraReducer(GetPaymentList, "payment", fulfilledState[2])(builder),
      extraReducer(GetPRStatus, "status", fulfilledState[1])(builder),
      extraReducer(GetCustomerPaymentHistory, "customerPaymentHistory", fulfilledState[2])(builder),
      extraReducer(GetVendorPaymentHistory, "vendorPaymentHistory", fulfilledState[2])(builder);
  },
});

export const accountsList = (state: RootState) => state.coa.accounts.data;
export const accountsListLoading = (state: RootState) => state.coa.accounts.isLoading;
export const accountsListError = (state: RootState) => state.coa.accounts.error;

export const account = (state: RootState) => state.coa.account.data;
export const accountLoading = (state: RootState) => state.coa.account.isLoading;

export const payment_list = (state: RootState) => state.coa.payment.data;
export const payment_list_loading = (state: RootState) => state.coa.payment.isLoading;
export const payment_list_records = (state: RootState) => state.coa.payment.totalRecords;

export const pr_status = (state: RootState) => state.coa.status.data;
export const pr_status_loading = (state: RootState) => state.coa.status.isLoading;

export const customer_payment_history = (state: RootState) => state.coa.customerPaymentHistory.data;
export const customer_payment_history_loading = (state: RootState) => state.coa.customerPaymentHistory.isLoading;

export const vendor_payment_history = (state: RootState) => state.coa.vendorPaymentHistory.data;
export const vendor_payment_history_loading = (state: RootState) => state.coa.vendorPaymentHistory.isLoading;

export const { clearAccountsLocally } = coaSlice.actions;

export default coaSlice.reducer;
