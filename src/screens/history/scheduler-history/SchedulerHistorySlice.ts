import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { postSchedulerHistoryList, getSchedulerJobs } from "./SchedulerHistoryService";
import extraReducer from "@services/extraReducer";
import { fulfilledState } from "@constants/common-constants";
import { RootState } from "@store";

export const getSchedulerHistoryPagination = createAsyncThunk(
    "schedulerHistory/get-scheduler-history-pagination",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await postSchedulerHistoryList(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From getSchedulerHistoryPagination slice");
        }
    }
);

export const getAllSchedulerJobs = createAsyncThunk(
    "schedulerHistory/getAllSchedulerJobs",
    async (_, { rejectWithValue }) => {
        try {
            const res = await getSchedulerJobs();
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From getAllSchedulerJobs slice");
        }
    }
);

interface SchedulerHistoryState {
    schedulerHistory_pagi: {
        isLoading: boolean;
        data: any[];
        totalRecords: number;
    };
    jobs: {
        isLoading: boolean;
        data: any[];
    };
}

const initialState: SchedulerHistoryState = {
    schedulerHistory_pagi: { isLoading: false, data: [], totalRecords: 0 },
    jobs: { isLoading: false, data: [] },
};

const schedulerHistorySlice = createSlice({
    name: "schedulerHistory",
    initialState,
    reducers: {
        clearSchedulerHistoryState: (state) => {
            state.schedulerHistory_pagi = initialState.schedulerHistory_pagi;
        }
    },
    extraReducers: (builder) => {
        extraReducer(getSchedulerHistoryPagination, "schedulerHistory_pagi", fulfilledState[2])(builder);
        extraReducer(getAllSchedulerJobs, "jobs", fulfilledState[1])(builder);
    },
});

export const { clearSchedulerHistoryState } = schedulerHistorySlice.actions;

export const schedulerHistory_list_pagi = (state: RootState) => state.schedulerHistory?.schedulerHistory_pagi?.data;
export const schedulerHistory_list_pagi_loading = (state: RootState) => state.schedulerHistory?.schedulerHistory_pagi?.isLoading;
export const schedulerHistory_list_pagi_record = (state: RootState) => state.schedulerHistory?.schedulerHistory_pagi?.totalRecords;
export const scheduler_jobs = (state: RootState) => state.schedulerHistory?.jobs?.data;
export const scheduler_jobs_loading = (state: RootState) => state.schedulerHistory?.jobs?.isLoading;

export default schedulerHistorySlice.reducer;
