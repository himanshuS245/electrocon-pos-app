import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { postLoginHistoryList } from "./LoginHistoryService";
import extraReducer from "@services/extraReducer";
import { fulfilledState } from "@constants/common-constants";
import { RootState } from "@store";

export const getLoginHistoryPagination = createAsyncThunk(
    "loginHistory/get-login-history-pagination",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await postLoginHistoryList(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From getLoginHistoryPagination slice");
        }
    }
);

interface LoginHistoryState {
    loginHistory_pagi: {
        isLoading: boolean;
        data: any[];
        totalRecords: number;
    };
}

const initialState: LoginHistoryState = {
    loginHistory_pagi: { isLoading: false, data: [], totalRecords: 0 },
};

const loginHistorySlice = createSlice({
    name: "loginHistory",
    initialState,
    reducers: {
        clearLoginHistoryState: (state) => {
            state.loginHistory_pagi = initialState.loginHistory_pagi;
        }
    },
    extraReducers: (builder) => {
        extraReducer(getLoginHistoryPagination, "loginHistory_pagi", fulfilledState[2])(builder);
    },
});

export const { clearLoginHistoryState } = loginHistorySlice.actions;

export const loginHistory_list_pagi = (state: RootState) => state.loginHistory?.loginHistory_pagi?.data;
export const loginHistory_list_pagi_loading = (state: RootState) => state.loginHistory?.loginHistory_pagi?.isLoading;
export const loginHistory_list_pagi_record = (state: RootState) => state.loginHistory?.loginHistory_pagi?.totalRecords;

export default loginHistorySlice.reducer;
