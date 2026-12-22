import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import extraReducer from '@services/extraReducer';
import productGstRevisedService from './productGstRevisedService';
import { fulfilledState } from '@constants/common-constants';
import { RootState } from '@store';

export const getAllProductGstRevisedPagination = createAsyncThunk(
  'productGstRevised/getAllProductGstRevisedPagination',
  async (data: any, { rejectWithValue }) => {
    try {
      return await productGstRevisedService.getProductGstRevisedPagi(data);
    } catch (error: any) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const createNewProductGstRevised = createAsyncThunk(
  'productGstRevised/createNewProductGstRevised',
  async (data: any, { rejectWithValue }) => {
    try {
      return await productGstRevisedService.createProductGstRevised(data);
    } catch (error: any) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const updateProductGstRevisedById = createAsyncThunk(
  'productGstRevised/updateProductGstRevisedById',
  async ({ id, data }: { id: any; data: any }, { rejectWithValue }) => {
    try {
      return await productGstRevisedService.updateProductGstRevised(id, data);
    } catch (error: any) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const deleteProductGstRevisedById = createAsyncThunk(
  'productGstRevised/deleteProductGstRevisedById',
  async (id: any, { rejectWithValue }) => {
    try {
      return await productGstRevisedService.deleteProductGstRevised(id);
    } catch (error: any) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const getSingleProductGstRevised = createAsyncThunk(
  'productGstRevised/getSingleProductGstRevised',
  async (id: any, { rejectWithValue }) => {
    try {
      return await productGstRevisedService.singleProductGstRevised(id);
    } catch (error: any) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const getActiveProductsAction = createAsyncThunk(
  'productGstRevised/activeProducts',
  async (_, { rejectWithValue }) => {
    try {
      return await productGstRevisedService.getActiveProducts();
    } catch (error: any) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

interface ProductGstRevisedState {
  gstRevisedPagi: { data: any[]; totalRecords: number; isLoading: boolean; error: any };
  singleGstRevised: { data: any; isLoading: boolean; error: any };
  activeProducts: { data: any[]; isLoading: boolean; error: any };
  createLoading: boolean;
  updateLoading: boolean;
  deleteLoading: boolean;
}

const initialState: ProductGstRevisedState = {
  gstRevisedPagi: { data: [], totalRecords: 0, isLoading: false, error: null },
  singleGstRevised: { data: null, isLoading: false, error: null },
  activeProducts: { data: [], isLoading: false, error: null },
  createLoading: false,
  updateLoading: false,
  deleteLoading: false,
};

const productGstRevisedSlice = createSlice({
  name: 'productGstRevised',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    extraReducer(getAllProductGstRevisedPagination, 'gstRevisedPagi', fulfilledState[2])(builder);
    extraReducer(getSingleProductGstRevised, 'singleGstRevised', fulfilledState[0])(builder);
    extraReducer(getActiveProductsAction, 'activeProducts', fulfilledState[1])(builder);

    builder
      .addCase(createNewProductGstRevised.pending, (state) => { state.createLoading = true; })
      .addCase(createNewProductGstRevised.fulfilled, (state) => { state.createLoading = false; })
      .addCase(createNewProductGstRevised.rejected, (state) => { state.createLoading = false; })
      
      .addCase(updateProductGstRevisedById.pending, (state) => { state.updateLoading = true; })
      .addCase(updateProductGstRevisedById.fulfilled, (state) => { state.updateLoading = false; })
      .addCase(updateProductGstRevisedById.rejected, (state) => { state.updateLoading = false; })
      
      .addCase(deleteProductGstRevisedById.pending, (state) => { state.deleteLoading = true; })
      .addCase(deleteProductGstRevisedById.fulfilled, (state) => { state.deleteLoading = false; })
      .addCase(deleteProductGstRevisedById.rejected, (state) => { state.deleteLoading = false; });
  },
});

// Selectors
export const productGstRevised_pagi = (state: RootState) => state.productGstRevised.gstRevisedPagi.data;
export const productGstRevised_pagi_records = (state: RootState) => state.productGstRevised.gstRevisedPagi.totalRecords;
export const productGstRevised_pagi_loading = (state: RootState) => state.productGstRevised.gstRevisedPagi.isLoading;
export const productGstRevised_single = (state: RootState) => state.productGstRevised.singleGstRevised.data;
export const productGstRevised_single_loading = (state: RootState) => state.productGstRevised.singleGstRevised.isLoading;
export const productGstRevised_active_products = (state: RootState) => state.productGstRevised.activeProducts.data;
export const productGstRevised_active_loading = (state: RootState) => state.productGstRevised.activeProducts.isLoading;

export default productGstRevisedSlice.reducer;
