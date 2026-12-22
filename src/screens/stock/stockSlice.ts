import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
    getStock,
    getStoreStockAPI,
    getSkuByMSIds,
    getPaginatedStockDetailsByMasterStockId,
    saveProductLocation,
    getLocationSummaryService,
    getStockByLocationIdService
} from "../../services/stockService";
import extraReducer from "@services/extraReducer";
import { fulfilledState } from "@constants/common-constants";
import { RootState } from "@store";
import { generateBarcodeSvg } from "@/src/utils/barcodeUtils";

export const getAllStocks = createAsyncThunk(
    "stock/get-all-stocks",
    async (data: any, thunkAPI) => {
        try {
            let res = await getStock(data);
            return res;
        } catch (error: any) {
            return thunkAPI.rejectWithValue(error.message || "Error fetching stock list");
        }
    }
);

export const getStoreStock = createAsyncThunk(
    "stock/get-store-stock",
    async (data: { variant_id: string; vendor_id: string }, thunkAPI) => {
        try {
            let res = await getStoreStockAPI(data);
            return res;
        } catch (error: any) {
            return thunkAPI.rejectWithValue(error.message || "Error fetching store stock");
        }
    }
);

export const getSkuByMSIdsThunk = createAsyncThunk(
    "stock/get-sku-by-ids",
    async (ids: any[], thunkAPI) => {
        try {
            let res: any = await getSkuByMSIds(ids);
            const processedData = res?.data?.map((item: any) => {
                if (item.store_stock_sku && item.master_stock_id) {
                    try {
                        let text = item.store_stock_sku;
                        let canvas = generateBarcodeSvg(text, {
                            format: 'CODE128',
                            width: 2,
                            height: 50,
                            displayValue: false,
                            margin: 5,
                        });
                        item.barcodeSvg = canvas;
                    } catch (error: any) {
                        item.barcodeSvg = null;
                    }
                } else {
                    item.barcodeSvg = null;
                }
                return item;
            });

            return processedData;
        } catch (error: any) {
            return thunkAPI.rejectWithValue(error.message || "Error fetching SKUs");
        }
    }
);

export const getStockDetailsByMasterStockId = createAsyncThunk(
    "stock/get-paginated-stock-details",
    async (data: any, thunkAPI) => {
        try {
            let res = await getPaginatedStockDetailsByMasterStockId(data);
            return res;
        } catch (error: any) {
            return thunkAPI.rejectWithValue(error.message || "Error fetching stock details");
        }
    }
);

export const saveProductLocationThunk = createAsyncThunk(
    "stock/save-product-location",
    async (data: any, thunkAPI) => {
        try {
            let res = await saveProductLocation(data);
            return res;
        } catch (error: any) {
            return thunkAPI.rejectWithValue(error.message || "Error saving product location");
        }
    }
);

export const getLocationSummary = createAsyncThunk(
    "stock/get-location-summary",
    async (data: any, thunkAPI) => {
        try {
            let res = await getLocationSummaryService(data);
            return res;
        } catch (error: any) {
            return thunkAPI.rejectWithValue(error.message || "Error fetching location summary");
        }
    }
);

export const getStockByLocationId = createAsyncThunk(
    "stock/get-stock-by-location",
    async (location_id: string, thunkAPI) => {
        try {
            let res = await getStockByLocationIdService(location_id);
            return res;
        } catch (error: any) {
            return thunkAPI.rejectWithValue(error.message || "Error fetching stock by location");
        }
    }
);

interface StockState {
    stocks: { isLoading: boolean; data: any[]; totalRecords: number };
    stock: { isLoading: boolean; data: any; totalRecords: number };
    stockLocations: { isLoading: boolean; data: any[]; totalRecords: number };
    locationStockData: { isLoading: boolean; data: any };
}

const initialState: StockState = {
    stocks: { isLoading: false, data: [], totalRecords: 0 },
    stock: { isLoading: false, data: {}, totalRecords: 0 },
    stockLocations: { isLoading: false, data: [], totalRecords: 0 },
    locationStockData: { isLoading: false, data: {} }
};

const stockSlice = createSlice({
    name: "stock",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        extraReducer(getAllStocks, "stocks", fulfilledState[2])(builder);
        extraReducer(saveProductLocationThunk, null, null)(builder);
        extraReducer(getStockDetailsByMasterStockId, "stock", fulfilledState[2])(builder);
        extraReducer(getLocationSummary, "stockLocations", fulfilledState[2])(builder);
        extraReducer(getStockByLocationId, "locationStockData", fulfilledState[1])(builder);
        extraReducer(getStoreStock, "stock", fulfilledState[1])(builder);
    },
});

export const stocksList = (state: RootState) => state.stock.stocks.data;
export const stocksRecords = (state: RootState) => state.stock.stocks.totalRecords;
export const stocksLoading = (state: RootState) => state.stock.stocks.isLoading;
export const stockDetails = (state: RootState) => state.stock.stock.data;
export const stockLoading = (state: RootState) => state.stock.stock.isLoading;
export const locationSummary = (state: RootState) => state.stock.stockLocations.data;
export const locationRecords = (state: RootState) => state.stock.stockLocations.totalRecords;
export const locationSummaryLoading = (state: RootState) => state.stock.stockLocations.isLoading;
export const locationStockData = (state: RootState) => state.stock.locationStockData.data;
export const locationStockLoading = (state: RootState) => state.stock.locationStockData.isLoading;

export default stockSlice.reducer;
