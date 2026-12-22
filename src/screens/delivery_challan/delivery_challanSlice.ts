import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { addDeliveryChallanItems, createDCstatus, createDeliveryChallan, dcActivity, DCsummarySR, deleteDCstatus, deleteDeliveryChallan, deleteDeliveryChallanItem, getDCstatus, getDeliveryChallan, getDeliveryChallanItems, getDeliveryChallanList, getDeliveryChallanNumber, handleDCstatusSequence, searchChallanItems, toggleDCstatusActive, updateDCstatus, updateDCStatusFromDD, updateDeliveryChallan, } from "./delivery_challanService";
import { extraReducer, Utils } from "@/src/services";
import { fulfilledState } from "@/src/constants/common-constants";
import { RootState } from "@/src/store";

export const GetDCList = createAsyncThunk(
    "deliveryChallan/get-list",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await getDeliveryChallanList(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From GetDCList slice");
        }
    }
);

export const GetDC = createAsyncThunk(
    "deliveryChallan/get-one",
    async (id: string, { rejectWithValue }) => {
        try {
            const res = await getDeliveryChallan(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From GetDC slice");
        }
    }
);

export const GetDeliveryChallanNumber = createAsyncThunk(
    "deliveryChallan/get-dc-numbers",
    async (_, { rejectWithValue }) => {
        try {
            const user = await Utils.getStoredUser();
            const company_id = user?.default_company_id || "";
            const res = await getDeliveryChallanNumber(company_id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From GetDeliveryChallanNumber slice");
        }
    }
);

export const CreateDC = createAsyncThunk(
    "deliveryChallan/create",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await createDeliveryChallan(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From CreateDC slice");
        }
    }
);

export const UpdateDC = createAsyncThunk(
    "deliveryChallan/update",
    async ({ id, data }: { id: string, data: any }, { rejectWithValue }) => {
        try {
            const res = await updateDeliveryChallan(id, data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From UpdateDC slice");
        }
    }
);

export const DeleteDC = createAsyncThunk(
    "deliveryChallan/delete",
    async (id: string, { rejectWithValue }) => {
        try {
            const res = await deleteDeliveryChallan(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From DeleteDC slice");
        }
    }
);

export const GetDCItems = createAsyncThunk(
    "deliveryChallan/get-items",
    async (id: string, { rejectWithValue }) => {
        try {
            const res = await getDeliveryChallanItems(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From GetDCItems slice");
        }
    }
);

export const SaveDCItems = createAsyncThunk(
    "deliveryChallan/save-items",
    async ({ id, data }: any, { rejectWithValue }) => {
        try {
            const res = await addDeliveryChallanItems(id, data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From SaveDCItems slice");
        }
    }
);

export const DeleteDCItem = createAsyncThunk(
    "deliveryChallan/delete-item",
    async (item_id: string, { rejectWithValue }) => {
        try {
            const res = await deleteDeliveryChallanItem(item_id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From DeleteDCItem slice");
        }
    }
);

export const SearchChallanItems = createAsyncThunk(
    "deliveryChallan/search-items",
    async (params, { rejectWithValue }) => {
        try {
            const res = await searchChallanItems(params);
            return res;
        } catch (error: any) {
            return rejectWithValue(error.message || "Error From SearchChallanItems slice");
        }
    }
);

export const AddDCStatus = createAsyncThunk(
    "deliveryChallan/add-status",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await createDCstatus(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error from AddDCStatus");
        }
    }
);

export const UpdateDCStatus = createAsyncThunk(
    "deliveryChallan/update-status",
    async ({ id, data }: any, { rejectWithValue }) => {
        try {
            const res = await updateDCstatus(id, data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error from UpdateDCStatus");
        }
    }
);

export const DeleteDCstatus = createAsyncThunk(
    "deliveryChallan/delete-status",
    async (id: string, { rejectWithValue }) => {
        try {
            const res = await deleteDCstatus(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error from DeleteDCstatus");
        }
    }
);

export const GetDeliveryChallanList = createAsyncThunk(
    "deliveryChallan/get-status-by-company",
    async (company_id: string, { rejectWithValue }) => {
        try {
            const res = await getDCstatus(company_id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error from GetDeliveryChallanList");
        }
    }
);

export const UpdateDCSequence = createAsyncThunk(
    "deliveryChallan/update-status-sequence",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await handleDCstatusSequence(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error from UpdateDCSequence");
        }
    }
);

export const UpdateDCStatusFromDD = createAsyncThunk(
    "deliveryChallan/update-status-from-dd",
    async ({ dc_id, status_id }: any, { rejectWithValue }) => {
        try {
            const res = await updateDCStatusFromDD(dc_id, status_id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.details || "Error from UpdateDCStatusFromDD");
        }
    }
);

export const DCsummary = createAsyncThunk(
    "deliveryChallan/dc-summary",
    async ({ dc_id, data }: any, { rejectWithValue }) => {
        try {
            const res = await DCsummarySR(dc_id, data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.details || "Error from DCsummary");
        }
    }
);

export const CompleteDc = createAsyncThunk(
    "deliveryChallan/complete-dc",
    async ({ dc_id, dc_status_id }: any, { rejectWithValue }) => {
        try {
            const res = await updateDCStatusFromDD(dc_id, dc_status_id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error from CompleteDc");
        }
    }
);

export const ToggleDCstatusActive = createAsyncThunk(
    "deliveryChallan/toggle-status-active",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await toggleDCstatusActive(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error from ToggleDCstatusActive");
        }
    }
);

export const DcActivity = createAsyncThunk(
    "deliveryChallan/dc-activity",
    async (data: any, { rejectWithValue }) => {
        try {
            const res = await dcActivity(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || "Error from DcActivity");
        }
    }
);

interface DCState {
    list: { isLoading: boolean; data: any[]; totalRecords: number };
    dc: { isLoading: boolean; data: any };
    items: { isLoading: boolean; data: any[] };
    dc_numbers: { isLoading: boolean; data: any[] };
    dc_activity: { isLoading: boolean; data: any[]; totalRecords: number; totalPages: number; currentPage: number };
    search_items: { isLoading: boolean; data: any[] };
    delivery_challan_list: { isLoading: boolean; data: any[] };
    add_delivery_challan: { isLoading: boolean; data: any };
    update_delivery_challan: { isLoading: boolean; data: any };
    delete_delivery_challan: { isLoading: boolean; data: any };
    update_delivery_challan_sequence: { isLoading: boolean; data: any };
}

const initialValue: DCState = {
    list: { isLoading: false, data: [], totalRecords: 0 },
    dc: { isLoading: false, data: {} },
    items: { isLoading: false, data: [] },
    dc_numbers: { isLoading: false, data: [] },
    dc_activity: { isLoading: false, data: [], totalRecords: 0, totalPages: 0, currentPage: 0 },
    search_items: { isLoading: false, data: [] },
    delivery_challan_list: { isLoading: false, data: [] },
    add_delivery_challan: { isLoading: false, data: null },
    update_delivery_challan: { isLoading: false, data: null },
    delete_delivery_challan: { isLoading: false, data: null },
    update_delivery_challan_sequence: { isLoading: false, data: null },
};

const deliveryChallanSlice = createSlice({
    name: "deliveryChallan",
    initialState: initialValue,
    reducers: {
        updateDcStatusLocally: (state, action) => {
            const { dc_status_id, is_reduce } = action.payload;

            // loop through all statuses
            state.delivery_challan_list.data = state.delivery_challan_list.data.map(st => ({
                ...st,
                is_reduce: st.dc_status_id === dc_status_id ? is_reduce : false
            }));
        }

    },
    extraReducers: (builder) => {
        extraReducer(GetDCList, "list", fulfilledState[2])(builder),
            extraReducer(GetDC, "dc", fulfilledState[1])(builder),
            extraReducer(CreateDC, null, null)(builder),
            extraReducer(UpdateDC, null, null)(builder),
            extraReducer(DeleteDC, null, null)(builder),
            extraReducer(GetDCItems, "items", fulfilledState[1])(builder),
            extraReducer(GetDeliveryChallanNumber, "dc_numbers", fulfilledState[1])(builder),
            extraReducer(SaveDCItems, null, null)(builder),
            extraReducer(DeleteDCItem, null, null)(builder),
            extraReducer(DcActivity, "dc_activity", fulfilledState[2])(builder),
            extraReducer(SearchChallanItems, "search_items", fulfilledState[1])(builder),
            extraReducer(GetDeliveryChallanList, "delivery_challan_list", fulfilledState[1])(builder);
    },
});

export const dc_list = (state: RootState) => state.deliveryChallan?.list?.data;
export const dc_list_records = (state: RootState) => state.deliveryChallan?.list?.totalRecords;
export const dc_list_loading = (state: RootState) => state.deliveryChallan?.list?.isLoading;
export const dc_single = (state: RootState) => state.deliveryChallan?.dc?.data;
export const dc_single_loading = (state: RootState) => state.deliveryChallan?.dc?.isLoading;

export const dc_activity = (state: RootState) => state.deliveryChallan?.dc_activity?.data;
export const dcCurrentPage = (state: RootState) => state.deliveryChallan?.dc_activity?.currentPage;
export const dcTotalRecords = (state: RootState) => state.deliveryChallan?.dc_activity?.totalRecords;
export const dcTotalPage = (state: RootState) => state.deliveryChallan?.dc_activity?.totalPages;
export const dc_activity_loading = (state: RootState) => state.deliveryChallan?.dc_activity?.isLoading;


export const dc_items = (state: RootState) => state.deliveryChallan?.items?.data;
export const dc_items_loading = (state: RootState) => state.deliveryChallan?.items?.isLoading;

export const dc_numbers = (state: RootState) => state.deliveryChallan?.dc_numbers?.data;
export const dc_numbers_loading = (state: RootState) => state.deliveryChallan?.dc_numbers?.isLoading;

export const dc_search_items = (state: RootState) => state.deliveryChallan?.search_items?.data;

export const get_delivery_challan = (state: RootState) => state.deliveryChallan?.delivery_challan_list?.data;
export const get_delivery_challan_loading = (state: RootState) => state.deliveryChallan?.delivery_challan_list?.isLoading;

export const { updateDcStatusLocally } = deliveryChallanSlice.actions;

export default deliveryChallanSlice.reducer;


