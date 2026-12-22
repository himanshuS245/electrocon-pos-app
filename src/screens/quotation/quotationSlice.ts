import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
    addQuotationReason,
    addQuotationStatusApi,
    cancelQuotation,
    convertQuotation,
    createQuotation,
    deleteQuotation,
    deleteQuotationItem,
    deleteQuotationStatusConfigApi,
    getQuotation,
    getQuotationList,
    getQuotationStatusApi,
    getStatusListApi,
    quotationConvertToPo,
    quotationDetails,
    quotationItems,
    quotationOneShot,
    saveQuotation,
    updateQuotationAPI,
    updateQuotationStatusApi,
    updateQuotationStatusConfigApi,
    updateStatusSequence,
} from "./quotationService";
import { extraReducer } from "@/src/services";
import { fulfilledState } from "@/src/constants/common-constants";
import { RootState } from "@/src/store";

export const GetQuotation = createAsyncThunk(
    "quotation/get-quotation",
    async (_, { rejectWithValue }) => {
        try {
            const res = await getQuotation();
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From GetQuotation slice");
        }
    }
);

export const GetQuotationStatus = createAsyncThunk(
    "quotation/get-quotation-status",
    async (_, { rejectWithValue }) => {
        try {
            const res = await getQuotationStatusApi();
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From GetQuotationStatus slice");
        }
    }
);

export const GetQuotationList = createAsyncThunk(
    "quotation/get-quotation-list",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await getQuotationList(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From GetQuotationList slice");
        }
    }
);

export const CreateQuotation = createAsyncThunk(
    "quotation/create-quotation",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await createQuotation(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From CreateQuotation slice");
        }
    }
);

export const DeleteQuotation = createAsyncThunk(
    "quotation/delete-quotation",
    async (quotation_id: string, { rejectWithValue }) => {
        try {
            const res = await deleteQuotation(quotation_id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From DeleteQuotation slice");
        }
    }
);

export const DeleteQuotationItem = createAsyncThunk(
    "quotation/delete-quotation-item",
    async (quotation_item_id: string, { rejectWithValue }) => {
        try {
            const res = await deleteQuotationItem(quotation_item_id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From DeleteQuotationItem slice");
        }
    }
);

export const GetQuotationDetails = createAsyncThunk(
    "quotation/get-quotation-details",
    async (quotation_id: string, { rejectWithValue }) => {
        try {
            const res = await quotationDetails(quotation_id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From GetQuotationDetails slice");
        }
    }
);

export const GetQuotationItems = createAsyncThunk(
    "quotation/get-quotation-items",
    async (quotation_id: string, { rejectWithValue }) => {
        try {
            const res = await quotationItems(quotation_id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From GetQuotationItems slice");
        }
    }
);

export const SaveQuotation = createAsyncThunk(
    "quotation/save-quotation",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await saveQuotation(data.id, data.data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From SaveQuotation slice");
        }
    }
);

export const CancelQuotation = createAsyncThunk(
    "quotation/cancel-quotation",
    async ({ id, ...rest }: any, { rejectWithValue }) => {
        try {
            const res = await cancelQuotation(id, rest);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.response?.data?.message || "Error from CancelQuotation slice"
            );
        }
    }
);

export const ConvertQuotation = createAsyncThunk(
    "quotation/convert-quotation",
    async ({ id, data }: any, { rejectWithValue }) => {
        try {
            const res = await convertQuotation(id, data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From ConvertQuotation slice");
        }
    }
);

export const UpdateQuotation = createAsyncThunk(
    "quotation/update-quotation",
    async ({ quotation_id, data }: any, { rejectWithValue }) => {
        try {
            const res = await updateQuotationAPI(quotation_id, data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From UpdateQuotation slice");
        }
    }
);

export const AddQuotationStatus = createAsyncThunk(
    "quotation/add-quotation-status",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await addQuotationStatusApi(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.response?.data?.message || "Error from AddQuotationStatus slice"
            );
        }
    }
);

export const UpdateQuotationStatus = createAsyncThunk(
    "quotation/update-quotation-status",
    async ({ id, data }: any, { rejectWithValue }) => {
        try {
            const res = await updateQuotationStatusConfigApi(id, data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.response?.data?.message || "Error from UpdateQuotationStatus slice"
            );
        }
    }
);

export const DeleteQuotationStatus = createAsyncThunk(
    "quotation/delete-quotation-status",
    async (id: string, { rejectWithValue }) => {
        try {
            const res = await deleteQuotationStatusConfigApi(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.response?.data?.message || "Error from DeleteQuotationStatus slice"
            );
        }
    }
);

export const GetQuotationStatusList = createAsyncThunk(
    "quotation/get-quotation-status-list",
    async (company_id: string, { rejectWithValue }) => {
        try {
            const res = await getStatusListApi(company_id);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.response?.data?.message || "Error from GetQuotationStatusList slice"
            );
        }
    }
);

export const UpdateQuotationStatusSequence = createAsyncThunk(
    "quotation/update-status-sequence",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await updateStatusSequence(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.response?.data?.message || "Error from UpdateStatusSequence slice"
            );
        }
    }
);

export const UpdateQuotationDocumentStatus = createAsyncThunk(
    "quotation/update-quotation-document-status",
    async ({ id, data }: any, { rejectWithValue }) => {
        try {
            const res = await updateQuotationStatusApi(id, data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.response?.data?.message || "Error from UpdateQuotationDocumentStatus slice"
            );
        }
    }
);

export const AddQuotationReason = createAsyncThunk(
    "quotation/add-quotation-reason",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await addQuotationReason(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.response?.data?.message || "Error from AddQuotationReason slice"
            );
        }
    }
);

export const QuotationOneShot = createAsyncThunk(
    "quotation/quotation-one-shot",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await quotationOneShot(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.response?.data?.message || "Error from QuotationOneShot slice"
            );
        }
    }
);

export const QuotationConvertToPo = createAsyncThunk(
    "quotation/quotation-convert-to-po",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await quotationConvertToPo(data.id, data.data);
            return res;
        } catch (error: any) {
            return rejectWithValue(
                error?.response?.data?.message || "Error from QuotationConvertToPo slice"
            );
        }
    }
);
interface QuotationState {
    quotation_list: { isLoading: boolean, data: any[], totalRecords: number };
    quotation_items: { isLoading: boolean, data: any[] };
    quotation: { isLoading: boolean, data: any };
    all_quotation: { isLoading: boolean, data: any[] };
    get_quotation_status: { isLoading: boolean, data: any[] };
    status: { isLoading: boolean, data: any[] };
}

const initialValue: QuotationState = {
    quotation_list: { isLoading: false, data: [], totalRecords: 0 },
    quotation_items: { isLoading: false, data: [] },
    quotation: { isLoading: false, data: {} },
    all_quotation: { isLoading: false, data: [] },
    get_quotation_status: { isLoading: false, data: [] },
    status: { isLoading: false, data: [] },
};

const QuotationSlice = createSlice({
    name: "quotation",
    initialState: initialValue,
    reducers: {
        updateQuotationStatusLocally: (state, action) => {
            const { quotation_id, qt_status_id } = action.payload;
            const idx = state.quotation_list.data.findIndex(x => x.quotation_id === quotation_id);
            if (idx !== -1) {
                state.quotation_list.data[idx].qt_status_id = qt_status_id;
            }
        },
    },
    extraReducers: (builder) => {
        extraReducer(GetQuotationDetails, "quotation", fulfilledState[0])(builder);
        extraReducer(GetQuotationItems, "quotation_items", fulfilledState[1])(builder);
        extraReducer(GetQuotationList, "quotation_list", fulfilledState[2])(builder);
        extraReducer(GetQuotation, "all_quotation", fulfilledState[1])(builder);
        extraReducer(UpdateQuotation, null, null)(builder);
        extraReducer(GetQuotationStatusList, "status", fulfilledState[1])(builder);
    },
});

export const get_quotation_status = (state: RootState) => state.quotation?.status?.data;
export const get_quotation_status_loading = (state: RootState) => state.quotation?.status?.isLoading;
export const all_quotation = (state: RootState) => state.quotation?.all_quotation?.data;
export const quotation_data = (state: RootState) => state.quotation?.quotation_list?.data;
export const quotation_data_records = (state: RootState) => state.quotation?.quotation_list?.totalRecords;
export const quotation_data_loading = (state: RootState) => state.quotation?.quotation_list?.isLoading;
export const quotation_items = (state: RootState) => state.quotation?.quotation_items?.data;
export const quotation_items_loading = (state: RootState) => state.quotation?.quotation_items?.isLoading;
export const quotation_details = (state: RootState) => state.quotation?.quotation?.data;
export const quotation_details_loading = (state: RootState) => state.quotation?.quotation?.isLoading;

export const { updateQuotationStatusLocally } = QuotationSlice.actions;

export default QuotationSlice.reducer;


