import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
    getCustomerCategoryListAPI,
    getActiveCustomerCategoriesAPI,
    getCustomerCategoryByIdAPI,
    createCustomerCategoryAPI,
    updateCustomerCategoryAPI,
    deleteCustomerCategoryAPI,
    CustomerCategoryItem
} from "./customerCategoryService";
import { extraReducer } from "@/src/services";
import { fulfilledState } from "@/src/constants/common-constants";
import { RootState } from "@/src/store";

// ── Thunks ────────────────────────────────────────────────────────────────────

export const getCustomerCategoryPagination = createAsyncThunk(
    "customerCategory/getList",
    async (data: any, { rejectWithValue }) => {
        try {
            return await getCustomerCategoryListAPI(data);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to load customer categories");
        }
    }
);

export const getActiveCustomerCategories = createAsyncThunk(
    "customerCategory/getActive",
    async (_, { rejectWithValue }) => {
        try {
            return await getActiveCustomerCategoriesAPI();
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to load active customer categories");
        }
    }
);

export const getCustomerCategoryById = createAsyncThunk(
    "customerCategory/getById",
    async (id: string | number, { rejectWithValue }) => {
        try {
            return await getCustomerCategoryByIdAPI(id);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to load customer category details");
        }
    }
);

export const createCustomerCategory = createAsyncThunk(
    "customerCategory/create",
    async (data: any, { rejectWithValue }) => {
        try {
            return await createCustomerCategoryAPI(data);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to create customer category");
        }
    }
);

export const updateCustomerCategory = createAsyncThunk(
    "customerCategory/update",
    async ({ id, data }: { id: string | number; data: any }, { rejectWithValue }) => {
        try {
            return await updateCustomerCategoryAPI(id, data);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to update customer category");
        }
    }
);

export const deleteCustomerCategory = createAsyncThunk(
    "customerCategory/delete",
    async (id: string | number, { rejectWithValue }) => {
        try {
            return await deleteCustomerCategoryAPI(id);
        } catch (error: any) {
            return rejectWithValue(error?.message || "Failed to delete customer category");
        }
    }
);

// ── Slice ─────────────────────────────────────────────────────────────────────

interface CustomerCategoryState {
    customer_category_list: {
        data: CustomerCategoryItem[];
        totalRecords: number;
        totalPages: number;
        currentPage: number;
        isLoading: boolean;
        error: string | null;
    };
    active_customer_categories: {
        data: CustomerCategoryItem[];
        isLoading: boolean;
        error: string | null;
    };
    customer_category_single: {
        data: CustomerCategoryItem | null;
        isLoading: boolean;
        error: string | null;
    };
}

const initialState: CustomerCategoryState = {
    customer_category_list: {
        data: [],
        totalRecords: 0,
        totalPages: 0,
        currentPage: 1,
        isLoading: false,
        error: null,
    },
    active_customer_categories: {
        data: [],
        isLoading: false,
        error: null,
    },
    customer_category_single: {
        data: null,
        isLoading: false,
        error: null,
    },
};

const customerCategorySlice = createSlice({
    name: "customerCategory",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        extraReducer(getCustomerCategoryPagination, "customer_category_list", fulfilledState[2])(builder);
        extraReducer(getActiveCustomerCategories, "active_customer_categories", fulfilledState[1])(builder);
        extraReducer(getCustomerCategoryById, "customer_category_single", fulfilledState[0])(builder);
        extraReducer(createCustomerCategory, null, null)(builder);
        extraReducer(updateCustomerCategory, null, null)(builder);
        extraReducer(deleteCustomerCategory, null, null)(builder);
    },
});

// ── Selectors ─────────────────────────────────────────────────────────────────

export const selectCustomerCategoryList = (state: RootState) => state.customerCategory?.customer_category_list?.data || [];
export const selectCustomerCategoryLoading = (state: RootState) => state.customerCategory?.customer_category_list?.isLoading || false;
export const selectCustomerCategoryTotalRecords = (state: RootState) => state.customerCategory?.customer_category_list?.totalRecords || 0;
export const selectActiveCustomerCategories = (state: RootState) => state.customerCategory?.active_customer_categories?.data || [];
export const selectActiveCustomerCategoriesLoading = (state: RootState) => state.customerCategory?.active_customer_categories?.isLoading || false;
export const selectCustomerCategorySingle = (state: RootState) => state.customerCategory?.customer_category_single?.data || null;

export default customerCategorySlice.reducer;
