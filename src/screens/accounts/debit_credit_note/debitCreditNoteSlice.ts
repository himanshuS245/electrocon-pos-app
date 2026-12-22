import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
    createCreditNoteAPI,
    postCreditNoteAPI,
    cancelCreditNoteAPI,
    getCreditNoteListAPI,
    getCreditNoteByIdAPI,
    createDebitNoteAPI,
    postDebitNoteAPI,
    cancelDebitNoteAPI,
    getDebitNoteListAPI,
    getDebitNoteByIdAPI
} from "./debitCreditNoteService";
import { extraReducer } from "@/src/services";
import { fulfilledState } from "@/src/constants/common-constants";
import { RootState } from "@/src/store";

export const CreateCreditNote = createAsyncThunk(
    "debitCreditNote/create-cn",
    async (data: any, { rejectWithValue }) => {
        try {
            return await createCreditNoteAPI(data);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error creating Credit Note");
        }
    }
);

export const PostCreditNote = createAsyncThunk(
    "debitCreditNote/post-cn",
    async (id: string | number, { rejectWithValue }) => {
        try {
            return await postCreditNoteAPI(id);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error posting Credit Note");
        }
    }
);

export const CancelCreditNote = createAsyncThunk(
    "debitCreditNote/cancel-cn",
    async (id: string | number, { rejectWithValue }) => {
        try {
            return await cancelCreditNoteAPI(id);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error cancelling Credit Note");
        }
    }
);

export const GetCreditNoteList = createAsyncThunk(
    "debitCreditNote/get-cn-list",
    async (data: any, { rejectWithValue }) => {
        try {
            const response = await getCreditNoteListAPI(data);
            if (response?.success && response?.data) {
                return {
                    ...response,
                    data: {
                        data: response.data.rows || [],
                        totalRecords: response.data.total || 0
                    }
                };
            }
            return response;
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error fetching Credit Note List");
        }
    }
);

export const GetCreditNoteById = createAsyncThunk(
    "debitCreditNote/get-cn-by-id",
    async (id: string | number, { rejectWithValue }) => {
        try {
            return await getCreditNoteByIdAPI(id);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error fetching Credit Note details");
        }
    }
);

// Debit Note Thunks
export const CreateDebitNote = createAsyncThunk(
    "debitCreditNote/create-dn",
    async (data: any, { rejectWithValue }) => {
        try {
            return await createDebitNoteAPI(data);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error creating Debit Note");
        }
    }
);

export const PostDebitNote = createAsyncThunk(
    "debitCreditNote/post-dn",
    async (id: string | number, { rejectWithValue }) => {
        try {
            return await postDebitNoteAPI(id);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error posting Debit Note");
        }
    }
);

export const CancelDebitNote = createAsyncThunk(
    "debitCreditNote/cancel-dn",
    async (id: string | number, { rejectWithValue }) => {
        try {
            return await cancelDebitNoteAPI(id);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error cancelling Debit Note");
        }
    }
);

export const GetDebitNoteList = createAsyncThunk(
    "debitCreditNote/get-dn-list",
    async (data: any, { rejectWithValue }) => {
        try {
            const response = await getDebitNoteListAPI(data);
            if (response?.success && response?.data) {
                return {
                    ...response,
                    data: {
                        data: response.data.rows || [],
                        totalRecords: response.data.total || 0
                    }
                };
            }
            return response;
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error fetching Debit Note List");
        }
    }
);

export const GetDebitNoteById = createAsyncThunk(
    "debitCreditNote/get-dn-by-id",
    async (id: string | number, { rejectWithValue }) => {
        try {
            return await getDebitNoteByIdAPI(id);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error fetching Debit Note details");
        }
    }
);

interface DebitCreditNoteState {
    loading: boolean;
    creditNoteList: { isLoading: boolean; data: any[]; totalRecords: number };
    debitNoteList: { isLoading: boolean; data: any[]; totalRecords: number };
    currentNote: { isLoading: boolean; data: any };
}

const initialState: DebitCreditNoteState = {
    loading: false,
    creditNoteList: { isLoading: false, data: [], totalRecords: 0 },
    debitNoteList: { isLoading: false, data: [], totalRecords: 0 },
    currentNote: { isLoading: false, data: null },
};

const debitCreditNoteSlice = createSlice({
    name: "debitCreditNote",
    initialState,
    reducers: {
        clearCurrentNoteLocally: (state) => {
            state.currentNote.data = null;
        }
    },
    extraReducers: (builder) => {
        extraReducer(GetCreditNoteList, "creditNoteList", fulfilledState[2])(builder);
        extraReducer(GetDebitNoteList, "debitNoteList", fulfilledState[2])(builder);
        extraReducer(GetCreditNoteById, "currentNote", fulfilledState[0])(builder);
        extraReducer(GetDebitNoteById, "currentNote", fulfilledState[0])(builder);
    },
});

export const { clearCurrentNoteLocally } = debitCreditNoteSlice.actions;

export const selectCreditNoteList = (state: RootState) => state.debitCreditNote.creditNoteList.data;
export const selectCreditNoteTotal = (state: RootState) => state.debitCreditNote.creditNoteList.totalRecords;
export const selectCreditNoteLoading = (state: RootState) => state.debitCreditNote.creditNoteList.isLoading;

export const selectDebitNoteList = (state: RootState) => state.debitCreditNote.debitNoteList.data;
export const selectDebitNoteTotal = (state: RootState) => state.debitCreditNote.debitNoteList.totalRecords;
export const selectDebitNoteLoading = (state: RootState) => state.debitCreditNote.debitNoteList.isLoading;

export const selectCurrentNote = (state: RootState) => state.debitCreditNote.currentNote.data;
export const selectCurrentNoteLoading = (state: RootState) => state.debitCreditNote.currentNote.isLoading;

export default debitCreditNoteSlice.reducer;
