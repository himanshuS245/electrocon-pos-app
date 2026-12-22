import { fulfilledState } from '@constants/common-constants';
import extraReducer from '@services/extraReducer';
import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { RootState } from '@store';
import {
  getVariant,
  getVariantAllowUOMService,
  getVariantByProductId,
  getVariantByProductIdPagi,
  createVariant,
  deleteVariant,
  singleVariant,
  updateVariant,
  activeVariantApi,
  getVariantPrint,
  getProductPrint,
  getSearchVariant,
  getSearchVariantPO,
  getSearchVariantGRN,
  getSearchStockService,
  getSearchVariantPOReturn,
  getSearchVariantSOReturn,
} from './variantService';
import { generateBarcodeSvg } from '@/src/utils/barcodeUtils';

interface VariantState {
  variants: {
    data: any[];
    isLoading: boolean;
  };
  variants_print: {
    data: any[];
    isLoading: boolean;
  };
  products_print: {
    data: any[];
    isLoading: boolean;
  };
  variants_pagi: {
    data: any[];
    totalRecords: number;
    isLoading: boolean;
  };
  variant: {
    data: any;
    isLoading: boolean;
  };
}

const initialState: VariantState = {
  variants: { data: [], isLoading: false },
  variants_print: { data: [], isLoading: false },
  products_print: { data: [], isLoading: false },
  variants_pagi: { data: [], totalRecords: 0, isLoading: false },
  variant: { data: null, isLoading: false },
};

export const getAllVariants = createAsyncThunk(
  'variant/get-variant-list',
  async (_, { rejectWithValue }) => {
    try {
      return await getVariant();
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const getVariantAllowUOM = createAsyncThunk(
  'variant/get-variant-allow-uom',
  async (id: any, { rejectWithValue }) => {
    try {
      return await getVariantAllowUOMService(id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const getAllVariantOfProduct = createAsyncThunk(
  'variant/get-variant-list-byproduct',
  async (id: any, { rejectWithValue }) => {
    try {
      return await getVariantByProductId(id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const getAllVariantOfProductPagi = createAsyncThunk(
  'variant/get-variant-list-byproduct-pagi',
  async (data: { id: any; data: any }, { rejectWithValue }) => {
    try {
      return await getVariantByProductIdPagi(data.id, data.data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const GetSearchVariant = createAsyncThunk(
  'variant/get-search-variant-so',
  async (data: any, { rejectWithValue }) => {
    try {
      return await getSearchVariant(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const GetSearchVariantPO = createAsyncThunk(
  'variant/get-search-variant-po',
  async (data: any, { rejectWithValue }) => {
    try {
      return await getSearchVariantPO(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const GetSearchVariantGRN = createAsyncThunk(
  'variant/get-search-variant-grn',
  async (data: any, { rejectWithValue }) => {
    try {
      return await getSearchVariantGRN(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const GetSearchVariantPOReturn = createAsyncThunk(
  'variant/get-search-variant-po-return',
  async (data: any, { rejectWithValue }) => {
    try {
      return await getSearchVariantPOReturn(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const GetSearchVariantSOReturn = createAsyncThunk(
  'variant/get-search-variant-so-return',
  async (data: any, { rejectWithValue }) => {
    try {
      return await getSearchVariantSOReturn(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const GetSearchStock = createAsyncThunk(
  'variant/get-search-stock',
  async (data: any, { rejectWithValue }) => {
    try {
      return await getSearchStockService(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const createNewVariant = createAsyncThunk(
  'variant/create-variant',
  async (data: any, { rejectWithValue }) => {
    try {
      return await createVariant(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const removeVariantAction = createAsyncThunk(
  'variant/delete-variant',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await deleteVariant(id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const getSingleVariant = createAsyncThunk(
  'variant/get-single-variant',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await singleVariant(id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const editVariant = createAsyncThunk(
  'variant/update-variant',
  async (data: { id: number | string; data: any }, { rejectWithValue }) => {
    try {
      return await updateVariant(data.id, data.data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const activeVariant = createAsyncThunk(
  'variant/variant-active',
  async (payload: { variant_id: number; is_active: number }, { rejectWithValue }) => {
    try {
      return await activeVariantApi(payload);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const fetchVariantPrint = createAsyncThunk(
  'variant/get-variant-print',
  async (ids: string, { rejectWithValue }) => {
    try {
      let res = await getVariantPrint(ids);

      const processedData = res.data.map((item: any) => {
        if (item.selling_code) {
          try {
            let text = item.selling_code;
            let canvas = generateBarcodeSvg(text, {
              format: 'CODE128',
              width: 2,
              height: 50,
              displayValue: false,
              margin: 5,
            });
            item.barcodeSvg = canvas;
          } catch (error: any) {
            item.barcodeSvg = null;
          }
        } else {
          item.barcodeSvg = null;
        }
        return item;
      });

      return processedData;
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);


export const fetchProductPrint = createAsyncThunk(
  "variant/get-product-print",
  async (ids: string, thunkAPI) => {
    try {
      let res = await getProductPrint(ids);

      const processedData = res.data.map((item: any) => {
        if (item.selling_code) {
          try {
            let text = item.selling_code;
            let canvas = generateBarcodeSvg(text, {
              format: 'CODE128',
              width: 2,
              height: 50,
              displayValue: false,
              margin: 5,
            });
            item.barcodeSvg = canvas;
          } catch (error: any) {
            item.barcodeSvg = null;
          }
        } else {
          item.barcodeSvg = null;
        }
        return item;
      });

      return processedData;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(
        error.message || "Error From GetProductPrint slice"
      );
    }
  }
);

const variantSlice = createSlice({
  name: 'variant',
  initialState,
  reducers: {
    updateVariantStatusLocally: (state, action: PayloadAction<{ variant_id: number; is_active: number }>) => {
      const { variant_id, is_active } = action.payload;
      const index = state.variants_pagi.data.findIndex((v: any) => v.variant_id === variant_id);
      if (index !== -1) {
        state.variants_pagi.data[index].is_active = is_active;
      }
    },
    clearSingleVariant: (state) => {
      state.variant.data = null;
    },
  },
  extraReducers: (builder) => {
    extraReducer(getAllVariants, 'variants', fulfilledState[1])(builder);
    extraReducer(getAllVariantOfProduct, 'variants', fulfilledState[1])(builder);
    extraReducer(getAllVariantOfProductPagi, 'variants_pagi', fulfilledState[2])(builder);
    extraReducer(getSingleVariant, 'variant', fulfilledState[1])(builder);
    extraReducer(fetchProductPrint, 'products_print', fulfilledState[1])(builder),
      extraReducer(fetchVariantPrint, 'variants_print', fulfilledState[1])(builder);

    extraReducer(createNewVariant, null, null)(builder);
    extraReducer(editVariant, null, null)(builder);
    extraReducer(removeVariantAction, null, null)(builder);
    extraReducer(activeVariant, null, null)(builder);
  },
});

export const variants_list = (state: RootState) => state.variant.variants.data;
export const variants_list_loading = (state: RootState) => state.variant.variants.isLoading;

export const variants_list_pagi = (state: RootState) => state.variant.variants_pagi.data;
export const variants_list_pagi_loading = (state: RootState) => state.variant.variants_pagi.isLoading;
export const variants_list_pagi_records = (state: RootState) => state.variant.variants_pagi.totalRecords;

export const single_variant = (state: RootState) => {
  const data = state.variant.variant.data;
  return Array.isArray(data) ? data[0] : data;
};
export const single_variant_loading = (state: RootState) => state.variant.variant.isLoading;

export const variants_print_data = (state: RootState) => state.variant.variants_print.data;
export const variants_print_loading = (state: RootState) => state.variant.variants_print.isLoading;

export const products_print_data = (state: RootState) => state.variant.products_print.data;
export const products_print_loading = (state: RootState) => state.variant.products_print.isLoading;

export const { updateVariantStatusLocally, clearSingleVariant } = variantSlice.actions;
export default variantSlice.reducer;
