import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { addStatusApi, cancelInquiry, completeInquiry, createInquiry, deleteInquiry, deleteInquiryItem, deleteStatusApi, getInquiry, getInquiryList, getInquiryStatusApi, getStatusListApi, inquiryDetails, inquiryItems, inquiryToSo, saveInquiry, saveInquirySummary, updateInquiryAPI, updateInquiryStatus, updateStatusApi, updateStatusSequence } from "./enquiryService";
import { extraReducer } from "@/src/services";
import { fulfilledState } from "@/src/constants/common-constants";
import { RootState } from "@/src/store";

const mergeAddressesByCustomer = (rows = []) => {
  if (!Array.isArray(rows)) return [];

  const initialAddress = {
    street: "",
    street_line2: "",
    city: "",
    pincode: "",
    state: ""
  };

  const map = new Map();

  rows.forEach((item: any) => {
    const id = item.customer_id ?? item.customerId ?? item.phone_no ?? JSON.stringify(item);

    if (!map.has(id)) {
      map.set(id, {
        customer_id: item.customer_id ?? null,
        phone_no: item.phone_no ?? "",
        customer_name: item.customer_name ?? "",
        gstin: item.gstin ?? null,
        pan_no: item.pan_no ?? null,
        aadhar_no: item.aadhar_no ?? null,
        store_id: item.store_id ?? null,
        billing_address: { ...initialAddress },
        shipping_address: { ...initialAddress }
      });
    }

    const current = map.get(id);

    const addr = {
      street: item.street ?? item.address?.street ?? "",
      street_line2: item.street_line2 ?? item.address?.street_line2 ?? "",
      city: item.city ?? item.address?.city ?? "",
      pincode: item.pincode !== undefined && item.pincode !== null ? String(item.pincode) : (item.address?.pincode ? String(item.address.pincode) : ""),
      state: item.state ?? item.address?.state ?? ""
    };

    const type = (item.type ?? "").toString().toLowerCase();

    if (type.includes("bill")) {
      current.billing_address = addr;
    } else if (type.includes("ship")) {
      current.shipping_address = addr;
    } else {
      const isBillingEmpty = JSON.stringify(current.billing_address) === JSON.stringify(initialAddress);
      const isShippingEmpty = JSON.stringify(current.shipping_address) === JSON.stringify(initialAddress);
      if (isBillingEmpty) current.billing_address = addr;
      if (isShippingEmpty) current.shipping_address = addr;
    }

    if (!current.phone_no && item.phone_no) current.phone_no = item.phone_no;
    if (!current.customer_name && item.customer_name) current.customer_name = item.customer_name;
    if (!current.gstin && item.gstin) current.gstin = item.gstin;
    if (!current.pan_no && item.pan_no) current.pan_no = item.pan_no;
    if (!current.aadhar_no && item.aadhar_no) current.aadhar_no = item.aadhar_no;
    if (!current.store_id && item.store_id) current.store_id = item.store_id;

    map.set(id, current);
  });

  const results = Array.from(map.values()).map(c => {
    const isBillingEmpty = JSON.stringify(c.billing_address) === JSON.stringify(initialAddress);
    const isShippingEmpty = JSON.stringify(c.shipping_address) === JSON.stringify(initialAddress);

    if (isBillingEmpty && !isShippingEmpty) c.billing_address = c.shipping_address;
    if (isShippingEmpty && !isBillingEmpty) c.shipping_address = c.billing_address;

    return c;
  });

  return results;
};

export const GetInquiry = createAsyncThunk(
  "inquiry/get-inquiry",
  async (_, { rejectWithValue }) => {
    try {
      let res = await getInquiry();
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const getInquiryStatus = createAsyncThunk(
  "inquiry/get-inquiry-status",
  async (_, { rejectWithValue }) => {
    try {
      let res = await getInquiryStatusApi();
      return res;
    } catch (err: any) {

      return rejectWithValue(err?.message || err);
    }
  }
);

export const GetInquiryList = createAsyncThunk(
  "inquiry/get-inquiry-list",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await getInquiryList(data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const GetInquiryListForExcel = createAsyncThunk(
  "inquiry/get-inquiry-list-excel",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await getInquiryList(data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const CreateInquiry = createAsyncThunk(
  "inquiry/create-inquiry",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await createInquiry(data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const DeleteInquiry = createAsyncThunk(
  "inquiry/delete-inquiry",
  async (id: string, { rejectWithValue }) => {
    try {
      let res = await deleteInquiry(id);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const DeleteInquiryItem = createAsyncThunk(
  "inquiry/delete-inquiry-item",
  async (id: string, { rejectWithValue }) => {
    try {
      let res = await deleteInquiryItem(id);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const GetInquiryDetails = createAsyncThunk(
  "inquiry/get-inquiry-details",
  async (id: string, { rejectWithValue }) => {
    try {
      let res = await inquiryDetails(id);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const GetInquiryItems = createAsyncThunk(
  "inquiry/get-inquiry-items",
  async (id: string, { rejectWithValue }) => {
    try {
      let res = await inquiryItems(id);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const SaveInquiry = createAsyncThunk(
  "inquiry/save-inquiry",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await saveInquiry(data.id, data.data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const SaveInquirySummary = createAsyncThunk(
  "inquiry/save-inquiry/summary",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await saveInquirySummary(data.id, data.data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const CompleteInquiry = createAsyncThunk(
  "inquiry/complete-inquiry",
  async (id: string, { rejectWithValue }) => {
    try {
      let res = await completeInquiry(id);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const CancelInquiry = createAsyncThunk(
  "inquiry/cancel-inquiry",
  async ({ id, in_status_id, cancel_reason }: any, { rejectWithValue }) => {
    try {
      const res = await cancelInquiry(id, { in_status_id, cancel_reason });
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const InquiryToSo = createAsyncThunk(
  "inquiry/inquiry-to-so",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await inquiryToSo(data.inq_id, data.data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);


export const UpdateInquiry = createAsyncThunk(
  "inquiry/update-inquiry",
  async ({ inquiry_id, data }: any, { rejectWithValue }) => {
    try {
      let res = await updateInquiryAPI(inquiry_id, data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const AddInquiryStatus = createAsyncThunk(
  "inquiry/add-inquiry-status",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await addStatusApi(data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const UpdateInquiryStatus = createAsyncThunk(
  "inquiry/update-inquiry-status",
  async ({ id, data }: any, { rejectWithValue }) => {
    try {
      let res = await updateStatusApi(id, data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const DeleteInquiryStatus = createAsyncThunk(
  "inquiry/delete-inquiry-status",
  async (id: string, { rejectWithValue }) => {
    try {
      let res = await deleteStatusApi(id);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const GetInquiryStatusList = createAsyncThunk(
  "inquiry/get-inquiry-status-list",
  async (company_id: string, { rejectWithValue }) => {
    try {
      let res = await getStatusListApi(company_id as string);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const UpdateStatusSequence = createAsyncThunk(
  "inquiry/update-status-sequence",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await updateStatusSequence(data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const UpdateEnquiryStatus = createAsyncThunk(
  "inquiry/update-enquiry-status",
  async ({ id, data }: any, { rejectWithValue }) => {
    try {
      let res = await updateInquiryStatus(id, data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);
interface EnquiryState {
  inquiry_list: { isLoading: boolean; data: any[]; totalRecords: number };
  inquiry_items: { isLoading: boolean; data: any[] };
  inquiry: { isLoading: boolean; data: any };
  all_inquiry: { isLoading: boolean; data: any[] };
  get_inquiry_status: { isLoading: boolean; data: any[] };
  status: { isLoading: boolean; data: any[] };
  cu_number: { data: any[]; isLoading: boolean };
  cu_name: { data: any[]; isLoading: boolean };
}

const initialValue: EnquiryState = {
  inquiry_list: { isLoading: false, data: [], totalRecords: 0 },
  inquiry_items: { isLoading: false, data: [] },
  inquiry: { isLoading: false, data: {} },
  all_inquiry: { isLoading: false, data: [] },
  get_inquiry_status: { isLoading: false, data: [] },
  status: { isLoading: false, data: [] },
  cu_number: { data: [], isLoading: false },
  cu_name: { data: [], isLoading: false }
}
const InquirySlice = createSlice({
  name: "enquiry",
  initialState: initialValue,
  reducers: {
    updateInquiryStatusLocally: (state, action) => {
      const { inquiry_id, in_status_id } = action.payload;
      const idx = state.inquiry_list.data.findIndex(x => x.inquiry_id === inquiry_id);
      if (idx !== -1) {
        state.inquiry_list.data[idx].in_status_id = in_status_id;
      }
    },
  },
  extraReducers: (builder) => {
    extraReducer(GetInquiryDetails, "inquiry", fulfilledState[0])(builder);
    extraReducer(GetInquiryItems, "inquiry_items", fulfilledState[1])(builder);
    extraReducer(GetInquiryList, "inquiry_list", fulfilledState[2])(builder);
    extraReducer(GetInquiry, "all_inquiry", fulfilledState[1])(builder);
    extraReducer(UpdateInquiry, null, null)(builder);
    extraReducer(GetInquiryStatusList, "status", fulfilledState[1])(builder);

  },
});

export const get_inquiry_status = (state: RootState) => state.enquiry.status?.data;
export const get_inquiry_status_loading = (state: RootState) => state.enquiry.status?.isLoading;

export const all_inquiry = (state: RootState) => state.enquiry.all_inquiry?.data;
export const all_inquiryLoading = (state: RootState) => state.enquiry.all_inquiry?.isLoading;

export const inquiry_data = (state: RootState) => state.enquiry.inquiry_list?.data;
export const inquiry_data_records = (state: RootState) => state.enquiry.inquiry_list?.totalRecords;
export const inquiry_data_loading = (state: RootState) => state.enquiry.inquiry_list?.isLoading;

export const inquiry_items = (state: RootState) => state.enquiry.inquiry_items?.data;
export const inquiry_items_loading = (state: RootState) => state.enquiry.inquiry_items?.isLoading;

export const inquiry_details = (state: RootState) => state.enquiry.inquiry?.data;
export const inquiry_details_loading = (state: RootState) => state.enquiry.inquiry?.isLoading;

export const cu_number = (state: RootState) => {
  const v = state.enquiry?.cu_number?.data;
  return Array.isArray(v) ? v : (v ?? []);
};
export const cu_name = (state: RootState) => {
  const v = state.enquiry?.cu_name?.data;
  return Array.isArray(v) ? v : (v ?? []);
};

export const cu_number_loading = (state: RootState) => {
  const v = state.enquiry?.cu_number?.isLoading;
  return v ?? false;
};

export const cu_name_loading = (state: RootState) => {
  const v = state.enquiry?.cu_name?.isLoading;
  return v ?? false;
};

export const { updateInquiryStatusLocally } = InquirySlice.actions;

export default InquirySlice.reducer;