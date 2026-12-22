import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { extraReducer } from "@/src/services";
import { fulfilledState } from "@/src/constants/common-constants";
import { createGrn, fileDelete, getFiles, getGrnDistinct, getGRNItems, getGrnList, getGrnSingle, getPayableGst, getpendingPOAPI, grnActivity, grnApprove, grnCheckIn, grnFileUpload, grnNotApprove, grnOneShot, grnStatus, grnSummary, removeGrn, removeGrnItem, submitGRNItems, updateGrn, checkUnassignedStock } from "./grnService";
import { RootState } from "@/src/store";

export const GetGrnList = createAsyncThunk(
    "grn/grn-list",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getGrnList(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetGrnList slice"
            );
        }
    }
);

export const GetPayableGst = createAsyncThunk(
    "grn/grn-payable-gst",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getPayableGst(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetPayableGst slice"
            );
        }
    }
);

export const getPendingPO = createAsyncThunk(
    "grn/grn-pending-po",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getpendingPOAPI(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From getPendingPO slice"
            );
        }
    }
);

export const GetPayableGstForExcel = createAsyncThunk(
    "grn/grn-payable-gst-excel",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getPayableGst(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetPayableGstForExcel slice"
            );
        }
    }
);

export const GetGrnDistinct = createAsyncThunk(
    "grn/grn-distinct",
    async (companyId: string, { rejectWithValue, getState }) => {
        try {
            if (!companyId) {
                const state = getState() as RootState;
                companyId = state.auth?.user?.default_company_id;
            }
            let res = await getGrnDistinct(companyId);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetGrnDistinct slice"
            );
        }
    }
);

export const GetGrnSingle = createAsyncThunk(
    "grn/grn-single",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await getGrnSingle(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetGrnSingle slice"
            );
        }
    }
);

export const GetFiles = createAsyncThunk(
    "grn/grn-files-gets",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getFiles(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GetFiles slice"
            );
        }
    }
);

export const CreateNewGRN = createAsyncThunk(
    "grn/grn-create",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await createGrn(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From CreateNewGRN slice"
            );
        }
    }
);

export const GRNoneShot = createAsyncThunk(
    "grn/grn-one-shot",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await grnOneShot(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GRNoneShot slice"
            );
        }
    }
);

export const GRNFileUpload = createAsyncThunk(
    "grn/grn-file-upload",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await grnFileUpload(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From GRNFileUpload slice"
            );
        }
    }
);

export const UpdateGRN = createAsyncThunk(
    "grn/grn-update",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await updateGrn(data.id, data.data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From UpdateGRN slice"
            );
        }
    }
);

export const RemoveGRN = createAsyncThunk(
    "grn/grn-remove",
    async (id: number | string, { rejectWithValue }) => {
        try {
            let res = await removeGrn(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From RemoveGRN slice"
            );
        }
    }
);

export const RemoveGRNItem = createAsyncThunk(
    "grn/grn-remove-item",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await removeGrnItem(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From RemoveGRNItem slice"
            );
        }
    }
);

export const DeleteFile = createAsyncThunk(
    "grn/file-remove",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await fileDelete(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error From DeleteFile slice"
            );
        }
    }
);

export const SubmitGRNItems = createAsyncThunk(
    "grn/grn-items-submit",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await submitGRNItems(data.id, data.data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error from SubmitGRNItems slice"
            );
        }
    }
);

export const GetGRNItems = createAsyncThunk(
    "grn/grn-items-get",
    async (id: number | string, { rejectWithValue }) => {
        try {
            let res = await getGRNItems(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error from GetGRNItems slice"
            );
        }
    }
);

export const GRNCheckIn = createAsyncThunk(
    "grn/grn-check-in",
    async (id: number | string, { rejectWithValue }) => {
        try {
            let res = await grnCheckIn(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error from GRNCheckIn slice"
            );
        }
    }
);

export const GRNStatusNotApprove = createAsyncThunk(
    "grn/grn-not-approve",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await grnNotApprove(data.id, data.reason);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error from GRNStatusNotApprove slice"
            );
        }
    }
);

export const GRNSummaryAdd = createAsyncThunk(
    "grn/grn-items-summary",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await grnSummary(data.id, data.data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error from GRNSummaryAdd slice"
            );
        }
    }
);

export const GrnApprove = createAsyncThunk(
    "grn/grn-approve",
    async (payload: any, { rejectWithValue }) => {
        try {
            const id = typeof payload === "object" && payload !== null ? payload.id : payload;
            const settle_items = typeof payload === "object" && payload !== null ? payload.settle_items : null;
            let res = await grnApprove(id, settle_items);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error from GrnApprove slice"
            );
        }
    }
);

export const CheckUnassignedStock = createAsyncThunk(
    "grn/check-unassigned-stock",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await checkUnassignedStock(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error from CheckUnassignedStock slice"
            );
        }
    }
);

export const GrnActivity = createAsyncThunk(
    "grn/grn-activity",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await grnActivity(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error from GrnActivity slice"
            );
        }
    }
);

export const GrnStatus = createAsyncThunk(
    "grn/grn-status",
    async (_, { rejectWithValue }) => {
        try {
            let res = await grnStatus();
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.message || "Error from GrnStatus slice"
            );
        }
    }
);

interface GrnState {
    grn_list: { isLoading: boolean; data: any[]; totalRecords: number };
    pending_po: { isLoading: boolean; data: any[]; totalRecords: number };
    payable_gst: { isLoading: boolean; data: any[]; totalRecords: number };
    grn_distinct: { isLoading: boolean; data: any[] };
    grn_items: { isLoading: boolean; data: any[] };
    files: { isLoading: boolean; data: any[] };
    grn_activity: { isLoading: boolean; data: any[]; totalRecords: number; totalPages: number; currentPage: number };
    grn: { isLoading: boolean; data: any };
    status: { isLoading: boolean; data: any[] };
}

const initialValue: GrnState = {
    grn_list: { isLoading: false, data: [], totalRecords: 0 },
    pending_po: { isLoading: false, data: [], totalRecords: 0 },
    payable_gst: { isLoading: false, data: [], totalRecords: 0 },
    grn_distinct: { isLoading: false, data: [] },
    grn_items: { isLoading: false, data: [] },
    files: { isLoading: false, data: [] },
    grn_activity: { isLoading: false, data: [], totalRecords: 0, totalPages: 0, currentPage: 0 },
    grn: { isLoading: false, data: {} },
    status: { isLoading: false, data: [] },
};

const GrnSlice = createSlice({
    name: "grn",
    initialState: initialValue,
    reducers: {
        makeFileEmpty: (state) => {
            state.files.data = [];
        }
    },
    extraReducers: (builder) => {
        extraReducer(GetGrnList, "grn_list", fulfilledState[2])(builder),
            extraReducer(GetPayableGst, "payable_gst", fulfilledState[2])(builder),
            extraReducer(getPendingPO, "pending_po", fulfilledState[2])(builder),
            extraReducer(GetGRNItems, "grn_items", fulfilledState[1])(builder),
            extraReducer(GetGrnDistinct, "grn_distinct", fulfilledState[1])(builder),
            extraReducer(GrnStatus, "status", fulfilledState[1])(builder),
            extraReducer(GetFiles, "files", fulfilledState[1])(builder),
            extraReducer(CreateNewGRN, null, null)(builder),
            extraReducer(UpdateGRN, null, null)(builder),
            extraReducer(RemoveGRN, null, null)(builder),
            extraReducer(RemoveGRNItem, null, null)(builder),
            extraReducer(SubmitGRNItems, null, null)(builder),
            extraReducer(GRNSummaryAdd, null, null)(builder),
            extraReducer(GrnApprove, null, null)(builder),
            extraReducer(GrnActivity, "grn_activity", fulfilledState[2])(builder),
            extraReducer(GetGrnSingle, "grn", fulfilledState[0])(builder);
    },
});

export const grn_list = (state: RootState) => state.grn?.grn_list?.data;
export const grn_list_record = (state: RootState) => state.grn?.grn_list?.totalRecords;
export const grn_list_loading = (state: RootState) => state.grn?.grn_list?.isLoading;

export const files = (state: RootState) => state.grn?.files?.data;

export const payable_gst = (state: RootState) => state.grn?.payable_gst?.data;
export const payable_gst_record = (state: RootState) => state.grn?.payable_gst?.totalRecords;
export const payable_gst_loading = (state: RootState) => state.grn?.payable_gst?.isLoading;

export const pending_po = (state: RootState) => state.grn?.pending_po?.data;
export const pending_po_record = (state: RootState) => state.grn?.pending_po?.totalRecords;
export const pending_po_loading = (state: RootState) => state.grn?.pending_po?.isLoading;

export const grn = (state: RootState) => state.grn?.grn?.data;
export const grn_loading = (state: RootState) => state.grn?.grn?.isLoading;
export const grn_status = (state: RootState) => state.grn?.status?.data;
export const grn_status_loading = (state: RootState) => state.grn?.status?.isLoading;

export const grn_activity = (state: RootState) => state.grn?.grn_activity?.data;
export const grnCurrentPage = (state: RootState) => state.grn?.grn_activity?.currentPage;
export const grnTotalRecords = (state: RootState) => state.grn?.grn_activity?.totalRecords;
export const grnTotalPage = (state: RootState) => state.grn?.grn_activity?.totalPages;
export const grn_activity_loading = (state: RootState) => state.grn?.grn_activity?.isLoading;

export const grn_items = (state: RootState) => state.grn?.grn_items?.data;
export const grn_items_loading = (state: RootState) => state.grn?.grn_items?.isLoading;

export const grn_distinct = (state: RootState) => state.grn?.grn_distinct?.data;
export const grn_distinct_loading = (state: RootState) => state.grn?.grn_distinct?.isLoading;

export const { makeFileEmpty } = GrnSlice.actions;

export default GrnSlice.reducer;
