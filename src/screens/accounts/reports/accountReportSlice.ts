import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { extraReducer } from '@services';
import { fulfilledState } from '@constants/common-constants';
import { RootState } from '@store';
import accountReportService from './accountReportService';

// ─── Sub-state interface ───────────────────────────────────────────────────────
interface AccountReportSubState {
  data: any[];
  totalRecords: number;
  isLoading: boolean;
  error: string | null;
}

// ─── Full slice state ──────────────────────────────────────────────────────────
interface AccountReportState {
  generalLedger: AccountReportSubState;
  trialBalance: AccountReportSubState;
  balanceSheet: AccountReportSubState;
  profitLoss: AccountReportSubState;
  accountsReceivable: AccountReportSubState;
  accountsPayable: AccountReportSubState;
  cashBankBook: AccountReportSubState;
  customerLedger: AccountReportSubState;
  capitalLedger: AccountReportSubState;
  customerOutstanding: AccountReportSubState;
  vendorOutstanding: AccountReportSubState;
}

const initialSubState: AccountReportSubState = {
  data: [],
  totalRecords: 0,
  isLoading: false,
  error: null,
};

const initialState: AccountReportState = {
  generalLedger: { ...initialSubState },
  trialBalance: { ...initialSubState },
  balanceSheet: { ...initialSubState },
  profitLoss: { ...initialSubState },
  accountsReceivable: { ...initialSubState },
  accountsPayable: { ...initialSubState },
  cashBankBook: { ...initialSubState },
  customerLedger: { ...initialSubState },
  capitalLedger: { ...initialSubState },
  customerOutstanding: { ...initialSubState },
  vendorOutstanding: { ...initialSubState },
};

// ─── Thunks ────────────────────────────────────────────────────────────────────

export const getGeneralLedgerList = createAsyncThunk(
  'accountReport/getGeneralLedgerList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await accountReportService.getGeneralLedgerList(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Error fetching General Ledger');
    }
  }
);

export const getTrialBalanceList = createAsyncThunk(
  'accountReport/getTrialBalanceList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await accountReportService.getTrialBalanceList(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Error fetching Trial Balance');
    }
  }
);

export const getBalanceSheetList = createAsyncThunk(
  'accountReport/getBalanceSheetList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await accountReportService.getBalanceSheetList(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Error fetching Balance Sheet');
    }
  }
);

export const getProfitLossList = createAsyncThunk(
  'accountReport/getProfitLossList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await accountReportService.getProfitLossList(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Error fetching Profit & Loss');
    }
  }
);

export const getAccountsReceivableList = createAsyncThunk(
  'accountReport/getAccountsReceivableList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await accountReportService.getAccountsReceivableList(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Error fetching Accounts Receivable');
    }
  }
);

export const getAccountsPayableList = createAsyncThunk(
  'accountReport/getAccountsPayableList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await accountReportService.getAccountsPayableList(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Error fetching Accounts Payable');
    }
  }
);

export const getCashBankBookList = createAsyncThunk(
  'accountReport/getCashBankBookList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await accountReportService.getCashBankBookList(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Error fetching Cash/Bank Book');
    }
  }
);

export const getCustomerLedgerList = createAsyncThunk(
  'accountReport/getCustomerLedgerList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await accountReportService.getCustomerLedgerList(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Error fetching Customer Ledger');
    }
  }
);

export const getCapitalLedgerList = createAsyncThunk(
  'accountReport/getCapitalLedgerList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await accountReportService.getCapitalLedgerList(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Error fetching Capital Ledger');
    }
  }
);

export const getCustomerOutstandingList = createAsyncThunk(
  'accountReport/getCustomerOutstandingList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await accountReportService.getCustomerOutstandingList(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Error fetching Customer Outstanding');
    }
  }
);

export const getVendorOutstandingList = createAsyncThunk(
  'accountReport/getVendorOutstandingList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await accountReportService.getVendorOutstandingList(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || 'Error fetching Vendor Outstanding');
    }
  }
);

// ─── Slice ─────────────────────────────────────────────────────────────────────

const accountReportSlice = createSlice({
  name: 'accountReport',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    // fulfilledState[2] = { data: [], totalRecords: 0 } pattern (list with records)
    extraReducer(getGeneralLedgerList, 'generalLedger', fulfilledState[2])(builder),
      extraReducer(getTrialBalanceList, 'trialBalance', fulfilledState[2])(builder),
      extraReducer(getBalanceSheetList, 'balanceSheet', fulfilledState[2])(builder),
      extraReducer(getProfitLossList, 'profitLoss', fulfilledState[2])(builder),
      extraReducer(getAccountsReceivableList, 'accountsReceivable', fulfilledState[2])(builder),
      extraReducer(getAccountsPayableList, 'accountsPayable', fulfilledState[2])(builder),
      extraReducer(getCashBankBookList, 'cashBankBook', fulfilledState[2])(builder),
      extraReducer(getCustomerLedgerList, 'customerLedger', fulfilledState[2])(builder),
      extraReducer(getCapitalLedgerList, 'capitalLedger', fulfilledState[2])(builder),
      extraReducer(getCustomerOutstandingList, 'customerOutstanding', fulfilledState[2])(builder),
      extraReducer(getVendorOutstandingList, 'vendorOutstanding', fulfilledState[2])(builder);
  },
});

export default accountReportSlice.reducer;

// ─── Selectors ─────────────────────────────────────────────────────────────────

// General Ledger
export const glData = (state: RootState) => state.accountReport?.generalLedger?.data;
export const glLoading = (state: RootState) => state.accountReport?.generalLedger?.isLoading;
export const glRecords = (state: RootState) => state.accountReport?.generalLedger?.totalRecords;

// Trial Balance
export const tbData = (state: RootState) => state.accountReport?.trialBalance?.data;
export const tbLoading = (state: RootState) => state.accountReport?.trialBalance?.isLoading;
export const tbRecords = (state: RootState) => state.accountReport?.trialBalance?.totalRecords;

// Balance Sheet
export const bsData = (state: RootState) => state.accountReport?.balanceSheet?.data;
export const bsLoading = (state: RootState) => state.accountReport?.balanceSheet?.isLoading;
export const bsRecords = (state: RootState) => state.accountReport?.balanceSheet?.totalRecords;

// Profit & Loss
export const plData = (state: RootState) => state.accountReport?.profitLoss?.data;
export const plLoading = (state: RootState) => state.accountReport?.profitLoss?.isLoading;
export const plRecords = (state: RootState) => state.accountReport?.profitLoss?.totalRecords;

// Accounts Receivable
export const arData = (state: RootState) => state.accountReport?.accountsReceivable?.data;
export const arLoading = (state: RootState) => state.accountReport?.accountsReceivable?.isLoading;
export const arRecords = (state: RootState) => state.accountReport?.accountsReceivable?.totalRecords;

// Accounts Payable
export const apData = (state: RootState) => state.accountReport?.accountsPayable?.data;
export const apLoading = (state: RootState) => state.accountReport?.accountsPayable?.isLoading;
export const apRecords = (state: RootState) => state.accountReport?.accountsPayable?.totalRecords;

// Cash/Bank Book
export const cbbData = (state: RootState) => state.accountReport?.cashBankBook?.data;
export const cbbLoading = (state: RootState) => state.accountReport?.cashBankBook?.isLoading;
export const cbbRecords = (state: RootState) => state.accountReport?.cashBankBook?.totalRecords;

// Customer Ledger
export const clData = (state: RootState) => state.accountReport?.customerLedger?.data;
export const clLoading = (state: RootState) => state.accountReport?.customerLedger?.isLoading;
export const clRecords = (state: RootState) => state.accountReport?.customerLedger?.totalRecords;

// Capital Ledger
export const caplData = (state: RootState) => state.accountReport?.capitalLedger?.data;
export const caplLoading = (state: RootState) => state.accountReport?.capitalLedger?.isLoading;
export const caplRecords = (state: RootState) => state.accountReport?.capitalLedger?.totalRecords;

// Customer Outstanding
export const coData = (state: RootState) => state.accountReport?.customerOutstanding?.data;
export const coLoading = (state: RootState) => state.accountReport?.customerOutstanding?.isLoading;
export const coRecords = (state: RootState) => state.accountReport?.customerOutstanding?.totalRecords;

// Vendor Outstanding
export const voData = (state: RootState) => state.accountReport?.vendorOutstanding?.data;
export const voLoading = (state: RootState) => state.accountReport?.vendorOutstanding?.isLoading;
export const voRecords = (state: RootState) => state.accountReport?.vendorOutstanding?.totalRecords;
