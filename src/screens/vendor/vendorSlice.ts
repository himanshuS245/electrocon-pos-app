import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getVendors, createVendor, updateVendor, deleteVendor, singleVendor, getVendorsPagi, findVendor, activeVendorApi, getVendorInfo, createVendorInfo, getSingleVendorInfo, updateVendorInfo, deleteVendorInfo, updateVendorInfoDefault, importVendorApi, getDefaultVendorInfo, approveVendorApi } from "./vendorService";
import { extraReducer } from "@/src/services";
import { fulfilledState } from "@/src/constants/common-constants";
import { RootState } from "@/src/store";
import userService from "../user/userService";

export const getAllVendors = createAsyncThunk(
  "vendor/get-vendor-list",
  async (store_id: string | number | null | undefined, { rejectWithValue }) => {
    try {
      let res = await getVendors(store_id);
      return res;
    } catch (error: any) {
      return rejectWithValue(error)
    }
  }
);

export const getAllVendorsPagination = createAsyncThunk(
  "vendor/get-vendor-list-pagination",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await getVendorsPagi(data);
      return res;
    } catch (error: any) {
      return rejectWithValue(error)
    }
  }
);

export const createNewVendor = createAsyncThunk(
  "vendor/create-vendor",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await createVendor(data);
      return res;
    } catch (error: any) {
      return rejectWithValue(error)
    }
  }
);

export const removeVendor = createAsyncThunk(
  "vendor/delete-vendor",
  async (id: number, { rejectWithValue }) => {
    try {
      let res = await deleteVendor(id);
      return res;
    } catch (error: any) {

      return rejectWithValue(error)
    }
  }
);

export const getSingleVendor = createAsyncThunk(
  "vendor/get-single-vendor",
  async (id: number, { rejectWithValue }) => {
    try {
      let res = await singleVendor(id);
      return res;
    } catch (error: any) {
      return rejectWithValue(error)
    }
  }
);

export const activeVendor = createAsyncThunk(
  "vendor/vendor-active",
  async (payload: any, { rejectWithValue }) => {
    try {
      let res = await activeVendorApi(payload);
      return res;
    } catch (error: any) {
      return rejectWithValue(error)
    }
  }
);

export const editVendor = createAsyncThunk(
  "vendor/update-vendor",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await updateVendor(data.id, data.data);
      return res;
    } catch (error: any) {

      return rejectWithValue(error)
    }
  }
);

export const findVendorSO = createAsyncThunk(
  "vendor/find-vendor-so",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await findVendor(data.storeId, data.variantId);
      return res;
    } catch (error: any) {
      return rejectWithValue(error)
    }
  }
);

export const GetvendorInfoList = createAsyncThunk(
  "vendor/vendor-info-list",
  async (id: number, { rejectWithValue }) => {
    try {
      let res = await getVendorInfo(id);
      return res;
    } catch (error: any) {
      return rejectWithValue(error)
    }
  }
);

export const GetDefaultVendorInfoSL = createAsyncThunk(
  "vendor/default-vendor-info",
  async (vendor_id: number, { rejectWithValue }) => {
    try {
      let res = await getDefaultVendorInfo(vendor_id);
      return res;
    } catch (error: any) {
      return rejectWithValue(error)
    }
  }
);

export const CreatevendorInfo = createAsyncThunk(
  "vendor/vendor-info-create",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await createVendorInfo(data);
      return res;
    } catch (error: any) {
      return rejectWithValue(error)
    }
  }
);

export const GetSinglevendorInfo = createAsyncThunk(
  "vendor/vendor-info-single",
  async (id: number, { rejectWithValue }) => {
    try {
      let res = await getSingleVendorInfo(id);
      return res;
    } catch (error: any) {
      return rejectWithValue(error)
    }
  }
);

export const UpdatevendorInfo = createAsyncThunk(
  "vendor/vendor-info-update",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await updateVendorInfo(data.id, data.data);
      return res;
    } catch (error: any) {
      return rejectWithValue(error)
    }
  }
);

export const UpdatevendorInfoDefault = createAsyncThunk(
  "vendor/vendor-info-update-default",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await updateVendorInfoDefault(data);
      return res;
    } catch (error: any) {
      return rejectWithValue(error)
    }
  }
);

export const DeletevendorInfo = createAsyncThunk(
  "vendor/vendor-info-delete",
  async (id: number, { rejectWithValue }) => {
    try {
      let res = await deleteVendorInfo(id);
      return res;
    } catch (error: any) {
      return rejectWithValue(error)
    }
  }
);

export const importVendorAsyncThunk = createAsyncThunk(
  "vendor/import-vendor",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await importVendorApi(data);
      return res;
    } catch (error: any) {
      return rejectWithValue(error)
    }
  }
);

export const approveVendor = createAsyncThunk(
  "vendor/approve-vendor",
  async (id: number, { rejectWithValue }) => {
    try {
      let res = await approveVendorApi(id);
      return res;
    } catch (error: any) {
      return rejectWithValue(error)
    }
  }
);

export const fetchVendorUploads = createAsyncThunk(
  "vendor/fetchUploads",
  async (vendorId: string | number, { rejectWithValue }) => {
    try {
      return await userService.getFiles({ type: 'vendor', id: vendorId });
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const deleteVendorUpload = createAsyncThunk(
  "vendor/deleteUpload",
  async (uploadId: string | number, { rejectWithValue }) => {
    try {
      return await userService.fileDelete(uploadId);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

interface VendorState {
  vendors: { isLoading: boolean; data: any[] };
  vendors_pagi: { isLoading: boolean; data: any[]; totalRecords: number };
  vendor: { isLoading: boolean; data: any };
  vendors_info_pagi: { isLoading: boolean; data: any[]; totalRecords: number };
  vendor_info: { isLoading: boolean; data: any };
  vendorUploads: { data: any[]; isLoading: boolean; error: string | null };
}
const initialValue: VendorState = {
  vendors: { isLoading: false, data: [] },
  vendors_pagi: { isLoading: false, data: [], totalRecords: 0 },
  vendor: { isLoading: false, data: null },
  vendors_info_pagi: { isLoading: false, data: [], totalRecords: 0 },
  vendor_info: { isLoading: false, data: null },
  vendorUploads: { data: [], isLoading: false, error: null }
};

const vendorSlice = createSlice({
  name: "vendor",
  initialState: initialValue,
  reducers: {
    updateVendorlist: (state, action) => {
      let VendorList: any[] = state.vendors_pagi.data
      VendorList = VendorList.map(el => {
        if (el.vendor_id == action.payload.vendor_id) {
          return { ...el, is_active: action.payload.is_active };
        } else {
          return { ...el };
        }
      });
      state.vendors_pagi.data = VendorList;
    },
    updateVendorInfolist: (state, action) => {
      const { vendor_info_id } = action.payload;

      const data = state?.vendors_info_pagi?.data || [];

      //# get the selected record
      const selected = data.find(
        el => el.vendor_info_id === vendor_info_id
      );

      if (!selected) return;

      state.vendors_info_pagi.data = data.map(el => ({
        ...el,
        is_default: el.vendor_info_id === vendor_info_id ? 1 : 0
      }));
    },
    approveVendorLocally: (state, action) => {
      let data = action.payload;
      if (data && data.length > 0) {
        let index = state.vendors_pagi.data.findIndex((m) => m.vendor_id === data[0].vendor_id);
        if (index !== -1) {
          state.vendors_pagi.data[index] = {
            ...state.vendors_pagi.data[index],
            approved_by: data[0].approved_by,
            approved_by_name: data[0].approved_by_name,
            approved_at: data[0].approved_at,
            is_active: 1
          };
        }
      }
    },
    clearVendorAddresses: (state) => {
      state.vendors_info_pagi.data = [];
      state.vendors_info_pagi.totalRecords = 0;
    },
    clearSingleVendor: (state) => {
      state.vendor.data = null;
      state.vendorUploads.data = [];
    },
    clearSingleVendorAddress: (state) => {
      state.vendor_info.data = null;
    },
  },
  extraReducers: (builder) => {
    extraReducer(getAllVendors, "vendors", fulfilledState[1])(builder),
      extraReducer(getAllVendorsPagination, "vendors_pagi", fulfilledState[2])(builder),
      extraReducer(GetvendorInfoList, "vendors_info_pagi", fulfilledState[1])(builder),
      extraReducer(GetDefaultVendorInfoSL, "vendors_info_pagi", fulfilledState[1])(builder),
      extraReducer(createNewVendor, null, null)(builder),
      extraReducer(CreatevendorInfo, null, null)(builder),
      extraReducer(removeVendor, null, null)(builder),
      extraReducer(DeletevendorInfo, null, null)(builder),
      extraReducer(getSingleVendor, "vendor", fulfilledState[0])(builder),
      extraReducer(GetSinglevendorInfo, "vendor_info", fulfilledState[0])(builder),
      extraReducer(findVendorSO, "vendors", fulfilledState[1])(builder),
      extraReducer(UpdatevendorInfo, null, null)(builder),
      extraReducer(UpdatevendorInfoDefault, null, null)(builder),
      extraReducer(fetchVendorUploads, "vendorUploads", fulfilledState[1])(builder),
      extraReducer(deleteVendorUpload, null, null)(builder),
      extraReducer(editVendor, null, null)(builder);
  },
});
export const vendors_list = (state: RootState) => state?.vendor?.vendors?.data;
export const vendors_list_loading = (state: RootState) => state?.vendor?.vendors?.isLoading;

export const vendors_list_pagi = (state: RootState) => state?.vendor?.vendors_pagi?.data;
export const vendors_list_pagi_record = (state: RootState) => state?.vendor?.vendors_pagi?.totalRecords;
export const vendors_list_pagi_loading = (state: RootState) => state?.vendor?.vendors_pagi?.isLoading;

export const single_vendor = (state: RootState) => state?.vendor?.vendor?.data;
export const single_vendor_loading = (state: RootState) => state?.vendor?.vendor?.isLoading;

export const vendors_info_list_pagi = (state: RootState) => state?.vendor?.vendors_info_pagi?.data;
export const vendors_info_list_pagi_loading = (state: RootState) => state?.vendor?.vendors_info_pagi?.isLoading;

export const vendors_info_single = (state: RootState) => state?.vendor?.vendor_info?.data;
export const vendors_info_single_loading = (state: RootState) => state?.vendor?.vendor_info?.isLoading;

export const selectVendorUploads = (state: RootState) => state.vendor.vendorUploads.data;
export const selectVendorUploadsLoading = (state: RootState) => state.vendor.vendorUploads.isLoading;

export const { updateVendorlist, updateVendorInfolist, approveVendorLocally, clearVendorAddresses, clearSingleVendor, clearSingleVendorAddress } = vendorSlice.actions;

export const setDefaultVendorAddressAction = UpdatevendorInfoDefault;

export default vendorSlice.reducer;