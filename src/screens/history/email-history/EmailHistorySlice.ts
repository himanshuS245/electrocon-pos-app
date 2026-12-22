import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { postEmailHistoryList } from "./EmailHistoryService";
import extraReducer from "@services/extraReducer";
import { fulfilledState } from "@constants/common-constants";
import { RootState } from "@store";

export const getEmailHistoryPagination = createAsyncThunk(
    "emailHistory/get-email-history-pagination",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await postEmailHistoryList(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From getEmailHistoryPagination slice");
        }
    }
);

interface EmailState {
    emailHistory_pagi: {
        isLoading: boolean;
        data: any[];
        totalRecords: number;
    };
}

const initialState: EmailState = {
    emailHistory_pagi: { isLoading: false, data: [], totalRecords: 0 },
};

const emailHistorySlice = createSlice({
    name: "emailHistory",
    initialState,
    reducers: {
        clearEmailHistoryState: (state) => {
            state.emailHistory_pagi = initialState.emailHistory_pagi;
        }
    },
    extraReducers: (builder) => {
        extraReducer(getEmailHistoryPagination, "emailHistory_pagi", fulfilledState[2])(builder);
    },
});

export const { clearEmailHistoryState } = emailHistorySlice.actions;

export const emailHistory_list_pagi = (state: RootState) => state.emailHistory?.emailHistory_pagi?.data;
export const emailHistory_list_pagi_loading = (state: RootState) => state.emailHistory?.emailHistory_pagi?.isLoading;
export const emailHistory_list_pagi_record = (state: RootState) => state.emailHistory?.emailHistory_pagi?.totalRecords;

export default emailHistorySlice.reducer;
