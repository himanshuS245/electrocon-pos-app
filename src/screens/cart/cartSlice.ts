import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { cartActivity, cartAttach, cartCancel, cartDetach, cartItemDelete, cartNumber, cartStatus, cartSubmit, cartSummary, cartTokenScan, convertCartToSO, getCartItemById, getCartItems, getCartList, getCartOrder, getCartOrderOnView } from "./cartService";
import { extraReducer } from "@/src/services";
import { fulfilledState } from "@/src/constants/common-constants";
import { RootState } from "@/src/store";

export const GetCartList = createAsyncThunk(
    "cart/cart-list",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getCartList(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || 'Failed to fetch cart token');
        }
    }
);

export const GetCartOrder = createAsyncThunk(
    "cart/cart-order",
    async (code: string, { rejectWithValue }) => {
        try {
            let res = await getCartOrder(code);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || 'Failed to fetch cart token');
        }
    }
);

export const GetCartOrderView = createAsyncThunk(
    "cart/cart-order-view",
    async (id: string | number, { rejectWithValue }) => {
        try {
            let res = await getCartOrderOnView(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || 'Failed to fetch cart token');
        }
    }
);

export const GetCartStoreItems = createAsyncThunk(
    "cart/cart-store-items",
    async (id: string | number, { rejectWithValue }) => {
        try {
            let res = await getCartItems(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || 'Failed to fetch cart token');
        }
    }
);

export const ScanCartToken = createAsyncThunk(
    "cart/cart-token-scan",
    async (token: string, { rejectWithValue }) => {
        try {
            let res = await cartTokenScan(token);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || 'Failed to fetch cart token');
        }
    }
);

export const GetCartItemById = createAsyncThunk(
    "cart/cart-items-by-id",
    async (id: string | number, { rejectWithValue }) => {
        try {
            let res = await getCartItemById(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || 'Failed to fetch cart token');
        }
    }
);

export const CartSubmit = createAsyncThunk(
    "cart/cart-submit",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await cartSubmit(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || 'Failed to fetch cart token');
        }
    }
);

export const CartItemDelete = createAsyncThunk(
    "cart/cart-item-delete",
    async (id: string | number, { rejectWithValue }) => {
        try {
            let res = await cartItemDelete(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || 'Failed to fetch cart token');
        }
    }
);

export const CartCancel = createAsyncThunk(
    "cart/cart-cancel",
    async (id: string | number, { rejectWithValue }) => {
        try {
            let res = await cartCancel(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || 'Failed to fetch cart token');
        }
    }
);

export const CartSummary = createAsyncThunk(
    "cart/cart-summary",
    async ({ id, data }: { id: string | number, data: any }, { rejectWithValue }) => {
        try {
            let res = await cartSummary(id, data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || 'Failed to fetch cart token');
        }
    }
);

export const CartActivity = createAsyncThunk(
    "cart/cart-activity",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await cartActivity(data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || 'Failed to fetch cart token');
        }
    }
);

export const CartStatus = createAsyncThunk(
    "cart/cart-status",
    async (_, { rejectWithValue }) => {
        try {
            let res = await cartStatus();
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || 'Failed to fetch cart token');
        }
    }
);

export const CartNumber = createAsyncThunk(
    "cart/cart-number",
    async (_, { rejectWithValue }) => {
        try {
            let res = await cartNumber();
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || 'Failed to fetch cart token');
        }
    }
);

export const CartAttach = createAsyncThunk(
    "cart/cart-attach",
    async ({ id, data }: { id: string | number, data: any }, { rejectWithValue }) => {
        try {
            let res = await cartAttach(id, data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || 'Failed to fetch cart token');
        }
    }
);

export const CartDetach = createAsyncThunk(
    "cart/cart-detach",
    async (id: string | number, { rejectWithValue }) => {
        try {
            let res = await cartDetach(id);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || 'Failed to fetch cart token');
        }
    }
);

export const ConvertCartToSO = createAsyncThunk(
    "cart/cart-convert-to-so",
    async ({ cart_id, data }: { cart_id: string | number, data: any }, { rejectWithValue }) => {
        try {
            let res = await convertCartToSO(cart_id, data);
            return res;
        } catch (error: any) {
            return rejectWithValue(error?.message || 'Failed to fetch cart token');
        }
    }
);

interface CartState {
    cart_list: { isLoading: boolean; data: any[]; totalRecords: number };
    cart_number: { isLoading: boolean; data: any[] };
    activity: { isLoading: boolean; data: any[]; totalRecords: number, totalPages: number, currentPage: number };
    cart_items: { isLoading: boolean; data: any[] };
    cart_status: { isLoading: boolean; data: any[] };
    cart: { isLoading: boolean; data: any };
    cart_store_items: { isLoading: boolean; data: any };
}

const initialValue: CartState = {
    cart_list: { isLoading: false, data: [], totalRecords: 0 },
    cart_number: { isLoading: false, data: [] },
    activity: { isLoading: false, data: [], totalRecords: 0, totalPages: 0, currentPage: 0 },
    cart_items: { isLoading: false, data: [] },
    cart_status: { isLoading: false, data: [] },
    cart: { isLoading: false, data: {} },
    cart_store_items: { isLoading: false, data: {} }
};

const CartSlice = createSlice({
    name: "cart",
    initialState: initialValue,
    reducers: {
        removeCartOrderDataLocally: (state, action) => {
            state.cart.data = {};
        },
        clearActivityDataLocally: (state, action) => {
            state.activity.data = [];
        },
        cartTokenDetachLocally: (state, action) => {
            state.activity.data = [];
        },
    },
    extraReducers: (builder) => {
        extraReducer(GetCartList, "cart_list", fulfilledState[2])(builder),
            extraReducer(CartSubmit, null, null)(builder),
            extraReducer(CartCancel, null, null)(builder),
            extraReducer(GetCartOrder, "cart", fulfilledState[0])(builder),
            extraReducer(GetCartOrderView, "cart", fulfilledState[1])(builder),
            extraReducer(GetCartStoreItems, "cart_store_items", fulfilledState[1])(builder),
            extraReducer(CartStatus, "cart_status", fulfilledState[1])(builder),
            extraReducer(CartNumber, "cart_number", fulfilledState[1])(builder),
            extraReducer(CartActivity, "activity", fulfilledState[2])(builder),
            extraReducer(GetCartItemById, "cart_items", fulfilledState[2])(builder),
            extraReducer(ScanCartToken, "cart_items", fulfilledState[2])(builder);
    },
});

export const cart_list = (state: RootState) => state.cart?.cart_list?.data;
export const cart_list_record = (state: RootState) => state.cart?.cart_list?.totalRecords;
export const cart_list_loading = (state: RootState) => state.cart?.cart_list?.isLoading;

export const cart_store_items = (state: RootState) => state.cart?.cart_store_items?.data;
export const cart_store_items_loading = (state: RootState) => state.cart?.cart_store_items?.isLoading;

export const cart_items = (state: RootState) => state.cart?.cart_items?.data;
export const cart_items_loading = (state: RootState) => state.cart?.cart_items?.isLoading;

export const cart_status = (state: RootState) => state.cart?.cart_status?.data;
export const cart_status_loading = (state: RootState) => state.cart?.cart_status?.isLoading;

export const cart_number = (state: RootState) => state.cart?.cart_number?.data;
export const cart_number_loading = (state: RootState) => state.cart?.cart_number?.isLoading;

export const cart = (state: RootState) => state.cart?.cart?.data;
export const cart_loading = (state: RootState) => state.cart?.cart?.isLoading;

export const activity = (state: RootState) => state.cart?.activity?.data;
export const activity_records = (state: RootState) => state.cart?.activity?.totalRecords;
export const activity_current = (state: RootState) => state.cart?.activity?.currentPage;
export const activity_totalPage = (state: RootState) => state.cart?.activity?.totalPages;
export const activity_loading = (state: RootState) => state.cart?.activity?.isLoading;

export const { removeCartOrderDataLocally, clearActivityDataLocally } = CartSlice.actions;

export default CartSlice.reducer;