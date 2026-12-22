import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
    getCommissionPersonsPagi,
    getActiveCommissionPersonsAPI,
    createCommissionPersonAPI,
    updateCommissionPersonAPI,
    deleteCommissionPersonAPI,
    getCommissionPersonByIdAPI,
    getCommissionPersonReportListAPI,
    getCommissionPersonReportSummaryAPI,
    getCommissionPersonReportHistoryAPI,
} from "./commissionPersonService";
import { extraReducer } from "@/src/services";
import { fulfilledState } from "@/src/constants/common-constants";
import { RootState } from "@/src/store";

// ── Thunks ────────────────────────────────────────────────────────────────────
export const getCommissionPersonsPagination = createAsyncThunk(
    "commissionPerson/getList",
    async (data: any, { rejectWithValue }) => {
        try {
            return await getCommissionPersonsPagi(data);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to load commission persons");
        }
    }
);

export const getActiveCommissionPersons = createAsyncThunk(
    "commissionPerson/getActive",
    async (company_id: string | number | undefined, { rejectWithValue }) => {
        try {
            return await getActiveCommissionPersonsAPI(company_id);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to load active agents");
        }
    }
);

export const createCommissionPerson = createAsyncThunk(
    "commissionPerson/create",
    async (data: any, { rejectWithValue }) => {
        try {
            return await createCommissionPersonAPI(data);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to create commission agent");
        }
    }
);

export const updateCommissionPerson = createAsyncThunk(
    "commissionPerson/update",
    async ({ id, data }: { id: string | number; data: any }, { rejectWithValue }) => {
        try {
            return await updateCommissionPersonAPI(id, data);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to update commission agent");
        }
    }
);

export const deleteCommissionPersonById = createAsyncThunk(
    "commissionPerson/delete",
    async (id: string | number, { rejectWithValue }) => {
        try {
            return await deleteCommissionPersonAPI(id);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to delete commission agent");
        }
    }
);

export const getCommissionPersonById = createAsyncThunk(
    "commissionPerson/getById",
    async (id: string | number, { rejectWithValue }) => {
        try {
            return await getCommissionPersonByIdAPI(id);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to load agent details");
        }
    }
);

export const getCommissionPersonReportList = createAsyncThunk(
    "commissionPerson/reportList",
    async (data: any, { rejectWithValue }) => {
        try {
            return await getCommissionPersonReportListAPI(data);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to load report");
        }
    }
);

export const getCommissionPersonReportSummary = createAsyncThunk(
    "commissionPerson/reportSummary",
    async (data: any, { rejectWithValue }) => {
        try {
            return await getCommissionPersonReportSummaryAPI(data);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to load summary");
        }
    }
);

export const getCommissionPersonReportHistory = createAsyncThunk(
    "commissionPerson/reportHistory",
    async (data: any, { rejectWithValue }) => {
        try {
            return await getCommissionPersonReportHistoryAPI(data);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to load history");
        }
    }
);

// ── Slice ─────────────────────────────────────────────────────────────────────
const initialState = {
    commissionPersonsPagi: { isLoading: false, data: [] as any[], totalRecords: 0 },
    activeCommissionPersons: { isLoading: false, data: [] as any[] },
    singleCommissionPerson: { isLoading: false, data: null as any },
    commissionPersonReport: { isLoading: false, data: [] as any[], totalRecords: 0 },
};

const commissionPersonSlice = createSlice({
    name: "commissionPerson",
    initialState,
    reducers: {
        clearSingleCommissionPerson: (state) => {
            state.singleCommissionPerson.data = null;
        },
    },
    extraReducers: (builder) => {
        // getCommissionPersonsPagination
        builder
            .addCase(getCommissionPersonsPagination.pending, (state) => { state.commissionPersonsPagi.isLoading = true; })
            .addCase(getCommissionPersonsPagination.fulfilled, (state, action) => {
                state.commissionPersonsPagi.isLoading = false;
                const payload = action.payload;
                state.commissionPersonsPagi.data = payload?.data?.data || payload?.data || [];
                state.commissionPersonsPagi.totalRecords = payload?.data?.totalRecords || payload?.totalRecords || 0;
            })
            .addCase(getCommissionPersonsPagination.rejected, (state) => { state.commissionPersonsPagi.isLoading = false; });

        // getActiveCommissionPersons
        builder
            .addCase(getActiveCommissionPersons.pending, (state) => { state.activeCommissionPersons.isLoading = true; })
            .addCase(getActiveCommissionPersons.fulfilled, (state, action) => {
                state.activeCommissionPersons.isLoading = false;
                state.activeCommissionPersons.data = action.payload?.data || [];
            })
            .addCase(getActiveCommissionPersons.rejected, (state) => { state.activeCommissionPersons.isLoading = false; });

        // getCommissionPersonById
        builder
            .addCase(getCommissionPersonById.pending, (state) => { state.singleCommissionPerson.isLoading = true; })
            .addCase(getCommissionPersonById.fulfilled, (state, action) => {
                state.singleCommissionPerson.isLoading = false;
                state.singleCommissionPerson.data = action.payload?.data || null;
            })
            .addCase(getCommissionPersonById.rejected, (state) => { state.singleCommissionPerson.isLoading = false; });

        // getCommissionPersonReportList
        builder
            .addCase(getCommissionPersonReportList.pending, (state) => { state.commissionPersonReport.isLoading = true; })
            .addCase(getCommissionPersonReportList.fulfilled, (state, action) => {
                state.commissionPersonReport.isLoading = false;
                const payload = action.payload;
                state.commissionPersonReport.data = payload?.data?.data || payload?.data || [];
                state.commissionPersonReport.totalRecords = payload?.data?.totalRecords || payload?.totalRecords || 0;
            })
            .addCase(getCommissionPersonReportList.rejected, (state) => { state.commissionPersonReport.isLoading = false; });
    },
});

export const { clearSingleCommissionPerson } = commissionPersonSlice.actions;

// ── Selectors ─────────────────────────────────────────────────────────────────
export const selectCommissionPersonsPagi = (state: RootState) => (state as any).commissionPerson.commissionPersonsPagi.data;
export const selectCommissionPersonsPagiLoading = (state: RootState) => (state as any).commissionPerson.commissionPersonsPagi.isLoading;
export const selectCommissionPersonsPagiRecords = (state: RootState) => (state as any).commissionPerson.commissionPersonsPagi.totalRecords;
export const selectActiveCommissionPersons = (state: RootState) => (state as any).commissionPerson.activeCommissionPersons.data;
export const selectActiveCommissionPersonsLoading = (state: RootState) => (state as any).commissionPerson.activeCommissionPersons.isLoading;
export const selectSingleCommissionPerson = (state: RootState) => (state as any).commissionPerson.singleCommissionPerson.data;
export const selectSingleCommissionPersonLoading = (state: RootState) => (state as any).commissionPerson.singleCommissionPerson.isLoading;
export const selectCommissionPersonReport = (state: RootState) => (state as any).commissionPerson.commissionPersonReport.data;
export const selectCommissionPersonReportLoading = (state: RootState) => (state as any).commissionPerson.commissionPersonReport.isLoading;
export const selectCommissionPersonReportRecords = (state: RootState) => (state as any).commissionPerson.commissionPersonReport.totalRecords;

export default commissionPersonSlice.reducer;
