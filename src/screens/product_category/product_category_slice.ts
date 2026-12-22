import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import extraReducer from "../../services/extraReducer";
import { createProductCat, getProductCat, singleProductCat, updateProductCat, deleteProductCat, getProductCatPagi, activeProductCatApi, importCategoryApi } from "./product_category_service";
import { fulfilledState } from "../../constants/common-constants";
import { RootState } from "@store";

export const getAllProductCat = createAsyncThunk(
    "product_category/get-product-cat-list",
    async (_, { rejectWithValue }) => {
        try {
            let res = await getProductCat();
            return res;
        } catch (error: any) {
            return rejectWithValue(error);
        }
    }
);

export const getAllProductCatPagination = createAsyncThunk(
    "product_category/get-product-cat-list-pagination",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getProductCatPagi(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error);
        }
    }
);

export const createProductCategory = createAsyncThunk(
    "product_category/create-product-cat",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await createProductCat(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error);
        }
    }
);

export const deleteProductCategory = createAsyncThunk(
    "product_category/delete-product-cat",
    async (id: any, { rejectWithValue }) => {
        try {
            let res = await deleteProductCat(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error);
        }
    }
);

export const getProductCatById = createAsyncThunk(
    "product_category/get-single-product-cat",
    async (id: any, { rejectWithValue }) => {
        try {
            let res = await singleProductCat(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error);
        }
    }
);

export const updateProductCategory = createAsyncThunk(
    "product_category/update-product-cat",
    async (data: any, { rejectWithValue }) => {
        try {
            const { category_id, ...rest } = data;
            let res = await updateProductCat(category_id, rest);
            return res;
        } catch (error: any) {
            return rejectWithValue(error);
        }
    }
);

export const activeProductCat = createAsyncThunk(
    "product_category/product_category-active",
    async (payload: any, { rejectWithValue }) => {
        try {
            let res = await activeProductCatApi(payload);
            return res;
        } catch (error: any) {
            return rejectWithValue(error);
        }
    }
);

export const importCategoryAsyncThunk = createAsyncThunk(
    "product_category/import-category",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await importCategoryApi(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error);
        }
    }
);

interface ProductCategoryState {
    productCat_list: { isLoading: boolean; data: any[] };
    productCat_list_pagi: { isLoading: boolean; data: any[]; totalRecords: number };
    productCat: { isLoading: boolean; data: any };
}

const initialValue: ProductCategoryState = {
    productCat_list: { isLoading: false, data: [] },
    productCat_list_pagi: { isLoading: false, data: [], totalRecords: 0 },
    productCat: { isLoading: false, data: {} }
};

const product_category_slice = createSlice({
    name: "product_category",
    initialState: initialValue,
    reducers: {
        updateCategoryStatusLocally: (state, action) => {
            const { category_id, is_active } = action.payload;
            const index = state.productCat_list_pagi.data.findIndex(
                (cat: any) => cat.category_id === category_id
            );
            if (index !== -1) {
                state.productCat_list_pagi.data[index].is_active = is_active;
            }
        }
    },
    extraReducers: (builder) => {
        extraReducer(getAllProductCat, "productCat_list", fulfilledState[1])(builder);
        extraReducer(getAllProductCatPagination, "productCat_list_pagi", fulfilledState[2])(builder);
        extraReducer(createProductCategory, null, null)(builder);
        extraReducer(deleteProductCategory, null, null)(builder);
        extraReducer(getProductCatById, "productCat", fulfilledState[0])(builder);
        extraReducer(updateProductCategory, null, null)(builder);
    },
});

export const product_cats_pagi = (state: RootState) => state.product_category?.productCat_list_pagi?.data;
export const product_cats_pagi_records = (state: RootState) => state.product_category?.productCat_list_pagi?.totalRecords;
export const product_cats_pagi_loading = (state: RootState) => state.product_category?.productCat_list_pagi?.isLoading;
export const product_cats = (state: RootState) => state.product_category?.productCat_list?.data;
export const product_cats_loading = (state: RootState) => state.product_category?.productCat_list?.isLoading;
export const product_cat_single = (state: RootState) => state.product_category?.productCat?.data;
export const product_cat_single_loading = (state: RootState) => state.product_category?.productCat?.isLoading;

export const { updateCategoryStatusLocally } = product_category_slice.actions;

export default product_category_slice.reducer;