import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import extraReducer from "@services/extraReducer";
import { fulfilledState } from "@constants/common-constants";
import salesOrderService from "./salesOrderService";
import { Utils } from "@services";
import { RootState } from "@store";

// Queries
export const fetchAllSalesOrders = createAsyncThunk(
  "sales_order/fetchAll",
  async (filters: any = {}, { rejectWithValue }) => {
    try {
      let params = { ...filters };
      if (!params.company_id) {
        const user = await Utils.getStoredUser();
        params.company_id = user?.default_company_id || 0;
      }
      return await salesOrderService.getSO(params);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchSalesOrderList = createAsyncThunk(
  "salesOrder/fetchList",
  async (data: any, { rejectWithValue }) => {
    try {
      return await salesOrderService.getSOList(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchSingleSalesOrder = createAsyncThunk(
  "salesOrder/fetchSingle",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await salesOrderService.getSingleSO(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchSalesStatus = createAsyncThunk(
  "salesOrder/fetchStatus",
  async (_, { rejectWithValue }) => {
    try {
      return await salesOrderService.getSalesStatus();
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const syncSalesOrderToTally = createAsyncThunk(
  "salesOrder/syncTally",
  async (so_id: number | string, { rejectWithValue }) => {
    try {
      return await salesOrderService.syncSOToTally(so_id);
    } catch (error: any) {
      return rejectWithValue(error?.response?.data || error?.message || error);
    }
  }
);

export const updateSalesOrderSummary = createAsyncThunk(
  "salesOrder/fetchSummary",
  async ({ data, so_id }: { data: any, so_id: number | string }, { rejectWithValue }) => {
    try {
      return await salesOrderService.SOSummary(data, so_id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchReceivableTax = createAsyncThunk(
  "salesOrder/fetchReceivableTax",
  async (data: any, { rejectWithValue }) => {
    try {
      return await salesOrderService.getReceivabletax(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchSalesOrderItems = createAsyncThunk(
  "salesOrder/fetchItems",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await salesOrderService.getSOItems(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchCustomerNumberSearch = createAsyncThunk(
  "salesOrder/fetchCustomerNumberSearch",
  async (value: string, { rejectWithValue }) => {
    try {
      return await salesOrderService.getCustomerNumberSearch(value);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchCustomerNameSearch = createAsyncThunk(
  "salesOrder/fetchCustomerNameSearch",
  async (value: string, { rejectWithValue }) => {
    try {
      return await salesOrderService.getCustomerNameSearch(value);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchVariantPrice = createAsyncThunk(
  "salesOrder/fetchVariantPrice",
  async ({ vendorId, variantId, storeId }: { vendorId: any, variantId: any, storeId: any }, { rejectWithValue }) => {
    try {
      return await salesOrderService.getVariantPrice(vendorId, variantId, storeId);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchSalesOrderActivity = createAsyncThunk(
  "salesOrder/fetchActivity",
  async (data: any, { rejectWithValue }) => {
    try {
      return await salesOrderService.getSOActivity(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchItemDataBySKU = createAsyncThunk(
  "salesOrder/fetchItemBySKU",
  async (params: any, { rejectWithValue }) => {
    try {
      return await salesOrderService.getItemDataBySKU(params);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchEwayBillEInvoice = createAsyncThunk(
  "salesOrder/fetchEwayBillEInvoice",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await salesOrderService.getEwayBillEInvoice(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchUpiQrImage = createAsyncThunk(
  "salesOrder/fetchUpiQrImage",
  async (data: any, { rejectWithValue }) => {
    try {
      return await salesOrderService.getUpiQrImage(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

// Actions
export const createSalesOrderAction = createAsyncThunk(
  "salesOrder/create",
  async (data: any, { rejectWithValue }) => {
    try {
      return await salesOrderService.createSO(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const directSalesOrderAction = createAsyncThunk(
  "salesOrder/direct",
  async (data: any, { rejectWithValue }) => {
    try {
      return await salesOrderService.directSO(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const createGlobalSaleOrderAction = createAsyncThunk(
  "salesOrder/createGlobal",
  async (data: any, { rejectWithValue }) => {
    try {
      return await salesOrderService.createGlobalSO(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getGlobalSaleOrderDetailsAction = createAsyncThunk(
  "salesOrder/getGlobalDetails",
  async (data: { so_ids: (string | number)[] }, { rejectWithValue }) => {
    try {
      return await salesOrderService.getGlobalSODetails(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

// Aliases matching web Sales_order_slice.jsx
export const CreateGlobalSaleOrder = createGlobalSaleOrderAction;
export const GetGlobalSaleOrderDetails = getGlobalSaleOrderDetailsAction;

export const saveSalesOrderAction = createAsyncThunk(
  "salesOrder/save",
  async ({ data, so_id }: { data: any, so_id: number | string }, { rejectWithValue }) => {
    try {
      return await salesOrderService.saveSO(data, so_id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const finalizeSalesOrderAction = createAsyncThunk(
  "salesOrder/finalize",
  async ({ so_id, data }: { so_id: number | string, data: any }, { rejectWithValue }) => {
    try {
      return await salesOrderService.finalizeSO(so_id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const releaseSalesOrderAction = createAsyncThunk(
  "salesOrder/release",
  async ({ so_id, data }: { so_id: number | string, data: any }, { rejectWithValue }) => {
    try {
      return await salesOrderService.releaseSO(so_id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const deleteSalesOrderAction = createAsyncThunk(
  "salesOrder/delete",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await salesOrderService.deleteSO(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const deleteSalesOrderOrderItemAction = createAsyncThunk(
  "salesOrder/deleteItem",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await salesOrderService.deleteSOItem(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const updateSalesOrderAction = createAsyncThunk(
  "salesOrder/update",
  async ({ so_id, data }: { so_id: number | string, data: any }, { rejectWithValue }) => {
    try {
      return await salesOrderService.updateSO(so_id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const generateEinvoiceAction = createAsyncThunk(
  "salesOrder/generateEinvoice",
  async ({ so_id, data }: { so_id: number | string, data: any }, { rejectWithValue }) => {
    try {
      return await salesOrderService.generateEinvoice(so_id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const generateEwaybillAction = createAsyncThunk(
  "salesOrder/generateEwaybill",
  async ({ so_id, data }: { so_id: number | string, data: any }, { rejectWithValue }) => {
    try {
      return await salesOrderService.generateEwaybill(so_id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const checkGSTAction = createAsyncThunk(
  "salesOrder/checkGST",
  async (data: { searchGstin: string }, { rejectWithValue }) => {
    try {
      return await salesOrderService.checkGSTAPI(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

// SO Return Queries
export const fetchAllSOReturns = createAsyncThunk(
  "sales_order_return/fetchAll",
  async (_, { rejectWithValue }) => {
    try {
      return await salesOrderService.getAllSOReturn();
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchSOReturnList = createAsyncThunk(
  "sales_order_return/fetchList",
  async (data: any, { rejectWithValue }) => {
    try {
      return await salesOrderService.getSOReturnList(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchSOReturnStatus = createAsyncThunk(
  "sales_order_return/fetchStatus",
  async (_, { rejectWithValue }) => {
    try {
      return await salesOrderService.getSOReturnStatus();
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchSOReturnById = createAsyncThunk(
  "sales_order_return/fetchById",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await salesOrderService.getSOReturnById(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchSOReturnItemsById = createAsyncThunk(
  "sales_order_return/fetchItemsById",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await salesOrderService.getSOReturnItemsById(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchSOReturnActivity = createAsyncThunk(
  "sales_order_return/fetchActivity",
  async (data: any, { rejectWithValue }) => {
    try {
      return await salesOrderService.getSOReturnActivity(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

// SO Return Actions
export const createSOReturnAction = createAsyncThunk(
  "sales_order_return/create",
  async (data: any, { rejectWithValue }) => {
    try {
      return await salesOrderService.createSOReturn(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const deleteSOReturnAction = createAsyncThunk(
  "sales_order_return/delete",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await salesOrderService.deleteSOReturn(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const deleteSOReturnItemAction = createAsyncThunk(
  "sales_order_return/deleteItem",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await salesOrderService.deleteSOReturnItem(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const approveSOReturnAction = createAsyncThunk(
  "sales_order_return/approve",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await salesOrderService.approveSOReturn(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const rejectSOReturnAction = createAsyncThunk(
  "sales_order_return/reject",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await salesOrderService.rejectSOReturn(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const updateSOReturnItemsAction = createAsyncThunk(
  "sales_order_return/updateItems",
  async ({ id, data }: { id: number | string, data: any }, { rejectWithValue }) => {
    try {
      return await salesOrderService.updateSOReturnItems(id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const updateSOReturnAction = createAsyncThunk(
  "sales_order_return/update",
  async ({ id, data }: { id: number | string, data: any }, { rejectWithValue }) => {
    try {
      return await salesOrderService.updateSOReturn(id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const updateSOReturnSummaryAction = createAsyncThunk(
  "sales_order_return/updateSummary",
  async ({ id, data }: { id: number | string, data: any }, { rejectWithValue }) => {
    try {
      return await salesOrderService.updateSOReturnSummary(id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

// helper: merge multiple address rows into a single customer object per customer_id
const mergeAddressesByCustomer = (rows = []) => {
  if (!Array.isArray(rows)) return [];

  const initialAddress = {
    street: "",
    street_line2: "",
    city: "",
    pincode: "",
    state: ""
  };

  const map = new Map(); // customer_id -> merged object

  rows.forEach((item: any) => {
    // determine grouping key: prefer customer_id, fallback to phone_no, else stringify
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

    // build address from this row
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
      // unknown type -> fill empty slots preferentially
      const isBillingEmpty = JSON.stringify(current.billing_address) === JSON.stringify(initialAddress);
      const isShippingEmpty = JSON.stringify(current.shipping_address) === JSON.stringify(initialAddress);
      if (isBillingEmpty) current.billing_address = addr;
      if (isShippingEmpty) current.shipping_address = addr;
    }

    // keep top-level fields if previously empty
    if (!current.phone_no && item.phone_no) current.phone_no = item.phone_no;
    if (!current.customer_name && item.customer_name) current.customer_name = item.customer_name;
    if (!current.gstin && item.gstin) current.gstin = item.gstin;
    if (!current.pan_no && item.pan_no) current.pan_no = item.pan_no;
    if (!current.aadhar_no && item.aadhar_no) current.aadhar_no = item.aadhar_no;
    if (!current.store_id && item.store_id) current.store_id = item.store_id;

    map.set(id, current);
  });

  // if only one address present, copy it to the other side so both exist
  const results = Array.from(map.values()).map(c => {
    const isBillingEmpty = JSON.stringify(c.billing_address) === JSON.stringify(initialAddress);
    const isShippingEmpty = JSON.stringify(c.shipping_address) === JSON.stringify(initialAddress);

    if (isBillingEmpty && !isShippingEmpty) c.billing_address = c.shipping_address;
    if (isShippingEmpty && !isBillingEmpty) c.shipping_address = c.billing_address;

    return c;
  });

  return results;
};

// Aliases for compatibility
export const GetAllSaleOrder = fetchAllSalesOrders;

interface SalesOrderState {
  so_list: { isLoading: boolean; data: any[] };
  so_list_api: { isLoading: boolean; data: any[]; totalRecords: number };
  so: { isLoading: boolean; data: any };
  get_so_status: { isLoading: boolean; data: any[] };
  so_summary: { isLoading: boolean; data: any };
  receivable_tax: { isLoading: boolean; data: any };
  so_items: { isLoading: boolean; data: any[] };
  customer_search_results: { isLoading: boolean; data: any[] };
  variant_price: { isLoading: boolean; data: any };
  so_activity: { isLoading: boolean; data: any[]; totalRecords: number };
  sku_item_data: { isLoading: boolean; data: any };
  eway_bill_einvoice: { isLoading: boolean; data: any };
  upi_qr_image: { isLoading: boolean; data: any };
  so_returns: { isLoading: boolean; data: any[]; totalRecords: number };
  all_so_returns: { isLoading: boolean; data: any[] };
  so_return_single: { isLoading: boolean; data: any };
  so_return_items: { isLoading: boolean; data: any[] };
  so_return_status: { isLoading: boolean; data: any[] };
  so_return_activity: { isLoading: boolean; data: any[]; totalRecords: number };
  global_so_details: { isLoading: boolean; data: any[] };
}

const initialState: SalesOrderState = {
  so_list: { isLoading: false, data: [] },
  so_list_api: { isLoading: false, data: [], totalRecords: 0 },
  so: { isLoading: false, data: null },
  get_so_status: { isLoading: false, data: [] },
  so_summary: { isLoading: false, data: null },
  receivable_tax: { isLoading: false, data: null },
  so_items: { isLoading: false, data: [] },
  customer_search_results: { isLoading: false, data: [] },
  variant_price: { isLoading: false, data: null },
  so_activity: { isLoading: false, data: [], totalRecords: 0 },
  sku_item_data: { isLoading: false, data: null },
  eway_bill_einvoice: { isLoading: false, data: null },
  upi_qr_image: { isLoading: false, data: null },
  so_returns: { isLoading: false, data: [], totalRecords: 0 },
  all_so_returns: { isLoading: false, data: [] },
  so_return_single: { isLoading: false, data: null },
  so_return_items: { isLoading: false, data: [] },
  so_return_status: { isLoading: false, data: [] },
  so_return_activity: { isLoading: false, data: [], totalRecords: 0 },
  global_so_details: { isLoading: false, data: [] },
};

const salesOrderSlice = createSlice({
  name: "sales_order",
  initialState,
  reducers: {
    clearSalesOrderData: (state) => {
      state.so = { isLoading: false, data: null };
    },
    clearSOReturnActivityData: (state) => {
      state.so_return_activity = { isLoading: false, data: [], totalRecords: 0 };
    },
    clearGlobalSODetails: (state) => {
      state.global_so_details = { isLoading: false, data: [] };
    }
  },
  extraReducers: (builder) => {
    extraReducer(fetchAllSalesOrders, "so_list", fulfilledState[1])(builder);
    extraReducer(fetchSalesOrderList, "so_list_api", fulfilledState[2])(builder);
    extraReducer(fetchSingleSalesOrder, "so", fulfilledState[0])(builder);
    extraReducer(fetchSalesStatus, "get_so_status", fulfilledState[1])(builder);
    extraReducer(updateSalesOrderSummary, "so_summary", fulfilledState[0])(builder);
    extraReducer(fetchReceivableTax, "receivable_tax", fulfilledState[0])(builder);
    extraReducer(fetchSalesOrderItems, "so_items", fulfilledState[1])(builder);

    builder.addCase(fetchCustomerNumberSearch.fulfilled, (state, action) => {
      const rows = action.payload?.data ?? action.payload ?? [];
      state.customer_search_results = { isLoading: false, data: mergeAddressesByCustomer(rows) };
    });
    builder.addCase(fetchCustomerNumberSearch.rejected, (state) => {
      state.customer_search_results = { isLoading: false, data: [] };
    });

    builder.addCase(fetchCustomerNameSearch.fulfilled, (state, action) => {
      const rows = action.payload?.data ?? action.payload ?? [];
      state.customer_search_results = { isLoading: false, data: mergeAddressesByCustomer(rows) };
    });
    builder.addCase(fetchCustomerNameSearch.rejected, (state) => {
      state.customer_search_results = { isLoading: false, data: [] };
    });

    extraReducer(fetchVariantPrice, "variant_price", fulfilledState[0])(builder);
    extraReducer(fetchSalesOrderActivity, "so_activity", fulfilledState[2])(builder);
    extraReducer(fetchItemDataBySKU, "sku_item_data", fulfilledState[0])(builder);
    extraReducer(fetchEwayBillEInvoice, "eway_bill_einvoice", fulfilledState[0])(builder);
    extraReducer(fetchUpiQrImage, "upi_qr_image", fulfilledState[0])(builder);
    extraReducer(fetchAllSOReturns, "all_so_returns", fulfilledState[1])(builder);
    extraReducer(fetchSOReturnList, "so_returns", fulfilledState[2])(builder);
    extraReducer(fetchSOReturnStatus, "so_return_status", fulfilledState[1])(builder);
    extraReducer(fetchSOReturnById, "so_return_single", fulfilledState[0])(builder);
    extraReducer(fetchSOReturnItemsById, "so_return_items", fulfilledState[1])(builder);
    extraReducer(fetchSOReturnActivity, "so_return_activity", fulfilledState[2])(builder);
    extraReducer(getGlobalSaleOrderDetailsAction, "global_so_details", fulfilledState[1])(builder);
  },
});

export const { clearSalesOrderData, clearSOReturnActivityData, clearGlobalSODetails } = salesOrderSlice.actions;

// Selectors
export const selectSalesOrders = (state: RootState) => state.salesOrder.so_list.data;
export const selectSalesOrdersLoading = (state: RootState) => state.salesOrder.so_list.isLoading;

export const selectSalesOrderListData = (state: RootState) => state.salesOrder.so_list_api.data;
export const selectSalesOrderListLoading = (state: RootState) => state.salesOrder.so_list_api.isLoading;
export const selectSalesOrderListRecords = (state: RootState) => state.salesOrder.so_list_api.totalRecords;

export const selectSingleSalesOrder = (state: RootState) => state.salesOrder.so.data;
export const selectSingleSalesOrderLoading = (state: RootState) => state.salesOrder.so.isLoading;

export const selectSalesStatus = (state: RootState) => state.salesOrder.get_so_status.data;

export const selectSalesOrderSummary = (state: RootState) => state.salesOrder.so_summary.data;
export const selectSalesOrderItems = (state: RootState) => state.salesOrder.so_items.data;
export const selectCustomerSearchResults = (state: RootState) => state.salesOrder.customer_search_results.data;
export const selectSalesOrderActivity = (state: RootState) => state.salesOrder.so_activity.data;

export const selectGlobalSODetails = (state: RootState) => state.salesOrder.global_so_details.data;
export const selectGlobalSODetailsLoading = (state: RootState) => state.salesOrder.global_so_details.isLoading;

export const selectSOReturnsData = (state: RootState) => state.salesOrder.so_returns.data;
export const selectSOReturnsLoading = (state: RootState) => state.salesOrder.so_returns.isLoading;
export const selectSOReturnsRecords = (state: RootState) => state.salesOrder.so_returns.totalRecords;
export const selectSOReturnSingle = (state: RootState) => state.salesOrder.so_return_single.data;
export const selectSOReturnSingleLoading = (state: RootState) => state.salesOrder.so_return_single.isLoading;
export const selectSOReturnItems = (state: RootState) => state.salesOrder.so_return_items.data;
export const selectSOReturnStatus = (state: RootState) => state.salesOrder.so_return_status.data;
export const selectSOReturnsAll = (state: RootState) => state.salesOrder.all_so_returns.data;
export const selectSOReturnsAllLoading = (state: RootState) => state.salesOrder.all_so_returns.isLoading;

export const selectSOReturnActivity = (state: RootState) => state.salesOrder.so_return_activity.data;
export const selectSOReturnActivityLoading = (state: RootState) => state.salesOrder.so_return_activity.isLoading;
export const selectSOReturnActivityRecords = (state: RootState) => state.salesOrder.so_return_activity.totalRecords;

export default salesOrderSlice.reducer;

