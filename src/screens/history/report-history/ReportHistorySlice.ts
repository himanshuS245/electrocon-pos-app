import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import extraReducer from "@services/extraReducer";
import { fulfilledState } from "@constants/common-constants";
import { RootState } from "@store";
import {
    createReportTicket,
    getReportHistoryList,
    getReportTicketStatus,
    updateReportTicket,
    deleteReportTicket,
    getReportActivityList,
} from "./ReportHistoryService";

// ─── Thunks ───────────────────────────────────────────────────────────────────

export const CreateReport = createAsyncThunk(
    "reportHistory/create-report",
    async (data: any, { rejectWithValue }) => {
        try {
            return await createReportTicket(data);
        } catch (error: any) {
            return rejectWithValue(error.message || "Error from CreateReport slice");
        }
    }
);

export const GetReportHistoryPagination = createAsyncThunk(
    "reportHistory/get-report-history-pagination",
    async (data: any, { rejectWithValue }) => {
        try {
            return await getReportHistoryList(data);
        } catch (error: any) {
            return rejectWithValue(error.message || "Error from GetReportHistoryPagination slice");
        }
    }
);

export const GetRtStatus = createAsyncThunk(
    "reportHistory/get-rt-status",
    async (_, { rejectWithValue }) => {
        try {
            return await getReportTicketStatus();
        } catch (error: any) {
            return rejectWithValue(error.message || "Error from GetRtStatus slice");
        }
    }
);

export const UpdateReport = createAsyncThunk(
    "reportHistory/update-report",
    async ({ ticket_id, rt_status_id }: { ticket_id: number; rt_status_id: number }, { rejectWithValue }) => {
        try {
            return await updateReportTicket({ ticket_id, rt_status_id });
        } catch (error: any) {
            return rejectWithValue(error.message || "Error from UpdateReport slice");
        }
    }
);

export const DeleteReport = createAsyncThunk(
    "reportHistory/delete-report",
    async (ticket_id: number, { rejectWithValue }) => {
        try {
            return await deleteReportTicket(ticket_id);
        } catch (error: any) {
            return rejectWithValue(error.message || "Error from DeleteReport slice");
        }
    }
);

export const ReportActivityPagi = createAsyncThunk(
    "reportHistory/get-report-activity-list-pagi",
    async (data: any, { rejectWithValue }) => {
        try {
            return await getReportActivityList(data);
        } catch (error: any) {
            return rejectWithValue(error.message || "Error from ReportActivityPagi slice");
        }
    }
);

// ─── State ────────────────────────────────────────────────────────────────────

interface ReportHistoryState {
    report_history_pagi: {
        isLoading: boolean;
        data: any[];
        totalRecords: number;
        totalPages: number;
        currentPage: number;
    };
    rt_status_list: {
        isLoading: boolean;
        data: any[];
    };
    report_activities_pagi: {
        isLoading: boolean;
        data: any[];
        totalRecords: number;
        totalPages: number;
        currentPage: number;
    };
}

const initialState: ReportHistoryState = {
    report_history_pagi: { isLoading: false, data: [], totalRecords: 0, totalPages: 1, currentPage: 1 },
    rt_status_list: { isLoading: false, data: [] },
    report_activities_pagi: { isLoading: false, data: [], totalRecords: 0, totalPages: 1, currentPage: 1 },
};

// ─── Slice ────────────────────────────────────────────────────────────────────

const reportHistorySlice = createSlice({
    name: "reportHistory",
    initialState,
    reducers: {
        clearReportHistoryState: (state) => {
            state.report_history_pagi = initialState.report_history_pagi;
        },
        clearReportActivities: (state) => {
            state.report_activities_pagi = initialState.report_activities_pagi;
        },
    },
    extraReducers: (builder) => {
        extraReducer(GetReportHistoryPagination, "report_history_pagi", fulfilledState[2])(builder);
        extraReducer(CreateReport, null, null)(builder);
        extraReducer(GetRtStatus, "rt_status_list", fulfilledState[1])(builder);
        extraReducer(UpdateReport, null, null)(builder);
        extraReducer(DeleteReport, null, null)(builder);
        extraReducer(ReportActivityPagi, "report_activities_pagi", fulfilledState[2])(builder);
    },
});

export const { clearReportHistoryState, clearReportActivities } = reportHistorySlice.actions;

// ─── Selectors ────────────────────────────────────────────────────────────────

export const report_history_list_pagi = (state: RootState) =>
    (state as any).reportHistory?.report_history_pagi?.data;
export const report_history_list_pagi_loading = (state: RootState) =>
    (state as any).reportHistory?.report_history_pagi?.isLoading;
export const report_history_list_pagi_record = (state: RootState) =>
    (state as any).reportHistory?.report_history_pagi?.totalRecords;

export const rt_status_list = (state: RootState) =>
    (state as any).reportHistory?.rt_status_list?.data;

export const report_activity_list_pagi = (state: RootState) =>
    (state as any).reportHistory?.report_activities_pagi?.data;
export const report_activity_list_pagi_loading = (state: RootState) =>
    (state as any).reportHistory?.report_activities_pagi?.isLoading;
export const report_activity_list_pagi_records = (state: RootState) =>
    (state as any).reportHistory?.report_activities_pagi?.totalRecords;
export const reportCurrentPage = (state: RootState) =>
    (state as any).reportHistory?.report_activities_pagi?.currentPage;
export const reportTotalPage = (state: RootState) =>
    (state as any).reportHistory?.report_activities_pagi?.totalPages;

export default reportHistorySlice.reducer;
