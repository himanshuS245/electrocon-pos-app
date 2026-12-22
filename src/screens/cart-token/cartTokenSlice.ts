import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { extraReducer } from '@/src/services';
import { fulfilledState } from '@/src/constants/common-constants';
import { changeStatusCartToken, createCartToken, editCartToken, getCartTokens, removeCartToken, singleCartToken } from './cartTokenService';
// import { RootState } from '@/src/store'; // Removed to avoid circular dependency

interface CartTokenState {
    cart_token_list: {
        data: any[];
        totalRecords: number;
        isLoading: boolean;
        error: string | null;
    };
    cart_token_single: {
        data: any | null;
        isLoading: boolean;
        error: string | null;
    };
}

export const GetCartTokens = createAsyncThunk(
    "cart_token/get-cart-token",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getCartTokens(data);
            return res;
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Failed to fetch cart token');
        }
    }
);

export const CreateCartToken = createAsyncThunk(
    "cart_token/create-cart-token",
    async (data, { rejectWithValue }) => {
        try {
            let res = await createCartToken(data);
            return res;
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Failed to create cart token');
        }
    }
);

export const UpdateCartToken = createAsyncThunk(
    "cart_token/edit-cart-token",
    async (data: any, { rejectWithValue }) => {
        try {

            let res = await editCartToken(data.id, data.data);
            return res;
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Failed to udpate cart token');
        }
    }
);

export const ChangeStatusCartToken = createAsyncThunk(
    "cart_token/status-change-cart-token",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await changeStatusCartToken(data.cart_token_id, data);
            return res;
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Failed to update status of cart token');
        }
    }
);

export const SingleCartToken = createAsyncThunk(
    "cart_token/single-cart-token",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await singleCartToken(id);
            return res;
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Failed to fetch cart token');
        }
    }
);

export const RemoveCartToken = createAsyncThunk(
    "cart_token/remove-cart-token",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await removeCartToken(id);
            return res;
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Failed to delete cart token');
        }
    }
);

const initialValue: CartTokenState = {
    cart_token_list: { isLoading: false, data: [], totalRecords: 0, error: null },
    cart_token_single: { isLoading: false, data: {}, error: null },
};

const CartTokenSlice = createSlice({
    name: "cart_token",
    initialState: initialValue,
    reducers: {
        updateCartTokenStatusLocally: (state, action) => {
            const { cart_token_id, is_active } = action.payload;
            const index = state.cart_token_list.data.findIndex(cart_token => cart_token.cart_token_id === cart_token_id);
            if (index !== -1) {
                state.cart_token_list.data[index].is_active = is_active;
            }
        },
        clearCartToken: (state) => {
            state.cart_token_single.data = null;
            state.cart_token_single.error = null;
        },
    },
    extraReducers: (builder) => {
        extraReducer(GetCartTokens, "cart_token_list", fulfilledState[2])(builder),
            extraReducer(SingleCartToken, "cart_token_single", fulfilledState[0])(builder);
    },
});

export const cart_token_list = (state: any) => state.cart_token?.cart_token_list?.data;
export const cart_token_list_record = (state: any) => state.cart_token?.cart_token_list?.totalRecords;
export const cart_token_list_loading = (state: any) => state.cart_token?.cart_token_list?.isLoading;

export const cart_token_single = (state: any) => state.cart_token?.cart_token_single?.data;
export const cart_token_single_loading = (state: any) => state.cart_token?.cart_token_single?.isLoading;

export const { updateCartTokenStatusLocally, clearCartToken } = CartTokenSlice.actions;

export default CartTokenSlice.reducer;