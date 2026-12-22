import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { extraReducer } from '@/src/services';
import { fulfilledState } from '@constants/common-constants';
import { RootState } from '@store';
import {
    getMslStatusApi,
    getMslPaginatedApi,
    getMslByIdApi,
    createMslApi,
    updateMslApi,
    updateMslStatusApi,
    deleteMslApi,
    generateReorderFromMslApi,
    searchVariantForMslApi,
} from './mslService';

// ── Async Thunks ─────────────────────────────────────────────────────────────

export const getMslStatus = createAsyncThunk(
    'msl/get-status',
    async (_, { rejectWithValue }) => {
        try {
            return await getMslStatusApi();
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Error fetching MSL statuses');
        }
    }
);

export const getMslPaginated = createAsyncThunk(
    'msl/get-paginated',
    async (data: any, { rejectWithValue }) => {
        try {
            return await getMslPaginatedApi(data);
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Error fetching MSL list');
        }
    }
);

export const getMslById = createAsyncThunk(
    'msl/get-by-id',
    async (msl_id: string | number, { rejectWithValue }) => {
        try {
            return await getMslByIdApi(msl_id);
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Error fetching MSL');
        }
    }
);

export const createMsl = createAsyncThunk(
    'msl/create',
    async (data: any, { rejectWithValue }) => {
        try {
            return await createMslApi(data);
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Error creating MSL');
        }
    }
);

export const updateMsl = createAsyncThunk(
    'msl/update',
    async ({ msl_id, data }: { msl_id: string | number; data: any }, { rejectWithValue }) => {
        try {
            return await updateMslApi(msl_id, data);
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Error updating MSL');
        }
    }
);

export const updateMslStatusThunk = createAsyncThunk(
    'msl/update-status',
    async ({ msl_id, msl_status_id }: { msl_id: string | number; msl_status_id: number }, { rejectWithValue }) => {
        try {
            return await updateMslStatusApi(msl_id, msl_status_id);
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Error updating MSL status');
        }
    }
);

export const deleteMsl = createAsyncThunk(
    'msl/delete',
    async (msl_id: string | number, { rejectWithValue }) => {
        try {
            return await deleteMslApi(msl_id);
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Error deleting MSL');
        }
    }
);

export const generateReorderFromMsl = createAsyncThunk(
    'msl/generate-reorder',
    async ({ msl_id, po_status_name }: { msl_id: string | number; po_status_name?: string }, { rejectWithValue }) => {
        try {
            return await generateReorderFromMslApi(msl_id, po_status_name);
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Error generating PO from MSL');
        }
    }
);

export const searchVariantForMsl = createAsyncThunk(
    'msl/search-variant',
    async (data: { searchValue: string; store_id: string | number; zeroStock?: boolean; stock_mode?: number }, { rejectWithValue }) => {
        try {
            return await searchVariantForMslApi(data);
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Error searching variants');
        }
    }
);

// ── Slice ─────────────────────────────────────────────────────────────────────

interface MslState {
    msl_status: { data: any[]; isLoading: boolean };
    msl_paginated: { data: any[]; isLoading: boolean; totalRecords: number; totalPages: number; currentPage: number };
    msl_single: { data: any | null; isLoading: boolean };
    msl_variant_search: { data: any[]; isLoading: boolean };
}

const initialState: MslState = {
    msl_status: { data: [], isLoading: false },
    msl_paginated: { data: [], isLoading: false, totalRecords: 0, totalPages: 0, currentPage: 1 },
    msl_single: { data: null, isLoading: false },
    msl_variant_search: { data: [], isLoading: false },
};

const mslSlice = createSlice({
    name: 'msl',
    initialState,
    reducers: {
        clearMslSingle: (state) => {
            state.msl_single.data = null;
        },
        clearMslVariantSearch: (state) => {
            state.msl_variant_search.data = [];
        },
    },
    extraReducers: (builder) => {
        extraReducer(getMslStatus, 'msl_status', fulfilledState[1])(builder);
        extraReducer(getMslPaginated, 'msl_paginated', fulfilledState[2])(builder);
        extraReducer(searchVariantForMsl, 'msl_variant_search', fulfilledState[1])(builder);

        // getMslById — manual handling for single record
        builder
            .addCase(getMslById.pending, (state) => {
                state.msl_single.isLoading = true;
            })
            .addCase(getMslById.fulfilled, (state, action) => {
                state.msl_single.isLoading = false;
                state.msl_single.data =
                    action.payload?.data?.data ||
                    action.payload?.data ||
                    action.payload;
            })
            .addCase(getMslById.rejected, (state) => {
                state.msl_single.isLoading = false;
            });

        // Fire-and-forget thunks (no state update needed)
        extraReducer(createMsl, null, null)(builder);
        extraReducer(updateMsl, null, null)(builder);
        extraReducer(updateMslStatusThunk, null, null)(builder);
        extraReducer(deleteMsl, null, null)(builder);
        extraReducer(generateReorderFromMsl, null, null)(builder);
    },
});

// ── Selectors ─────────────────────────────────────────────────────────────────

export const select_msl_status = (state: RootState) => (state as any).msl?.msl_status?.data;
export const select_msl_paginated = (state: RootState) => (state as any).msl?.msl_paginated?.data;
export const select_msl_pagi_records = (state: RootState) => (state as any).msl?.msl_paginated?.totalRecords;
export const select_msl_pagi_loading = (state: RootState) => (state as any).msl?.msl_paginated?.isLoading;

export const select_msl_single = (state: RootState) => (state as any).msl?.msl_single?.data;
export const select_msl_single_loading = (state: RootState) => (state as any).msl?.msl_single?.isLoading;

export const select_msl_variant_search = (state: RootState) => (state as any).msl?.msl_variant_search?.data;
export const select_msl_variant_search_loading = (state: RootState) => (state as any).msl?.msl_variant_search?.isLoading;

export const { clearMslSingle, clearMslVariantSearch } = mslSlice.actions;
export default mslSlice.reducer;
