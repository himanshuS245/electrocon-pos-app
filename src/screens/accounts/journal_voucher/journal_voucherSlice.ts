import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { createJournalVoucher, getJournalVoucherActivity, getJournalVoucherAPI, getJournalVoucherDetails, getJournalVoucherListAPI, getJournalVoucherSODetails, getJVStatus, updateJournalVoucherDetails, updateJournalVoucherStatus } from "./journal_voucherService";
import { extraReducer } from "@/src/services";
import { fulfilledState } from "@/src/constants/common-constants";
import { RootState } from "@/src/store";

export const GetAllJournalVoucher = createAsyncThunk(
    "journal/get-all",
    async (_, { rejectWithValue }) => {
        try {
            let res = await getJournalVoucherAPI();
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetAllJournalVoucher slice"
            );
        }
    }
);

export const GetAllJournalVoucherList = createAsyncThunk(
    "journal/get-all-jv-list",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getJournalVoucherListAPI(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetAllJournalVoucherList slice"
            );
        }
    }
);

export const CreateJournalVoucher = createAsyncThunk(
    "journal/create-jv",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await createJournalVoucher(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From CreateJournalVoucher slice"
            );
        }
    }
);

export const GetJournalVoucherDetails = createAsyncThunk(
    "journal/get-jv-details",
    async (id: number | string, { rejectWithValue }) => {
        try {
            let res = await getJournalVoucherDetails(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetJournalVoucherDetails slice"
            );
        }
    }
);

export const GetJournalVoucherSODetails = createAsyncThunk(
    "journal/get-jv-so-details",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getJournalVoucherSODetails(data.type, data.id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetJournalVoucherDetails slice"
            );
        }
    }
);

export const JournalVoucherActivity = createAsyncThunk(
    "journal/get-jv-activity",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getJournalVoucherActivity(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From JournalVoucherActivity slice"
            );
        }
    }
);

export const GetJVStatus = createAsyncThunk(
    "journal/get-jv-status",
    async (_, { rejectWithValue }) => {
        try {
            let res = await getJVStatus();
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetJVStatus slice"
            );
        }
    }
);

export const UpdateJournalVoucherStatus = createAsyncThunk(
    "journal/update-jv-status",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await updateJournalVoucherStatus(data.id, data.status_id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From UpdateJournalVoucherStatus slice"
            );
        }
    }
);

export const UpdateJournalVoucherDetails = createAsyncThunk(
    "journal/update-jv-details",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await updateJournalVoucherDetails(data.id, data.data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From UpdateJournalVoucherDetails slice"
            );
        }
    }
);

interface JournalState {
    journal: { isLoading: boolean; data: any };
    journals: { isLoading: boolean; data: any[]; totalRecords: number };
    activity: { isLoading: boolean; data: any[]; totalRecords: number; totalPages: number; currentPage: number };
    status: { isLoading: boolean; data: any[] };
}

const initialValue: JournalState = {
    journal: { isLoading: false, data: {} },
    journals: { isLoading: false, data: [], totalRecords: 0 },
    activity: { isLoading: false, data: [], totalRecords: 0, totalPages: 0, currentPage: 0 },
    status: { isLoading: false, data: [] }
};

const JournalVoucherSlice = createSlice({
    name: "journal",
    initialState: initialValue,
    reducers: {
        clearJournalVoucherDataLocally: (state) => {
            state.journal.data = {};
        },
        clearActivityDataLocally: (state) => {
            state.activity.data = [];
        },
    },
    extraReducers: (builder) => {
        extraReducer(GetAllJournalVoucher, "journals", fulfilledState[1])(builder),
            extraReducer(GetAllJournalVoucherList, "journals", fulfilledState[2])(builder),
            extraReducer(GetJournalVoucherDetails, "journal", fulfilledState[1])(builder),
            extraReducer(GetJVStatus, "status", fulfilledState[1])(builder),
            extraReducer(JournalVoucherActivity, "activity", fulfilledState[2])(builder);
    },
});

export const journal_voucher_list = (state: RootState) => state.journal?.journals?.data;
export const journal_voucher_list_loading = (state: RootState) => state.journal?.journals?.isLoading;
export const journal_voucher_list_total_records = (state: RootState) => state.journal?.journals?.totalRecords;

export const journalVoucherData = (state: RootState) => state.journal?.journal?.data;
export const journalVoucherDataLoading = (state: RootState) => state.journal?.journal?.isLoading;

export const jvStatus = (state: RootState) => state.journal?.status?.data;
export const jvStatusLoading = (state: RootState) => state.journal?.status?.isLoading;

export const activity = (state: RootState) => state.journal?.activity?.data;
export const activity_records = (state: RootState) => state.journal?.activity?.totalRecords;
export const activity_current = (state: RootState) => state.journal?.activity?.currentPage;
export const activity_totalPage = (state: RootState) => state.journal?.activity?.totalPages;
export const activity_loading = (state: RootState) => state.journal?.activity?.isLoading;

export const { clearJournalVoucherDataLocally, clearActivityDataLocally } = JournalVoucherSlice.actions;

export default JournalVoucherSlice.reducer;