import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
    getChargeMasterListAPI,
    getActiveChargeTypesAPI,
    getChargeTypeByIdAPI,
    createChargeTypeAPI,
    updateChargeTypeAPI,
    deleteChargeTypeAPI,
    ChargeTypeItem
} from "./chargeMasterService";
import { extraReducer } from "@/src/services";
import { fulfilledState } from "@/src/constants/common-constants";
import { RootState } from "@/src/store";

// ── Thunks ────────────────────────────────────────────────────────────────────

export const getChargeMasterPagination = createAsyncThunk(
    "chargeMaster/getList",
    async (data: any, { rejectWithValue }) => {
        try {
            return await getChargeMasterListAPI(data);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to load charge types");
        }
    }
);

export const getActiveChargeTypes = createAsyncThunk(
    "chargeMaster/getActive",
    async (_, { rejectWithValue }) => {
        try {
            return await getActiveChargeTypesAPI();
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to load active charges");
        }
    }
);

export const getChargeTypeById = createAsyncThunk(
    "chargeMaster/getById",
    async (id: string | number, { rejectWithValue }) => {
        try {
            return await getChargeTypeByIdAPI(id);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to load charge details");
        }
    }
);

export const createChargeType = createAsyncThunk(
    "chargeMaster/create",
    async (data: any, { rejectWithValue }) => {
        try {
            return await createChargeTypeAPI(data);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to create charge type");
        }
    }
);

export const updateChargeType = createAsyncThunk(
    "chargeMaster/update",
    async ({ id, data }: { id: string | number; data: any }, { rejectWithValue }) => {
        try {
            return await updateChargeTypeAPI(id, data);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to update charge type");
        }
    }
);

export const deleteChargeType = createAsyncThunk(
    "chargeMaster/delete",
    async (id: string | number, { rejectWithValue }) => {
        try {
            return await deleteChargeTypeAPI(id);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to delete charge type");
        }
    }
);

// ── Slice ─────────────────────────────────────────────────────────────────────

interface ChargeMasterState {
    charge_master_list: {
        data: ChargeTypeItem[];
        totalRecords: number;
        totalPages: number;
        currentPage: number;
        isLoading: boolean;
        error: string | null;
    };
    active_charge_types: {
        data: ChargeTypeItem[];
        isLoading: boolean;
        error: string | null;
    };
    charge_single: {
        data: ChargeTypeItem | null;
        isLoading: boolean;
        error: string | null;
    };
}

const initialState: ChargeMasterState = {
    charge_master_list: {
        data: [],
        totalRecords: 0,
        totalPages: 0,
        currentPage: 1,
        isLoading: false,
        error: null,
    },
    active_charge_types: {
        data: [],
        isLoading: false,
        error: null,
    },
    charge_single: {
        data: null,
        isLoading: false,
        error: null,
    },
};

const chargeMasterSlice = createSlice({
    name: "chargeMaster",
    initialState,
    reducers: {
        clearChargeSingle: (state) => {
            state.charge_single = { data: null, isLoading: false, error: null };
        },
    },
    extraReducers: (builder) => {
        extraReducer(getChargeMasterPagination, "charge_master_list", fulfilledState[2])(builder);
        extraReducer(getActiveChargeTypes, "active_charge_types", fulfilledState[1])(builder);
        extraReducer(getChargeTypeById, "charge_single", fulfilledState[0])(builder);
        extraReducer(createChargeType, null, true)(builder);
        extraReducer(updateChargeType, null, true)(builder);
        extraReducer(deleteChargeType, null, true)(builder);
    },
});

// ── Selectors ─────────────────────────────────────────────────────────────────

export const selectChargeMasterList = (state: RootState) => state.chargeMaster?.charge_master_list?.data || [];
export const selectChargeMasterLoading = (state: RootState) => state.chargeMaster?.charge_master_list?.isLoading || false;
export const selectChargeMasterTotalRecords = (state: RootState) => state.chargeMaster?.charge_master_list?.totalRecords || 0;
export const selectActiveChargeTypes = (state: RootState) => state.chargeMaster?.active_charge_types?.data || [];
export const selectActiveChargeTypesLoading = (state: RootState) => state.chargeMaster?.active_charge_types?.isLoading || false;
export const selectChargeSingle = (state: RootState) => state.chargeMaster?.charge_single?.data || null;

export const { clearChargeSingle } = chargeMasterSlice.actions;
export default chargeMasterSlice.reducer;
