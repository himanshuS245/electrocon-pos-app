import { createAsyncThunk, createSlice, createSelector, PayloadAction } from '@reduxjs/toolkit';
import extraReducer from '@services/extraReducer';
import { RootState } from '@store';
import { fulfilledState } from '@constants/common-constants';
import { activeStoreApi, createStore, createStoreLocation, defaultStoreApi, deleteStore, deleteStoreLocation, getStore, getStoreLocationById, getStoreLocationList, getStoreLocations, getStorePagi, getStoreWithLocationByIdApi, singleStore, updateStore, updateStoreLocation } from './storeService';

interface StoreState {
  stores: { data: any[]; isLoading: boolean; error: string | null };
  stores_pagi: { data: any[]; totalRecords: number; isLoading: boolean; error: string | null };
  single_store: { data: any; isLoading: boolean; error: string | null };
  store_locations: { data: any[]; isLoading: boolean; error: string | null };
  store_location_list: { data: any[]; totalRecords: number; isLoading: boolean; error: string | null };
  single_location: { data: any; isLoading: boolean; error: string | null };
  store_location_by_id: { data: any[]; isLoading: boolean; error: string | null };
}

const initialState: StoreState = {
  stores: { data: [], isLoading: false, error: null },
  stores_pagi: { data: [], totalRecords: 0, isLoading: false, error: null },
  single_store: { data: null, isLoading: false, error: null },
  store_locations: { data: [], isLoading: false, error: null },
  store_location_list: { data: [], totalRecords: 0, isLoading: false, error: null },
  single_location: { data: null, isLoading: false, error: null },
  store_location_by_id: { data: [], isLoading: false, error: null },
};

// Thunks
export const fetchAllStores = createAsyncThunk(
  'store/fetchAll',
  async (flag: boolean | undefined, { getState, rejectWithValue }) => {
    try {
      const state = getState() as RootState;
      const userId = state.auth.user?.user_id;
      return await getStore(userId, flag ?? false);
    } catch (err: any) {
      return rejectWithValue(err?.message || 'Failed to fetch stores');
    }
  }
);

export const fetchStoresPagination = createAsyncThunk(
  'store/fetchPagi',
  async (data: any, { rejectWithValue }) => {
    try {
      return await getStorePagi(data);
    } catch (err: any) {
      return rejectWithValue(err || 'Failed to fetch stores');
    }
  }
);

export const createNewStoreAction = createAsyncThunk(
  'store/create',
  async (data: any, { rejectWithValue }) => {
    try {
      return await createStore(data);
    } catch (err: any) {
      return rejectWithValue(err || 'Failed to create store');
    }
  }
);

export const updateStoreAction = createAsyncThunk(
  'store/update',
  async ({ id, data }: { id: number | string; data: any }, { rejectWithValue }) => {
    try {
      return await updateStore(id, data);
    } catch (err: any) {
      return rejectWithValue(err || 'Failed to update store');
    }
  }
);

export const removeStoreAction = createAsyncThunk(
  'store/remove',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await deleteStore(id);
    } catch (err: any) {
      return rejectWithValue(err || 'Failed to delete store');
    }
  }
);

export const fetchSingleStore = createAsyncThunk(
  'store/fetchSingle',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await singleStore(id);
    } catch (err: any) {
      return rejectWithValue(err || 'Failed to fetch store');
    }
  }
);

export const toggleStoreStatus = createAsyncThunk(
  'store/toggleStatus',
  async (payload: { store_id: number | string; is_active: number }, { rejectWithValue }) => {
    try {
      return await activeStoreApi(payload);
    } catch (err: any) {
      return rejectWithValue(err || 'Failed to toggle status');
    }
  }
);

// Location Thunks
export const fetchStoreLocations = createAsyncThunk(
  'store/fetchLocations',
  async (_, { rejectWithValue }) => {
    try {
      return await getStoreLocations();
    } catch (err: any) {
      return rejectWithValue(err || 'Failed to fetch locations');
    }
  }
);

export const fetchStoreLocationList = createAsyncThunk(
  'store/fetchLocationList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await getStoreLocationList(data);
    } catch (err: any) {
      return rejectWithValue(err || 'Failed to fetch location list');
    }
  }
);

export const fetchSingleLocation = createAsyncThunk(
  'store/fetchSingleLocation',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await getStoreLocationById(id);
    } catch (err: any) {
      return rejectWithValue(err || 'Failed to fetch location');
    }
  }
);

export const createLocationAction = createAsyncThunk(
  'store/createLocation',
  async (data: any, { rejectWithValue }) => {
    try {
      return await createStoreLocation(data);
    } catch (err: any) {
      return rejectWithValue(err || 'Failed to create location');
    }
  }
);

export const updateLocationAction = createAsyncThunk(
  'store/updateLocation',
  async ({ id, data }: { id: number | string; data: any }, { rejectWithValue }) => {
    try {
      return await updateStoreLocation(id, data);
    } catch (err: any) {
      return rejectWithValue(err || 'Failed to update location');
    }
  }
);

export const removeLocationAction = createAsyncThunk(
  'store/removeLocation',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await deleteStoreLocation(id);
    } catch (err: any) {
      return rejectWithValue(err || 'Failed to delete location');
    }
  }
);

export const setDefaultLocationAction = createAsyncThunk(
  'store/setDefaultLocation',
  async (payload: { location_id: number | string; store_id: number | string; type: string }, { rejectWithValue }) => {
    try {
      return await defaultStoreApi(payload);
    } catch (err: any) {
      return rejectWithValue(err || 'Failed to set default location');
    }
  }
);

export const fetchStoreLocationsByStoreId = createAsyncThunk(
  'store/fetchLocationsByStoreId',
  async ({ id, isAll }: { id: number | string; isAll?: boolean }, { rejectWithValue }) => {
    try {
      return await getStoreWithLocationByIdApi(id, isAll || false);
    } catch (err: any) {
      return rejectWithValue(err || 'Failed to fetch store locations');
    }
  }
);

const storeSlice = createSlice({
  name: 'store',
  initialState,
  reducers: {
    updateStoreStatusLocally: (state, action: PayloadAction<{ store_id: number | string; is_active: number }>) => {
      const { store_id, is_active } = action.payload;
      const index = state.stores_pagi.data.findIndex((s) => s.store_id === store_id);
      if (index !== -1) {
        state.stores_pagi.data[index].is_active = is_active;
      }
    },
    updateDefaultLocationLocally: (state, action: PayloadAction<{ location_id: number | string; type: string }>) => {
      const { location_id, type } = action.payload;
      const data = state.store_location_by_id.data;
      if (!Array.isArray(data)) return;

      data.forEach((loc) => {
        if (loc.type?.toLowerCase() === type?.toLowerCase()) {
          loc.is_default = 0;
        }
      });

      const target = data.find((loc) => loc.location_id === location_id);
      if (target) {
        target.is_default = 1;
      }
    },
    clearStoreLocationById: (state) => {
      state.store_location_by_id.data = [];
    },
    clearSingleStore: (state) => {
      state.single_store.data = null;
    },
    clearSingleLocation: (state) => {
      state.single_location.data = null;
    },
  },
  extraReducers: (builder) => {
    extraReducer(fetchAllStores, 'stores', fulfilledState[1])(builder);
    extraReducer(fetchStoresPagination, 'stores_pagi', fulfilledState[2])(builder);
    extraReducer(fetchSingleStore, 'single_store', fulfilledState[0])(builder);
    extraReducer(fetchStoreLocations, 'store_locations', fulfilledState[1])(builder);
    extraReducer(fetchStoreLocationList, 'store_location_list', fulfilledState[2])(builder);
    extraReducer(fetchSingleLocation, 'single_location', fulfilledState[0])(builder);
    extraReducer(fetchStoreLocationsByStoreId, 'store_location_by_id', fulfilledState[1])(builder);

    // Actions with no data returned to store state
    extraReducer(createNewStoreAction, null, null)(builder);
    extraReducer(updateStoreAction, null, null)(builder);
    extraReducer(removeStoreAction, null, null)(builder);
    extraReducer(toggleStoreStatus, null, null)(builder);
    extraReducer(createLocationAction, null, null)(builder);
    extraReducer(updateLocationAction, null, null)(builder);
    extraReducer(removeLocationAction, null, null)(builder);
    extraReducer(setDefaultLocationAction, null, null)(builder);
  },
});

// Selectors
export const selectStoresRaw = (state: RootState) => state.store.stores.data;
export const selectStoresLoading = (state: RootState) => state.store.stores.isLoading;

export const selectStoresPagi = (state: RootState) => state.store.stores_pagi.data;
export const selectStoresPagiTotal = (state: RootState) => state.store.stores_pagi.totalRecords;
export const selectStoresPagiLoading = (state: RootState) => state.store.stores_pagi.isLoading;

export const selectSingleStore = (state: RootState) => state.store.single_store.data;
export const selectSingleStoreLoading = (state: RootState) => state.store.single_store.isLoading;

export const selectStoreLocationsByStoreId = (state: RootState) => state.store.store_location_by_id.data;
export const selectStoreLocationsByStoreIdLoading = (state: RootState) => state.store.store_location_by_id.isLoading;

export const selectStoresGrouped = createSelector(
  [selectStoresRaw],
  (stores) => {
    const grouped: { [key: string]: { label: string; company_id: number; items: any[] } } = {};
    stores.forEach((store) => {
      if (!grouped[store.company_name]) {
        grouped[store.company_name] = {
          label: store.company_name,
          company_id: store.company_id,
          items: [],
        };
      }
      grouped[store.company_name].items.push(store);
    });
    return Object.values(grouped);
  }
);

export const selectStoreLocationRaw = (state: RootState) =>
  state.store.store_location_by_id?.data || [];

export const selectStoreLocation = createSelector(
  [selectStoreLocationRaw],
  (locations) => {

    if (!Array.isArray(locations) || locations.length === 0) return null;

    const emptyAddr = {
      street: "",
      street_line2: "",
      city: "",
      pincode: "",
      state: "",
      phone_no: "",
      store_name: "",
    };

    // Filter only default addresses
    const defaults = locations.filter(l => l?.is_default);

    // Extract first default billing + shipping
    const billing = defaults.find(l => (l.type ?? "").toLowerCase() === "billing");
    const shipping = defaults.find(l => (l.type ?? "").toLowerCase() === "shipping");

    // Format helper
    const format = (loc: any) =>
      !loc
        ? emptyAddr
        : {
          street: loc.line1 || "",
          street_line2: loc.line2 || "",
          city: loc.city || "",
          pincode: loc.zipcode ? String(loc.zipcode) : "",
          state: loc.state || "",
          phone_no: loc.phone_no || "",
          store_name: loc.store_name || "",
        };

    let billingAddress = format(billing);
    let shippingAddress = format(shipping);

    //# removing for now : because shipping and billing addres is optional
    // Fallback: if one is missing, use the other
    // if (!billing && shipping) billingAddress = shippingAddress;
    // if (!shipping && billing) shippingAddress = billingAddress;

    return {
      billing_address: billingAddress,
      shipping_address: shippingAddress,
    };
  }
);

export const { updateStoreStatusLocally, updateDefaultLocationLocally, clearStoreLocationById, clearSingleStore, clearSingleLocation } = storeSlice.actions;
export default storeSlice.reducer;
