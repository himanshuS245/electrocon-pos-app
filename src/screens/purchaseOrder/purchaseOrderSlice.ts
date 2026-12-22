import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import extraReducer from "@services/extraReducer";
import { fulfilledState } from "@constants/common-constants";
import { Utils } from "@services";
import { RootState } from "@store";
import { getAllPurchaseOrderList, getPurchaseOrderList, getSinglePurchaseOrder, getPurchaseStatusService, getPurchaseOrderItemByIdAPI, getReceivedItemAPIService, getPOSummaryService, getPOSearchGRNService, getPoItemsByPoIdService, variantByCodeService, getDamageReasonService, createPOReturnService, getAllPOReturnService, getPOReturnListService, getPOReturnStatusService, getPOReturnByIdService, getPOReturnItemsByIdService, deletePOReturnService, deletePOReturnItemService, approvePOReturnService, rejectPOReturnService, updatePOReturnItemsService, updatePOReturnService, updatePOReturnSummaryService, createPurchaseOrder, directPo, updatePurchaseOrder, deletePurchaseOrder, deletePurchaseOrderItemByIdAPI, newPurchaseOrderItem, addReceiveItemAPIService, finalizePurchaseOrderService, poSentService, poNotApproveService, getPoActivityService, checkUnassignedStockPoApi } from "./purchaseOrderService";

// Queries
export const fetchAllPurchaseOrders = createAsyncThunk(
  "purchase_order/fetchAll",
  async (filters: any = {}, { rejectWithValue }) => {
    try {
      let params = { ...filters };
      if (!params.company_id) {
        const user = await Utils.getStoredUser();
        params.company_id = user?.default_company_id || 0;
      }
      return await getAllPurchaseOrderList(params);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchPurchaseOrderList = createAsyncThunk(
  "purchase_order/fetchList",
  async (data: any, { rejectWithValue }) => {
    try {
      return await getPurchaseOrderList(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchSinglePurchaseOrder = createAsyncThunk(
  "purchase_order/fetchSingle",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await getSinglePurchaseOrder(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchPurchaseStatus = createAsyncThunk(
  "purchase_order/fetchStatus",
  async (_, { rejectWithValue }) => {
    try {
      return await getPurchaseStatusService();
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchPurchaseOrderItemById = createAsyncThunk(
  "purchase_order/fetchItemById",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await getPurchaseOrderItemByIdAPI(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchReceivedItems = createAsyncThunk(
  "purchase_order/fetchReceivedItems",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await getReceivedItemAPIService(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchPOSummary = createAsyncThunk(
  "purchase_order/fetchSummary",
  async ({ data, po_id }: { data: any, po_id: number | string }, { rejectWithValue }) => {
    try {
      return await getPOSummaryService(data, po_id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchPOSearchGRN = createAsyncThunk(
  "purchase_order/fetchSearchGRN",
  async ({ query, vendor_id, store_id }: { query: string, vendor_id: number | string, store_id: number | string }, { rejectWithValue }) => {
    try {
      return await getPOSearchGRNService(query, vendor_id, store_id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchPoItemsByPoId = createAsyncThunk(
  "purchase_order/fetchItemsByPoId",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await getPoItemsByPoIdService(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchVariantByCode = createAsyncThunk(
  "purchase_order/fetchVariantByCode",
  async (data: { key: string, value: string, store_id: any }, { rejectWithValue }) => {
    try {
      return await variantByCodeService(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchPoActivity = createAsyncThunk(
  "purchase_order/fetchActivity",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await getPoActivityService(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

// Actions
export const createPurchaseOrderAction = createAsyncThunk(
  "purchase_order/create",
  async (data: any, { rejectWithValue }) => {
    try {
      return await createPurchaseOrder(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const directPoAction = createAsyncThunk(
  "purchase_order/direct",
  async (data: any, { rejectWithValue }) => {
    try {
      return await directPo(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const updatePurchaseOrderAction = createAsyncThunk(
  "purchase_order/update",
  async ({ id, data }: { id: number | string, data: any }, { rejectWithValue }) => {
    try {
      return await updatePurchaseOrder(id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const deletePurchaseOrderAction = createAsyncThunk(
  "purchase_order/delete",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await deletePurchaseOrder(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const newPurchaseOrderItemAction = createAsyncThunk(
  "purchase_order/newItem",
  async ({ id, data }: { id: number | string, data: any }, { rejectWithValue }) => {
    try {
      return await newPurchaseOrderItem(id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const deletePurchaseOrderItemAction = createAsyncThunk(
  "purchase_order/deleteItem",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await deletePurchaseOrderItemByIdAPI(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const addReceiveItemAction = createAsyncThunk(
  "purchase_order/addReceiveItem",
  async ({ id, data }: { id: number | string, data: any }, { rejectWithValue }) => {
    try {
      return await addReceiveItemAPIService(id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const finalizePurchaseOrderAction = createAsyncThunk(
  "purchase_order/finalize",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await finalizePurchaseOrderService(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const poSentAction = createAsyncThunk(
  "purchase_order/sent",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await poSentService(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const poNotApproveAction = createAsyncThunk(
  "purchase_order/notApprove",
  async ({ id, reason }: { id: number | string, reason: string }, { rejectWithValue }) => {
    try {
      return await poNotApproveService(id, reason);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const CheckUnassignedStockPO = createAsyncThunk(
  "purchase_order/checkUnassignedStock",
  async (data: any, { rejectWithValue }) => {
    try {
      return await checkUnassignedStockPoApi(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

// PO Return Queries
export const fetchDamageReasons = createAsyncThunk(
  "purchase_order_return/fetchDamageReasons",
  async (id: number = 0, { rejectWithValue }) => {
    try {
      return await getDamageReasonService(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchAllPOReturns = createAsyncThunk(
  "purchase_order_return/fetchAll",
  async (_, { rejectWithValue }) => {
    try {
      return await getAllPOReturnService();
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchPOReturnList = createAsyncThunk(
  "purchase_order_return/fetchList",
  async (data: any, { rejectWithValue }) => {
    try {
      return await getPOReturnListService(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchPOReturnStatus = createAsyncThunk(
  "purchase_order_return/fetchStatus",
  async (_, { rejectWithValue }) => {
    try {
      return await getPOReturnStatusService();
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchPOReturnById = createAsyncThunk(
  "purchase_order_return/fetchById",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await getPOReturnByIdService(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchPOReturnItemsById = createAsyncThunk(
  "purchase_order_return/fetchItemsById",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await getPOReturnItemsByIdService(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

// PO Return Actions
export const createPOReturnAction = createAsyncThunk(
  "purchase_order_return/create",
  async (data: any, { rejectWithValue }) => {
    try {
      return await createPOReturnService(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const deletePOReturnAction = createAsyncThunk(
  "purchase_order_return/delete",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await deletePOReturnService(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const deletePOReturnItemAction = createAsyncThunk(
  "purchase_order_return/deleteItem",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await deletePOReturnItemService(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const approvePOReturnAction = createAsyncThunk(
  "purchase_order_return/approve",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await approvePOReturnService(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const rejectPOReturnAction = createAsyncThunk(
  "purchase_order_return/reject",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await rejectPOReturnService(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const updatePOReturnItemsAction = createAsyncThunk(
  "purchase_order_return/updateItems",
  async ({ id, data }: { id: number | string, data: any }, { rejectWithValue }) => {
    try {
      return await updatePOReturnItemsService(id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const updatePOReturnAction = createAsyncThunk(
  "purchase_order_return/update",
  async ({ id, data }: { id: number | string, data: any }, { rejectWithValue }) => {
    try {
      return await updatePOReturnService(id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const updatePOReturnSummaryAction = createAsyncThunk(
  "purchase_order_return/updateSummary",
  async ({ id, data }: { id: number | string, data: any }, { rejectWithValue }) => {
    try {
      return await updatePOReturnSummaryService(id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

// Aliases for compatibility if needed
export const getPurchaseOrderSlice = fetchAllPurchaseOrders;

interface PurchaseOrderState {
  purchase_orders: { isLoading: boolean; data: any[]; totalRecords: number };
  purchase_order: { isLoading: boolean; data: any };
  get_purchase_orders: { isLoading: boolean; data: any[] };
  get_po_status: { isLoading: boolean; data: any[] };
  po_items: { isLoading: boolean; data: any };
  received_items: { isLoading: boolean; data: any[] };
  po_summary: { isLoading: boolean; data: any };
  grn_search_results: { isLoading: boolean; data: any[] };
  po_items_by_id: { isLoading: boolean; data: any[] };
  variant_by_code: { isLoading: boolean; data: any };
  damage_reasons: { isLoading: boolean; data: any[] };
  po_returns: { isLoading: boolean; data: any[]; totalRecords: number };
  all_po_returns: { isLoading: boolean; data: any[] };
  po_return_single: { isLoading: boolean; data: any };
  po_return_items: { isLoading: boolean; data: any[] };
  po_return_status: { isLoading: boolean; data: any[] };
  po_activity: { isLoading: boolean; data: any[] };
}

const initialState: PurchaseOrderState = {
  purchase_orders: { isLoading: false, data: [], totalRecords: 0 },
  purchase_order: { isLoading: false, data: null },
  get_purchase_orders: { isLoading: false, data: [] },
  get_po_status: { isLoading: false, data: [] },
  po_items: { isLoading: false, data: null },
  received_items: { isLoading: false, data: [] },
  po_summary: { isLoading: false, data: null },
  grn_search_results: { isLoading: false, data: [] },
  po_items_by_id: { isLoading: false, data: [] },
  variant_by_code: { isLoading: false, data: null },
  damage_reasons: { isLoading: false, data: [] },
  po_returns: { isLoading: false, data: [], totalRecords: 0 },
  all_po_returns: { isLoading: false, data: [] },
  po_return_single: { isLoading: false, data: null },
  po_return_items: { isLoading: false, data: [] },
  po_return_status: { isLoading: false, data: [] },
  po_activity: { isLoading: false, data: [] },
};

const purchaseOrderSlice = createSlice({
  name: "purchase_order",
  initialState,
  reducers: {
    clearPurchaseOrderData: (state) => {
      state.purchase_order = { isLoading: false, data: null };
    }
  },
  extraReducers: (builder) => {
    extraReducer(fetchAllPurchaseOrders, "get_purchase_orders", fulfilledState[1])(builder);
    extraReducer(fetchPurchaseOrderList, "purchase_orders", fulfilledState[2])(builder);
    extraReducer(fetchSinglePurchaseOrder, "purchase_order", fulfilledState[0])(builder);
    extraReducer(fetchPurchaseStatus, "get_po_status", fulfilledState[1])(builder);
    extraReducer(fetchPurchaseOrderItemById, "po_items", fulfilledState[0])(builder);
    extraReducer(fetchReceivedItems, "received_items", fulfilledState[1])(builder);
    extraReducer(fetchPOSummary, "po_summary", fulfilledState[0])(builder);
    extraReducer(fetchPOSearchGRN, "grn_search_results", fulfilledState[1])(builder);
    extraReducer(fetchPoItemsByPoId, "po_items_by_id", fulfilledState[1])(builder);
    extraReducer(fetchVariantByCode, "variant_by_code", fulfilledState[0])(builder);
    extraReducer(fetchDamageReasons, "damage_reasons", fulfilledState[1])(builder);
    extraReducer(fetchAllPOReturns, "all_po_returns", fulfilledState[1])(builder);
    extraReducer(fetchPOReturnList, "po_returns", fulfilledState[2])(builder);
    extraReducer(fetchPOReturnStatus, "po_return_status", fulfilledState[1])(builder);
    extraReducer(fetchPOReturnById, "po_return_single", fulfilledState[0])(builder);
    extraReducer(fetchPOReturnItemsById, "po_return_items", fulfilledState[1])(builder);
    extraReducer(fetchPoActivity, "po_activity", fulfilledState[1])(builder);
  },
});

export const { clearPurchaseOrderData } = purchaseOrderSlice.actions;

// Selectors
export const selectPurchaseOrders = (state: RootState) => state.purchaseOrder.get_purchase_orders.data;
export const selectPurchaseOrdersLoading = (state: RootState) => state.purchaseOrder.get_purchase_orders.isLoading;

export const selectPurchaseOrderListData = (state: RootState) => state.purchaseOrder.purchase_orders.data;
export const selectPurchaseOrderListLoading = (state: RootState) => state.purchaseOrder.purchase_orders.isLoading;
export const selectPurchaseOrderListRecords = (state: RootState) => state.purchaseOrder.purchase_orders.totalRecords;

export const selectSinglePurchaseOrder = (state: RootState) => state.purchaseOrder.purchase_order.data;
export const selectSinglePurchaseOrderLoading = (state: RootState) => state.purchaseOrder.purchase_order.isLoading;

export const selectPoStatus = (state: RootState) => state.purchaseOrder.get_po_status.data;

export const selectPOSummary = (state: RootState) => state.purchaseOrder.po_summary.data;
export const selectReceivedItems = (state: RootState) => state.purchaseOrder.received_items.data;

export const get_damage_reason = (state: RootState) => state.purchaseOrder.damage_reasons.data;
export const get_damage_reason_loading = (state: RootState) => state.purchaseOrder.damage_reasons.isLoading

export const po_return_list = (state: RootState) => state.purchaseOrder?.po_returns?.data;
export const po_return_list_loading = (state: RootState) => state.purchaseOrder?.po_returns?.isLoading;
export const po_return_list_record = (state: RootState) => state.purchaseOrder?.po_returns?.totalRecords;

export const po_return_status = (state: RootState) => state.purchaseOrder?.po_return_status?.data;

export const all_po_return = (state: RootState) => state.purchaseOrder?.all_po_returns?.data;
export const all_po_return_loading = (state: RootState) => state.purchaseOrder?.all_po_returns?.isLoading;

export const po_return_single = (state: RootState) => state.purchaseOrder?.po_return_single?.data;
export const po_return_single_loading = (state: RootState) => state.purchaseOrder?.po_return_single?.isLoading;

export const po_return_items = (state: RootState) => state.purchaseOrder?.po_return_items?.data;
export const po_return_items_loading = (state: RootState) => state.purchaseOrder?.po_return_items?.isLoading;

export const selectPoActivity = (state: RootState) => state.purchaseOrder.po_activity.data;
export const selectPoActivityLoading = (state: RootState) => state.purchaseOrder.po_activity.isLoading;

export const selectGrnSearchResults = (state: RootState) => state.purchaseOrder.grn_search_results.data;
export const selectPoItemsById = (state: RootState) => state.purchaseOrder.po_items_by_id.data;

export default purchaseOrderSlice.reducer;