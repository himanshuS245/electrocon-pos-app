import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { extraReducer } from "@/src/services";
import { createTransferAPI, deleteTransferAPI, deletetransferItemApi, getSingleTransferApi, getTransferActivityListApi, getTransferApi, getTransferItemApiPagi, getTransferListAPI, getTransferReceiveItemApiPagi, getTransferStatusApi, getTransferTransactionListApi, saveTransferItemApi, transferFinalizeApi, transferReceiveApi, transferRemainingAPi, updateTransferAPI } from "./transferService";
import { fulfilledState } from "@/src/constants/common-constants";
import { RootState } from "@/src/store";

export const getTransfer = createAsyncThunk(
    "transfer/get-transfer",
    async (_, { rejectWithValue }) => {
        try {
            let res = await getTransferApi();
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From getTransfer slice"
            );
        }
    }
);

export const getTransferStatus = createAsyncThunk(
    "transfer/get-transfer-status",
    async (_, { rejectWithValue }) => {
        try {
            let res = await getTransferStatusApi();
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From getTransferStatus slice"
            );
        }
    }
);

export const getTransferList = createAsyncThunk(
    "transfer/get-transfer-list",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getTransferListAPI(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From getTransferList slice"
            );
        }
    }
);

export const getTransferReceiveItem = createAsyncThunk(
    "transfer/get-transfer-receive-list",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getTransferReceiveItemApiPagi(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From getTransferReceiveItem slice"
            );
        }
    }
);

export const createTransfer = createAsyncThunk(
    "transfer/create-transfer",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await createTransferAPI(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From createTransfer slice"
            );
        }
    }
);

export const updateTransfer = createAsyncThunk(
    "transfer/update-transfer",
    async ({ id, data }: any, { rejectWithValue }) => {
        try {
            let res = await updateTransferAPI(id, data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From updateTransfer slice"
            );
        }
    }
);

export const getSingleTransfer = createAsyncThunk(
    "transfer/get-Single-transfer",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await getSingleTransferApi(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From getSingleTransfer slice"
            );
        }
    }
);

export const deleteTransfer = createAsyncThunk(
    "transfer/delete-transfer",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await deleteTransferAPI(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From deleteTransfer slice"
            );
        }
    }
);

export const saveTransferItem = createAsyncThunk(
    "transfer/save-transfer-item",
    async ({ id, data }: any, { rejectWithValue }) => {
        try {
            let res = await saveTransferItemApi(id, data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From saveTransferItem slice"
            );
        }
    }
);

export const getTransferItemPagi = createAsyncThunk(
    "transfer/get-transfer-item-list",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getTransferItemApiPagi(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From getTransferItemPagi slice"
            );
        }
    }
);

export const getTransferActivityList = createAsyncThunk(
    "transfer/get-transfer-activity-list",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getTransferActivityListApi(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From getTransferActivityList slice"
            );
        }
    }
);

export const getTransferTransactionList = createAsyncThunk(
    "transfer/get-transfer-transaction-list",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getTransferTransactionListApi(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From getTransferTransactionList slice"
            );
        }
    }
);

export const deleteTransferItem = createAsyncThunk(
    "transfer/delete-transfer-item",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await deletetransferItemApi(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From deleteTransferItem slice"
            );
        }
    }
);

export const transferFinalize = createAsyncThunk(
    "transfer/finalize-transfer-item",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await transferFinalizeApi(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From transferFinalize slice"
            );
        }
    }
);

export const transferReceive = createAsyncThunk(
    "transfer/transfer-recevie",
    async ({ id, data }: any, { rejectWithValue }) => {
        try {
            let res = await transferReceiveApi(id, data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From transferReceive slice"
            );
        }
    }
);

export const transferRemaining = createAsyncThunk(
    "transfer/remaining-transfer-item",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await transferRemainingAPi(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From transferRemaining slice"
            );
        }
    }
);

interface TransferState {
    transfers: { isLoading: boolean; data: any[]; totalRecords: number };
    transfer: { isLoading: boolean; data: any };
    transferItem: { isLoading: boolean; data: any[]; totalRecords: number };
    remainingItem: { isLoading: boolean; data: any[] };
    recevieItem: { isLoading: boolean; data: any[]; totalRecords: number };
    transActivity: { isLoading: boolean; data: any[]; totalRecords: number; totalPages: number; currentPage: number };
    transTransaction: { isLoading: boolean; data: any[]; totalRecords: number };
    allTransfer: { isLoading: boolean; data: any[] };
    get_transfer_status: { isLoading: boolean; data: any[] };
}

const initialValue: TransferState = {
    transfers: { isLoading: false, data: [], totalRecords: 0 },
    transfer: { isLoading: false, data: {} },
    transferItem: { isLoading: false, data: [], totalRecords: 0 },
    remainingItem: { isLoading: false, data: [] },
    recevieItem: { isLoading: false, data: [], totalRecords: 0 },
    transActivity: { isLoading: false, data: [], totalRecords: 0, totalPages: 0, currentPage: 0 },
    transTransaction: { isLoading: false, data: [], totalRecords: 0 },
    allTransfer: { isLoading: false, data: [] },
    get_transfer_status: { isLoading: false, data: [] }
};

const transfer_slice = createSlice({
    name: "transfer",
    initialState: initialValue,
    reducers: {},
    extraReducers: (builder) => {
        extraReducer(getTransferList, "transfers", fulfilledState[2])(builder),
            extraReducer(createTransfer, null, null)(builder),
            extraReducer(updateTransfer, null, null)(builder),
            extraReducer(getSingleTransfer, "transfer", fulfilledState[0])(builder),
            extraReducer(deleteTransfer, null, null)(builder),
            extraReducer(saveTransferItem, null, null)(builder),
            extraReducer(getTransferItemPagi, "transferItem", fulfilledState[2])(builder),
            extraReducer(deleteTransferItem, null, null)(builder),
            extraReducer(transferFinalize, null, null)(builder),
            extraReducer(transferReceive, null, null)(builder),
            extraReducer(transferRemaining, "remainingItem", fulfilledState[1])(builder),
            extraReducer(getTransferReceiveItem, "recevieItem", fulfilledState[2])(builder),
            extraReducer(getTransferActivityList, "transActivity", fulfilledState[2])(builder),
            extraReducer(getTransferTransactionList, "transTransaction", fulfilledState[2])(builder),
            extraReducer(getTransfer, "allTransfer", fulfilledState[1])(builder),
            extraReducer(getTransferStatus, "get_transfer_status", fulfilledState[1])(builder);
    },
});

export const get_transfer_status = (state: RootState) => state.transfer?.get_transfer_status?.data;
export const all_transfer = (state: RootState) => state.transfer?.allTransfer?.data;
export const transfer_list = (state: RootState) => state.transfer?.transfers?.data;
export const transfer_list_records = (state: RootState) => state.transfer?.transfers?.totalRecords;
export const transfer_list_loading = (state: RootState) => state.transfer?.transfers?.isLoading;
export const single_transfer = (state: RootState) => state.transfer?.transfer?.data;
export const transfer_item_list = (state: RootState) => state.transfer?.transferItem?.data;
export const transfer_item_list_loading = (state: RootState) => state.transfer?.transferItem?.isLoading;
export const get_remaining_item = (state: RootState) => state.transfer?.remainingItem?.data;
export const get_recevied_item = (state: RootState) => state.transfer?.recevieItem?.data;
export const get_transfer_activity = (state: RootState) => state.transfer?.transActivity?.data;
export const get_transfer_activity_records = (state: RootState) => state.transfer?.transActivity?.totalRecords;
export const get_transfer_activity_loading = (state: RootState) => state.transfer?.transActivity?.isLoading;
export const get_transfer_transfer = (state: RootState) => state.transfer?.transTransaction?.data;
export const get_transfer_transfer_records = (state: RootState) => state.transfer?.transTransaction?.totalRecords;
export const get_transfer_transfer_loading = (state: RootState) => state.transfer?.transTransaction?.isLoading;

export const transCurrentPage = (state: RootState) => state.transfer?.transActivity?.currentPage;
export const transTotalPage = (state: RootState) => state.transfer?.transActivity?.totalPages;

export default transfer_slice.reducer;