import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "@store";
import { getStorageUsageAPI } from "./StorageUsageService";

// ─── Thunks ───────────────────────────────────────────────────────────────────

export const fetchStorageUsageStats = createAsyncThunk(
    "storageUsage/fetchStorageUsageStats",
    async (_, { rejectWithValue }) => {
        try {
            return await getStorageUsageAPI();
        } catch (error: any) {
            return rejectWithValue(error.message || "Error fetching storage usage stats");
        }
    }
);

// ─── State ────────────────────────────────────────────────────────────────────

interface StorageUsageState {
    stats: {
        isLoading: boolean;
        totalSize: number;
        totalFiles: number;
        details: any[];
        error: string | null;
    };
}

const initialState: StorageUsageState = {
    stats: {
        isLoading: false,
        totalSize: 0,
        totalFiles: 0,
        details: [],
        error: null,
    },
};

// ─── Slice ────────────────────────────────────────────────────────────────────

const storageUsageSlice = createSlice({
    name: "storageUsage",
    initialState,
    reducers: {
        clearStorageUsageState: (state) => {
            state.stats = initialState.stats;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchStorageUsageStats.pending, (state) => {
                state.stats.isLoading = true;
                state.stats.error = null;
            })
            .addCase(fetchStorageUsageStats.fulfilled, (state, action) => {
                state.stats.isLoading = false;
                // Backend wraps data in successResponseWithData → axios response.data gives us
                // { status, message, data: { totalSize, totalFiles, details } }
                // StorageUsageService returns response.data, so payload = { status, message, data: {...} }
                const payloadData = (action.payload as any)?.data || {};
                state.stats.totalSize = payloadData.totalSize || 0;
                state.stats.totalFiles = payloadData.totalFiles || 0;
                state.stats.details = payloadData.details || [];
            })
            .addCase(fetchStorageUsageStats.rejected, (state, action) => {
                state.stats.isLoading = false;
                state.stats.error = (action.payload as string) || action.error?.message || "Something went wrong";
            });
    },
});

export const { clearStorageUsageState } = storageUsageSlice.actions;

// ─── Selectors ────────────────────────────────────────────────────────────────

export const selectStorageUsageStats = (state: RootState) =>
    (state as any).storageUsage?.stats;

export const selectStorageUsageLoading = (state: RootState) =>
    (state as any).storageUsage?.stats?.isLoading;

export const selectStorageUsageTotalSize = (state: RootState) =>
    (state as any).storageUsage?.stats?.totalSize || 0;

export const selectStorageUsageTotalFiles = (state: RootState) =>
    (state as any).storageUsage?.stats?.totalFiles || 0;

export const selectStorageUsageDetails = (state: RootState) =>
    (state as any).storageUsage?.stats?.details || [];

export default storageUsageSlice.reducer;
