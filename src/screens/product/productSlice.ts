import { fulfilledState } from '@constants/common-constants';
import extraReducer from '@services/extraReducer';
import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { RootState } from '@store';
import {
  getProduct,
  getProductPagi,
  createProduct,
  deleteProduct,
  singleProduct,
  updateProduct,
  searchProduct,
  searchProductSO,
  activeProductApi,
  productByCategory,
  importProductApi,
  generateProductCode
} from './productService';
import userService from '../user/userService';

interface ProductState {
  products: {
    data: any[];
    isLoading: boolean;
  };
  products_pagi: {
    data: any[];
    totalRecords: number;
    isLoading: boolean;
  };
  product: {
    data: any;
    isLoading: boolean;
  };
  generated_code: {
    data: string | null;
    isLoading: boolean;
  };
}

const initialState: ProductState = {
  products: { data: [], isLoading: false },
  products_pagi: { data: [], totalRecords: 0, isLoading: false },
  product: { data: null, isLoading: false },
  generated_code: { data: null, isLoading: false },
};

export const getAllProducts = createAsyncThunk(
  'product/get-product-list',
  async (_, { rejectWithValue }) => {
    try {
      return await getProduct();
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const getAllProductsPagination = createAsyncThunk(
  'product/get-product-list-pagination',
  async (data: any, { rejectWithValue }) => {
    try {
      return await getProductPagi(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const createNewProduct = createAsyncThunk(
  'product/create-product',
  async (data: any, { rejectWithValue }) => {
    try {
      return await createProduct(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const removeProduct = createAsyncThunk(
  'product/delete-product',
  async (id: number | string, { rejectWithValue }) => {
    try {
      const res = await deleteProduct(id);
      return res;
    } catch (error: any) {
      return rejectWithValue(error);
    }
  }
);

export const getSingleProduct = createAsyncThunk(
  'product/get-single-product',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await singleProduct(id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const editProduct = createAsyncThunk(
  'product/update-product',
  async ({ id, data }: { id: number | string; data: any }, { rejectWithValue }) => {
    try {
      return await updateProduct(id, data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const searchAllProducts = createAsyncThunk(
  'product/search-product',
  async ({ search, storeId }: { search: string; storeId?: any }, { rejectWithValue }) => {
    try {
      return await searchProduct(search, storeId);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const searchAllProductsSO = createAsyncThunk(
  'product/search-product-so',
  async (search: any, { rejectWithValue }) => {
    try {
      return await searchProductSO(search);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const activeProduct = createAsyncThunk(
  'product/product-active',
  async (payload: { product_id: number; is_active: number }, { rejectWithValue }) => {
    try {
      return await activeProductApi(payload);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const importProductAsyncThunk = createAsyncThunk(
  'product/import-product',
  async (data: FormData, { rejectWithValue }) => {
    try {
      return await importProductApi(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const GetProductByCategory = createAsyncThunk(
  'product/get-product-bycategory',
  async (data: { category_id: number; store_id: any }, { rejectWithValue }) => {
    try {
      return await productByCategory(data.category_id, data.store_id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const fetchGeneratedProductCode = createAsyncThunk(
  'product/generateCode',
  async (category_id: number | string, { rejectWithValue }) => {
    try {
      return await generateProductCode(category_id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const deleteImageAsyncThunk = createAsyncThunk(
  'product/delete-image',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await userService.fileDelete(id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const uploadImagesAsyncThunk = createAsyncThunk(
  'product/upload-images',
  async (formData: FormData, { rejectWithValue }) => {
    try {
      const response = await userService.FileUpload(formData);
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

const productSlice = createSlice({
  name: 'product',
  initialState,
  reducers: {
    updateProductStatusLocally: (state, action: PayloadAction<{ product_id: number; is_active: number }>) => {
      const { product_id, is_active } = action.payload;
      const index = state.products_pagi.data.findIndex((p: any) => p.product_id === product_id);
      if (index !== -1) {
        state.products_pagi.data[index].is_active = is_active;
      }
    },
    clearSingleProduct: (state) => {
      state.product.data = null;
      state.product.isLoading = false;
    },
  },
  extraReducers: (builder) => {
    extraReducer(getAllProducts, 'products', fulfilledState[1])(builder);
    extraReducer(getAllProductsPagination, 'products_pagi', fulfilledState[2])(builder);
    extraReducer(getSingleProduct, 'product', fulfilledState[1])(builder);
    extraReducer(fetchGeneratedProductCode, 'generated_code', fulfilledState[1])(builder);
    extraReducer(searchAllProducts, 'products', fulfilledState[1])(builder);
    extraReducer(GetProductByCategory, 'products', fulfilledState[1])(builder);
    extraReducer(searchAllProductsSO, 'products', fulfilledState[1])(builder);
    extraReducer(createNewProduct, null, null)(builder);
    extraReducer(editProduct, null, null)(builder);
    extraReducer(removeProduct, null, null)(builder);
    extraReducer(activeProduct, null, null)(builder);
    extraReducer(importProductAsyncThunk, null, null)(builder);
    extraReducer(uploadImagesAsyncThunk, null, null)(builder);
    extraReducer(deleteImageAsyncThunk, null, null)(builder);
  },
});

export const products_list = (state: RootState) => state.product.products.data;
export const products_list_loading = (state: RootState) => state.product.products.isLoading;

export const products_list_pagi = (state: RootState) => state.product.products_pagi.data;
export const products_list_pagi_loading = (state: RootState) => state.product.products_pagi.isLoading;
export const products_list_pagi_records = (state: RootState) => state.product.products_pagi.totalRecords;

export const single_product = (state: RootState) => {
  const data = state.product.product.data;
  return Array.isArray(data) ? data[0] : data;
};
export const single_product_loading = (state: RootState) => state.product.product.isLoading;

export const generatedCodeData = (state: RootState) => state.product.generated_code.data;

export const { updateProductStatusLocally, clearSingleProduct } = productSlice.actions;
export default productSlice.reducer;
