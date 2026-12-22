import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import {
    getDashboardCards,
    getDashboardStock as getDashboardStockAPI,
    getCashBankAPI,
    getTopFiveSalesProductsService,
    getTopFivePurchaseProductsService,
    getCompanies as getCompaniesAPI,
    getPriceWarningsService
} from "./dashboardService";
import extraReducer from "@services/extraReducer";
import { fulfilledState } from "@constants/common-constants";
import { RootState } from "@store";

export const fetchDashboardMetrics = createAsyncThunk(
    "dashboard/get-dashboard-card",
    async (data: any, thunkAPI) => {
        try {
            return await getDashboardCards(data);
        } catch (error: any) {
            return thunkAPI.rejectWithValue(error.message || "Error From GetDashboardCardData");
        }
    }
);

export const fetchDashboardStock = createAsyncThunk(
    "dashboard/get-dashboard-stock",
    async (data: any, thunkAPI) => {
        try {
            return await getDashboardStockAPI(data);
        } catch (error: any) {
            return thunkAPI.rejectWithValue(error.message || "Error From GetDashboardStock");
        }
    }
);

export const fetchCashBank = createAsyncThunk(
    "dashboard/get-dashboard-CashBank",
    async (id: number, thunkAPI) => {
        try {
            return await getCashBankAPI(id);
        } catch (error: any) {
            return thunkAPI.rejectWithValue(error.message || "Error From getCashBank");
        }
    }
);

export const fetchTopSales = createAsyncThunk(
    "dashboard/get-top-five-sales-products",
    async (data: any, thunkAPI) => {
        try {
            return await getTopFiveSalesProductsService(data);
        } catch (error: any) {
            return thunkAPI.rejectWithValue(error.message || "Error From getTopFiveSalesProducts");
        }
    }
);

export const fetchTopPurchases = createAsyncThunk(
    "dashboard/get-top-five-purchase-products",
    async (data: any, thunkAPI) => {
        try {
            return await getTopFivePurchaseProductsService(data);
        } catch (error: any) {
            return thunkAPI.rejectWithValue(error.message || "Error From getTopFivePurchaseProducts");
        }
    }
);

export const fetchCompanies = createAsyncThunk(
    "dashboard/fetchCompanies",
    async (_, thunkAPI) => {
        try {
            return await getCompaniesAPI();
        } catch (error: any) {
            return thunkAPI.rejectWithValue(error.message || "Error From fetchCompanies");
        }
    }
);

export const fetchPriceWarnings = createAsyncThunk(
    "dashboard/fetchPriceWarnings",
    async (data: any, thunkAPI) => {
        try {
            return await getPriceWarningsService(data);
        } catch (error: any) {
            return thunkAPI.rejectWithValue(error.message || "Error From fetchPriceWarnings");
        }
    }
);

interface DashboardState {
    needsRefresh: boolean;
    metrics: { isLoading: boolean; data: any };
    cashBank: { isLoading: boolean; data: any };
    stock: { isLoading: boolean; data: any[]; totalRecords: number; globalLowStockCount: number; globalZeroStockCount: string };
    topSales: { isLoading: boolean; data: any[]; totalRecords: number };
    topPurchases: { isLoading: boolean; data: any[]; totalRecords: number };
    companies: { isLoading: boolean; data: any[] };
    priceWarnings: { isLoading: boolean; data: any[]; totalRecords: number };
}

const initialState: DashboardState = {
    needsRefresh: false,
    metrics: { isLoading: false, data: null },
    cashBank: { isLoading: false, data: {} },
    stock: { isLoading: false, data: [], totalRecords: 0, globalLowStockCount: 0, globalZeroStockCount: "0" },
    topSales: { isLoading: false, data: [], totalRecords: 0 },
    topPurchases: { isLoading: false, data: [], totalRecords: 0 },
    companies: { isLoading: false, data: [] },
    priceWarnings: { isLoading: false, data: [], totalRecords: 0 },
};

const dashboardSlice = createSlice({
    name: "dashboard",
    initialState,
    reducers: {
        setDashboardNeedsRefresh: (state, action: PayloadAction<boolean>) => {
            state.needsRefresh = action.payload;
        },
    },
    extraReducers: (builder) => {
        extraReducer(fetchDashboardMetrics, "metrics", fulfilledState[1])(builder);
        extraReducer(fetchDashboardStock, "stock", fulfilledState[2])(builder);
        extraReducer(fetchTopSales, "topSales", fulfilledState[2])(builder);
        extraReducer(fetchTopPurchases, "topPurchases", fulfilledState[2])(builder);
        extraReducer(fetchCashBank, "cashBank", fulfilledState[1])(builder);
        extraReducer(fetchCompanies, "companies", fulfilledState[1])(builder);
        extraReducer(fetchPriceWarnings, "priceWarnings", fulfilledState[2])(builder);
    },
});

export const selectNeedsRefresh = (state: RootState) => state.dashboard.needsRefresh;
export const dashboardMetrics = (state: RootState) => state.dashboard.metrics.data;
export const dashboardMetricsLoading = (state: RootState) => state.dashboard.metrics.isLoading;

export const stockDataList = (state: RootState) => state.dashboard.stock.data;
export const stockRecords = (state: RootState) => state.dashboard.stock.totalRecords;
export const stockLowCount = (state: RootState) => state.dashboard.stock.globalLowStockCount;
export const stockZeroCount = (state: RootState) => state.dashboard.stock.globalZeroStockCount;
export const stockLoading = (state: RootState) => state.dashboard.stock.isLoading;

export const topSalesData = (state: RootState) => state.dashboard.topSales.data;
export const topSalesLoading = (state: RootState) => state.dashboard.topSales.isLoading;
export const topSalesRecords = (state: RootState) => state.dashboard.topSales.totalRecords;

export const topPurchasesData = (state: RootState) => state.dashboard.topPurchases.data;
export const topPurchasesLoading = (state: RootState) => state.dashboard.topPurchases.isLoading;
export const topPurchasesRecords = (state: RootState) => state.dashboard.topPurchases.totalRecords;

export const cashBankData = (state: RootState) => state.dashboard.cashBank.data;
export const cashBankLoading = (state: RootState) => state.dashboard.cashBank.isLoading;

export const companiesList = (state: RootState) => state.dashboard.companies.data;

export const selectPriceWarningsData = (state: RootState) => state.dashboard.priceWarnings.data;
export const selectPriceWarningsLoading = (state: RootState) => state.dashboard.priceWarnings.isLoading;
export const selectPriceWarningsRecords = (state: RootState) => state.dashboard.priceWarnings.totalRecords;

export const { setDashboardNeedsRefresh } = dashboardSlice.actions;

export default dashboardSlice.reducer;