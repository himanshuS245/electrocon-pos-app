import { fulfilledState } from '@constants/common-constants';
import extraReducer from '@services/extraReducer';
import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { createUom, getSingleUom, getUom, getUomConversionById, getUomConversions, getUomList, importUomApi, removeUom, updateUom, updateUomStatus, deleteProductUom, getConvertedQuantityService } from './uomService';
import { RootState } from '@store';

interface UomState {
  uom_list: {
    data: any[];
    totalRecords: number;
    isLoading: boolean;
    error: string | null;
  };
  uom_dd: {
    data: any[];
    isLoading: boolean;
    error: string | null;
  };
  uom: {
    data: any;
    isLoading: boolean;
    error: string | null;
  };
  uom_conversions: {
    data: any[];
    isLoading: boolean;
    error: string | null;
  };
  uom_conversion_detail: {
    data: any;
    isLoading: boolean;
    error: string | null;
  };
  converted_quantity: {
    data: any;
    isLoading: boolean;
    error: string | null;
  };
}

const initialState: UomState = {
  uom_list: { data: [], totalRecords: 0, isLoading: false, error: null },
  uom_dd: { data: [], isLoading: false, error: null },
  uom: { data: null, isLoading: false, error: null },
  uom_conversions: { data: [], isLoading: false, error: null },
  uom_conversion_detail: { data: null, isLoading: false, error: null },
  converted_quantity: { data: null, isLoading: false, error: null },
};

export const fetchUomList = createAsyncThunk(
  'uom/fetchList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await getUomList(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const fetchUomDD = createAsyncThunk(
  'uom/fetchDD',
  async (_, { rejectWithValue }) => {
    try {
      return await getUom();
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const fetchSingleUom = createAsyncThunk(
  'uom/fetchSingle',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await getSingleUom(id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const createUomAction = createAsyncThunk(
  'uom/create',
  async (data: any, { rejectWithValue }) => {
    try {
      return await createUom(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const updateUomAction = createAsyncThunk(
  'uom/update',
  async ({ id, data }: { id: number | string; data: any }, { rejectWithValue }) => {
    try {
      return await updateUom(id, data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const removeUomAction = createAsyncThunk(
  'uom/remove',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await removeUom(id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const updateUomStatusAction = createAsyncThunk(
  'uom/updateStatus',
  async (data: { uom_id: number; is_active: number }, { rejectWithValue }) => {
    try {
      return await updateUomStatus(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const importUomAction = createAsyncThunk(
  'uom/import',
  async (data: FormData, { rejectWithValue }) => {
    try {
      return await importUomApi(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const fetchUomConversions = createAsyncThunk(
  'uom/fetchConversions',
  async (uom_id: number | string, { rejectWithValue }) => {
    try {
      return await getUomConversions(uom_id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const fetchUomConversionDetail = createAsyncThunk(
  'uom/fetchConversionDetail',
  async (data: { from_uom_id: string; to_uom_id: string }, { rejectWithValue }) => {
    try {
      const response = await getUomConversionById(data);
      return response;
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const deleteProductUomAction = createAsyncThunk(
  'uom/deleteProductUom',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await deleteProductUom(id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const GetConvertedQuantity = createAsyncThunk(
  'uom/getConvertedQuantity',
  async ({ id, data }: { id: number | string; data: any }, { rejectWithValue }) => {
    try {
      return await getConvertedQuantityService(id, data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

const uomSlice = createSlice({
  name: 'uom',
  initialState,
  reducers: {
    updateUomStatusLocally: (state, action: PayloadAction<{ uom_id: number; is_active: number }>) => {
      const { uom_id, is_active } = action.payload;
      const index = state.uom_list.data.findIndex((u: any) => u.uom_id === uom_id);
      if (index !== -1) {
        state.uom_list.data[index].is_active = is_active;
      }
    },
  },
  extraReducers: (builder) => {
    extraReducer(fetchUomList, 'uom_list', fulfilledState[2])(builder);
    extraReducer(fetchUomDD, 'uom_dd', fulfilledState[1])(builder);
    extraReducer(fetchSingleUom, 'uom', fulfilledState[1])(builder);
    extraReducer(fetchUomConversions, 'uom_conversions', fulfilledState[1])(builder);
    extraReducer(fetchUomConversionDetail, 'uom_conversion_detail', fulfilledState[1])(builder);
    extraReducer(createUomAction, null, null)(builder);
    extraReducer(updateUomAction, null, null)(builder);
    extraReducer(removeUomAction, null, null)(builder);
    extraReducer(updateUomStatusAction, null, null)(builder);
    extraReducer(importUomAction, null, null)(builder);
    extraReducer(deleteProductUomAction, null, null)(builder);
    extraReducer(GetConvertedQuantity, 'converted_quantity', fulfilledState[1])(builder);
  },
});

// Selectors
export const uomListData = (state: RootState) => state.uom.uom_list.data;
export const uomListLoading = (state: RootState) => state.uom.uom_list.isLoading;
export const uomListRecords = (state: RootState) => state.uom.uom_list.totalRecords;

export const uomDDData = (state: RootState) => state.uom.uom_dd.data;
export const uomDDLoading = (state: RootState) => state.uom.uom_dd.isLoading;

export const singleUomData = (state: RootState) => state.uom.uom.data;
export const singleUomLoading = (state: RootState) => state.uom.uom.isLoading;

export const uomConversionsData = (state: RootState) => state.uom.uom_conversions.data;
export const uomConversionsLoading = (state: RootState) => state.uom.uom_conversions.isLoading;

export const uomConversionDetailData = (state: RootState) => state.uom.uom_conversion_detail.data;
export const uomConversionDetailLoading = (state: RootState) => state.uom.uom_conversion_detail.isLoading;

export const converted_quantity = (state: RootState) => state.uom.converted_quantity.data;
export const converted_quantity_loading = (state: RootState) => state.uom.converted_quantity.isLoading;

export const { updateUomStatusLocally } = uomSlice.actions;
export default uomSlice.reducer;
