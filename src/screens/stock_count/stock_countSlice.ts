import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { extraReducer } from "@/src/services";
import { getStockCounting, deleteStockCounting, singleStockCounting, upsertStockCountingItems, deleteStockCountingItemByIdAPI, finalizeStockCounting, createStockCountOneShotService, getSCStatus, getSCActivityAPIPagi, getAllStockCountingService } from "./stock_countService";
import { fulfilledState } from "@/src/constants/common-constants";
import { RootState } from "@/src/store";

export const activityPagi = createAsyncThunk(
    "stock_counting/get-Activity-list-pagi",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getSCActivityAPIPagi(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From activityPagi slice"
            );
        }
    }
);

export const getAllSCPaginated = createAsyncThunk(
    "stock_counting/get-stock-counting-list",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getStockCounting(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From getAllSCPaginated slice"
            );
        }
    }
);

export const getAllStockCounting = createAsyncThunk(
    "stock_counting/get-all-stock-counting-list",
    async (_, { rejectWithValue }) => {
        try {
            let res = await getAllStockCountingService();
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From getAllStockCounting slice"
            );
        }
    }
);

export const createStockCountOneShot = createAsyncThunk(
    "stock_counting/create-stock-count-one-shot",
    async ({ data }: any, { rejectWithValue }) => {
        try {
            let res = await createStockCountOneShotService(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From createStockCountOneShot slice"
            );
        }
    }
);

export const deleteStockCountingbyID = createAsyncThunk(
    "stock_counting/delete-stock-counting",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await deleteStockCounting(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From deleteStockCountingbyID slice"
            );
        }
    }
);

export const getSingleStockCounting = createAsyncThunk(
    "stock_counting/get-single-stock-counting",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await singleStockCounting(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From getSingleStockCounting slice"
            );
        }
    }
);

export const upsertStockCountingItem = createAsyncThunk(
    "stock_counting/upsert-stock-counting-items",
    async ({ data, id }: any, { rejectWithValue }) => {
        try {
            let res = await upsertStockCountingItems(id, data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From upsertStockCountingItem slice"
            );
        }
    }
)

export const deleteStockCountingItemById = createAsyncThunk(
    "stock_counting/delete-stock-counting-item-by-id",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await deleteStockCountingItemByIdAPI(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From deleteStockCountingItemById slice"
            );
        }
    }
);

export const FinalizeStockCounting = createAsyncThunk(
    "stock_counting/finalize-stock-counting",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await finalizeStockCounting(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From FinalizeStockCounting slice"
            );
        }
    }
);

export const getStockCountStatus = createAsyncThunk(
    "stock_counting/get-stock-count-status",
    async (_, { rejectWithValue }) => {
        try {
            let res = await getSCStatus();
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From getStockCountStatus slice"
            );
        }
    }
);

interface StockCountingState {
    stock_countings: { isLoading: boolean; data: any[]; totalRecords: number };
    all_stock_countings: { isLoading: boolean; data: any[] };
    single_stock_counting: { isLoading: boolean; data: any };
    stock_counting_item: { isLoading: boolean; data: any[] };
    stock_count_activity_pagi: { isLoading: boolean; data: any[]; totalRecords: number; totalPages: number; currentPage: number };
    sc_status: { isLoading: boolean; data: any[] };
}

const initialValue: StockCountingState = {
    stock_countings: { isLoading: false, data: [], totalRecords: 0 },
    all_stock_countings: { isLoading: false, data: [] },
    single_stock_counting: { isLoading: false, data: {} },
    stock_counting_item: { isLoading: false, data: [] },
    stock_count_activity_pagi: { isLoading: false, data: [], totalRecords: 0, totalPages: 0, currentPage: 0 },
    sc_status: { isLoading: false, data: [] }
};

const stock_counting_slice = createSlice({
    name: "stock_counting",
    initialState: initialValue,
    reducers: {
        RemoveScItemsAfterGet: (state) => {
            state.stock_counting_item.data = [];
        },
        clearStockCountingData: (state) => {
            state.single_stock_counting.data = {};
            state.stock_counting_item.data = [];
        }
    },
    extraReducers: (builder) => {
        extraReducer(getAllSCPaginated, "stock_countings", fulfilledState[2])(builder),
            extraReducer(getAllStockCounting, "all_stock_countings", fulfilledState[1])(builder),
            extraReducer(deleteStockCountingbyID, null, null)(builder),
            extraReducer(getSingleStockCounting, "single_stock_counting", fulfilledState[1])(builder),
            extraReducer(upsertStockCountingItem, null, null)(builder),
            extraReducer(deleteStockCountingItemById, null, null)(builder),
            extraReducer(FinalizeStockCounting, null, null)(builder),
            extraReducer(activityPagi, "stock_count_activity_pagi", fulfilledState[2])(builder),
            extraReducer(getStockCountStatus, "sc_status", fulfilledState[1])(builder)
    },
});

export const stock_countings = (state: RootState) => state.stock_counting?.stock_countings?.data;
export const stock_countings_records = (state: RootState) => state.stock_counting?.stock_countings?.totalRecords;
export const stock_countings_loading = (state: RootState) => state.stock_counting?.stock_countings?.isLoading;

export const single_stock_counting = (state: RootState) => state.stock_counting?.single_stock_counting?.data;
export const single_stock_counting_loading = (state: RootState) => state.stock_counting?.single_stock_counting?.isLoading;

export const all_stock_countings = (state: RootState) => state.stock_counting?.all_stock_countings?.data;
export const all_stock_countings_loading = (state: RootState) => state.stock_counting?.all_stock_countings?.isLoading;

export const stock_count_status = (state: RootState) => state.stock_counting?.sc_status?.data;
export const stock_count_status_loading = (state: RootState) => state.stock_counting?.sc_status?.isLoading;

export const sc_activity_pagi_loading = (state: RootState) => state.stock_counting?.stock_count_activity_pagi?.isLoading;
export const sc_activity_pagi = (state: RootState) => state.stock_counting?.stock_count_activity_pagi?.data;
export const sc_activity_pagi_currentPage = (state: RootState) => state.stock_counting?.stock_count_activity_pagi?.currentPage;
export const sc_activity_pagi_totalPages = (state: RootState) => state.stock_counting?.stock_count_activity_pagi?.totalPages;
export const sc_activity_pagi_records = (state: RootState) => state.stock_counting?.stock_count_activity_pagi?.totalRecords;

export const { RemoveScItemsAfterGet, clearStockCountingData } = stock_counting_slice.actions;

export default stock_counting_slice.reducer;
