import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  getCustomerListAPI,
  getCustomersAPI,
  getStatesAPI,
  getSingleCustomerAPI,
  createCustomerAPI,
  updateCustomerAPI,
  deleteCustomerAPI,
  getCustomerAddressAPI,
  getSingleAddressAPI,
  createAddressAPI,
  updateAddressAPI,
  deleteAddressAPI,
  activeCustomerApi,
  importCustomerApi,
  addressDefaultChangeAPI,
  getAllCustomerHistoryAPI,
  getCustomerHistoryWithIdAPI,
} from './customerService';
import extraReducer from '@services/extraReducer';
import { fulfilledState } from '@constants/common-constants';
import { RootState } from '@store';
import userService from '../user/userService';

interface CustomerState {
  customers: { data: any[]; isLoading: boolean; totalRecords: number; error: string | null };
  customer: { data: any; isLoading: boolean; error: string | null };
  address: { data: any[]; isLoading: boolean; error: string | null };
  single_address: { data: any; isLoading: boolean; error: string | null };
  get_state: { data: any[]; isLoading: boolean; error: string | null };
  all_customer_history: { data: any[]; isLoading: boolean; totalRecords: number; error: string | null };
  customer_history_with_id: { data: any[]; isLoading: boolean; totalRecords: number; error: string | null };
  customerUploads: { data: any[]; isLoading: boolean; error: string | null };
}

const initialState: CustomerState = {
  customers: { data: [], isLoading: false, totalRecords: 0, error: null },
  customer: { data: null, isLoading: false, error: null },
  address: { data: [], isLoading: false, error: null },
  single_address: { data: null, isLoading: false, error: null },
  get_state: { data: [], isLoading: false, error: null },
  all_customer_history: { data: [], isLoading: false, totalRecords: 0, error: null },
  customer_history_with_id: { data: [], isLoading: false, totalRecords: 0, error: null },
  customerUploads: { data: [], isLoading: false, error: null },
};

export const fetchCustomers = createAsyncThunk(
  'customer/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await getCustomersAPI();
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchCustomerList = createAsyncThunk(
  'customer/fetchList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await getCustomerListAPI(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchStates = createAsyncThunk(
  'customer/fetchStates',
  async (_, { rejectWithValue }) => {
    try {
      return await getStatesAPI();
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchSingleCustomer = createAsyncThunk(
  'customer/fetchSingle',
  async (id: string | number, { rejectWithValue }) => {
    try {
      return await getSingleCustomerAPI(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const createCustomer = createAsyncThunk(
  'customer/create',
  async (data: any, { rejectWithValue }) => {
    try {
      return await createCustomerAPI(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const updateCustomer = createAsyncThunk(
  'customer/update',
  async ({ id, data }: { id: string | number; data: any }, { rejectWithValue }) => {
    try {
      return await updateCustomerAPI(id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const deleteCustomer = createAsyncThunk(
  'customer/delete',
  async (id: string | number, { rejectWithValue }) => {
    try {
      return await deleteCustomerAPI(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchCustomerAddresses = createAsyncThunk(
  'customer/fetchAddresses',
  async (id: string | number, { rejectWithValue }) => {
    try {
      return await getCustomerAddressAPI(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const addressDefaultChange = createAsyncThunk(
  'customer/addressDefaultChange',
  async (data: any, { rejectWithValue }) => {
    try {
      return await addressDefaultChangeAPI(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchSingleAddress = createAsyncThunk(
  'customer/fetchSingleAddress',
  async (id: string | number, { rejectWithValue }) => {
    try {
      return await getSingleAddressAPI(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const createAddress = createAsyncThunk(
  'customer/createAddress',
  async ({ id, data }: { id: string | number; data: any }, { rejectWithValue }) => {
    try {
      return await createAddressAPI(id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const updateAddress = createAsyncThunk(
  'customer/updateAddress',
  async ({ id, data }: { id: string | number; data: any }, { rejectWithValue }) => {
    try {
      return await updateAddressAPI(id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const deleteAddress = createAsyncThunk(
  'customer/deleteAddress',
  async (id: string | number, { rejectWithValue }) => {
    try {
      return await deleteAddressAPI(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const toggleCustomerActive = createAsyncThunk(
  'customer/toggleActive',
  async (payload: { customer_id: string | number; is_active: number }, { rejectWithValue }) => {
    try {
      return await activeCustomerApi(payload);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const changeAddressDefault = createAsyncThunk(
  'customer/changeAddressDefault',
  async (data: any, { rejectWithValue }) => {
    try {
      return await addressDefaultChangeAPI(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const importCustomerAction = createAsyncThunk(
  'customer/import',
  async (data: any, { rejectWithValue }) => {
    try {
      return await importCustomerApi(data);
    } catch (error: any) {
      return rejectWithValue(error?.error?.errors || error?.message || 'Error importing customers');
    }
  }
);

export const fetchAllCustomerHistory = createAsyncThunk(
  'customer/fetchAllHistory',
  async (data: any, { rejectWithValue }) => {
    try {
      return await getAllCustomerHistoryAPI(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchCustomerHistoryWithId = createAsyncThunk(
  'customer/fetchHistoryWithId',
  async ({ id, data }: { id: string | number; data: any }, { rejectWithValue }) => {
    try {
      return await getCustomerHistoryWithIdAPI(id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchCustomerUploads = createAsyncThunk(
  'customer/fetchUploads',
  async (customerId: string | number, { rejectWithValue }) => {
    try {
      return await userService.getFiles({ type: 'customer', id: customerId });
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const deleteCustomerUpload = createAsyncThunk(
  'customer/deleteUpload',
  async (uploadId: string | number, { rejectWithValue }) => {
    try {
      return await userService.fileDelete(uploadId);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

const customerSlice = createSlice({
  name: 'customer',
  initialState,
  reducers: {
    updateCustomerStatusLocally: (state, action) => {
      const { customer_id, is_active } = action.payload;
      const index = state.customers.data.findIndex((c) => c.customer_id === customer_id);
      if (index !== -1) {
        state.customers.data[index].is_active = is_active;
      }
    },
    updateDefaultAddressLocally: (state, action) => {
      const { customer_address_id, type } = action.payload;
      const data = state.address.data;
      if (!Array.isArray(data)) return;

      data.forEach((addr) => {
        if (addr.type?.toLowerCase() === type?.toLowerCase()) {
          addr.is_default = 0;
        }
      });

      const target = data.find((addr) => addr.customer_address_id === customer_address_id);
      if (target) target.is_default = 1;
    },
    clearSingleCustomer: (state) => {
      state.customer.data = null;
      state.customerUploads.data = [];
    },
    clearSingleCustomerAddress: (state) => {
      state.single_address.data = null;
    },
  },
  extraReducers: (builder) => {
    extraReducer(fetchCustomerList, 'customers', fulfilledState[2])(builder);
    extraReducer(fetchCustomers, 'customers', fulfilledState[1])(builder);
    extraReducer(fetchSingleCustomer, 'customer', fulfilledState[0])(builder);
    extraReducer(fetchStates, 'get_state', fulfilledState[1])(builder);
    extraReducer(fetchCustomerAddresses, 'address', fulfilledState[1])(builder);
    extraReducer(fetchSingleAddress, 'single_address', fulfilledState[0])(builder);
    extraReducer(fetchAllCustomerHistory, 'all_customer_history', fulfilledState[2])(builder);
    extraReducer(fetchCustomerHistoryWithId, 'customer_history_with_id', fulfilledState[1])(builder);
    extraReducer(importCustomerAction, null, null)(builder);
    extraReducer(createCustomer, null, null)(builder);
    extraReducer(updateCustomer, null, null)(builder);
    extraReducer(deleteCustomer, null, null)(builder);
    extraReducer(createAddress, null, null)(builder);
    extraReducer(updateAddress, null, null)(builder);
    extraReducer(deleteAddress, null, null)(builder);
    extraReducer(addressDefaultChange, null, null)(builder);
    extraReducer(toggleCustomerActive, null, null)(builder);
    extraReducer(fetchCustomerUploads, 'customerUploads', fulfilledState[1])(builder);
    extraReducer(deleteCustomerUpload, null, null)(builder);
  },
});

export const { updateCustomerStatusLocally, updateDefaultAddressLocally, clearSingleCustomer, clearSingleCustomerAddress } = customerSlice.actions;

export const selectCustomers = (state: RootState) => state.customer.customers.data;
export const selectCustomersLoading = (state: RootState) => state.customer.customers.isLoading;
export const selectCustomersRecords = (state: RootState) => state.customer.customers.totalRecords;

export const selectSingleCustomerData = (state: RootState) => state.customer.customer.data;
export const selectSingleCustomerLoading = (state: RootState) => state.customer.customer.isLoading;

export const selectStates = (state: RootState) => state.customer.get_state.data;
export const selectStatesLoading = (state: RootState) => state.customer.get_state.isLoading;

export const selectCustomerAddresses = (state: RootState) => state.customer.address.data;
export const selectCustomerAddressesLoading = (state: RootState) => state.customer.address.isLoading;

export const selectCustomerUploads = (state: RootState) => state.customer.customerUploads.data;
export const selectCustomerUploadsLoading = (state: RootState) => state.customer.customerUploads.isLoading;

export default customerSlice.reducer;
