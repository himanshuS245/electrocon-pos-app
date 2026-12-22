import { fulfilledState } from '@constants/common-constants';
import { extraReducer } from '@services';
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import reportService from './reportService';
import { RootState } from '@/src/store';

interface ReportSubState {
  data: any[];
  totalRecords: number;
  isLoading: boolean;
  error: string | null;
}

interface ReportState {
  inwardReport: ReportSubState;
  saleReport: ReportSubState;
  purchaseEnquiryReport: ReportSubState;
  salesEnquiryReport: ReportSubState;
  customerReport: ReportSubState;
  customerDetailReport: {
    data: any;
    isLoading: boolean;
    error: string | null;
  };
  receivableGstReport: ReportSubState;
  payableGstReport: ReportSubState;
  itemWisePoReport: ReportSubState;
  itemWiseSoReport: ReportSubState;
  itemWiseProfitReport: ReportSubState;
  priceHistoryReport: ReportSubState;
  pendingDeliveryReport: ReportSubState;
  pendingGrnReport: ReportSubState;
  commissionLedgerReport: ReportSubState;
  salesPersonReport: ReportSubState;
  salesPersonDetailReport: {
    data: any;
    isLoading: boolean;
    error: string | null;
  };
  quotationStatuses: any[];
  inquiryStatuses: any[];
  categories: any[];
  products: any[];
  variants: any[];
  metadataLoading: boolean;
}

const initialReportSubState: ReportSubState = { data: [], totalRecords: 0, isLoading: false, error: null };

const initialState: ReportState = {
  inwardReport: { ...initialReportSubState },
  saleReport: { ...initialReportSubState },
  purchaseEnquiryReport: { ...initialReportSubState },
  salesEnquiryReport: { ...initialReportSubState },
  customerReport: { ...initialReportSubState },
  customerDetailReport: { data: null, isLoading: false, error: null },
  receivableGstReport: { ...initialReportSubState },
  payableGstReport: { ...initialReportSubState },
  itemWisePoReport: { ...initialReportSubState },
  itemWiseSoReport: { ...initialReportSubState },
  itemWiseProfitReport: { ...initialReportSubState },
  priceHistoryReport: { ...initialReportSubState },
  pendingDeliveryReport: { ...initialReportSubState },
  pendingGrnReport: { ...initialReportSubState },
  commissionLedgerReport: { ...initialReportSubState },
  salesPersonReport: { ...initialReportSubState },
  salesPersonDetailReport: { data: null, isLoading: false, error: null },
  quotationStatuses: [],
  inquiryStatuses: [],
  categories: [],
  products: [],
  variants: [],
  metadataLoading: false,
};

export const getInwardReport = createAsyncThunk(
  'reports/getInwardReport',
  async (data: any, { rejectWithValue }) => {
    try {
      return await reportService.getInwardReport(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getSaleReport = createAsyncThunk(
  'reports/getSaleReport',
  async (data: any, { rejectWithValue }) => {
    try {
      return await reportService.getSaleReport(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getPurchaseEnquiryReport = createAsyncThunk(
  'reports/getPurchaseEnquiryReport',
  async (data: any, { rejectWithValue }) => {
    try {
      return await reportService.getPurchaseEnquiryReport(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getSalesEnquiryReport = createAsyncThunk(
  'reports/getSalesEnquiryReport',
  async (data: any, { rejectWithValue }) => {
    try {
      return await reportService.getSalesEnquiryReport(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getCustomerReport = createAsyncThunk(
  'reports/getCustomerReport',
  async (data: any, { rejectWithValue }) => {
    try {
      return await reportService.getCustomerReport(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getCustomerDetailReport = createAsyncThunk(
  'reports/getCustomerDetailReport',
  async ({ id, data }: { id: string; data: any }, { rejectWithValue }) => {
    try {
      return await reportService.getCustomerDetailReport(id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getReceivableGstReport = createAsyncThunk(
  'reports/getReceivableGstReport',
  async (data: any, { rejectWithValue }) => {
    try {
      return await reportService.getReceivableGstReport(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getPayableGstReport = createAsyncThunk(
  'reports/getPayableGstReport',
  async (data: any, { rejectWithValue }) => {
    try {
      return await reportService.getPayableGstReport(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getItemWisePoReport = createAsyncThunk(
  'reports/getItemWisePoReport',
  async (data: any, { rejectWithValue }) => {
    try {
      return await reportService.getItemWisePoReport(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getItemWiseSoReport = createAsyncThunk(
  'reports/getItemWiseSoReport',
  async (data: any, { rejectWithValue }) => {
    try {
      return await reportService.getItemWiseSoReport(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getItemWiseProfitReport = createAsyncThunk(
  'reports/getItemWiseProfitReport',
  async (data: any, { rejectWithValue }) => {
    try {
      return await reportService.getItemWiseProfitReport(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getPriceHistoryReport = createAsyncThunk(
  'reports/getPriceHistoryReport',
  async (data: any, { rejectWithValue }) => {
    try {
      return await reportService.getConfirmPriceReport(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getPendingDeliveryReport = createAsyncThunk(
  'reports/getPendingDeliveryReport',
  async (data: any, { rejectWithValue }) => {
    try {
      return await reportService.getPendingDeliveryReport(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getPendingGrnReport = createAsyncThunk(
  'reports/getPendingGrnReport',
  async (data: any, { rejectWithValue }) => {
    try {
      return await reportService.getPendingGrnReport(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getCommissionLedgerReport = createAsyncThunk(
  'reports/getCommissionLedgerReport',
  async (data: any, { rejectWithValue }) => {
    try {
      return await reportService.getCommissionLedgerReport(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getReportMetadata = createAsyncThunk(
  'reports/getReportMetadata',
  async (companyId: string, { rejectWithValue }) => {
    try {
      const [quotationStatuses, inquiryStatuses, categories] = await Promise.all([
        reportService.getQuotationStatusList(companyId),
        reportService.getInquiryStatusList(companyId),
        reportService.getCategoryList(),
      ]);
      return { quotationStatuses, inquiryStatuses, categories };
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getProductsByCategory = createAsyncThunk(
  'reports/getProductsByCategory',
  async (categoryId: string, { rejectWithValue }) => {
    try {
      return await reportService.getProductList(categoryId);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getVariantsByProduct = createAsyncThunk(
  'reports/getVariantsByProduct',
  async (productId: string, { rejectWithValue }) => {
    try {
      return await reportService.getVariantList(productId);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getAllSalesPersonHistory = createAsyncThunk(
  'reports/getAllSalesPersonHistory',
  async (data: any, { rejectWithValue }) => {
    try {
      return await reportService.getAllSalesPersonHistory(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getSalesPersonHistoryWithId = createAsyncThunk(
  'reports/getSalesPersonHistoryWithId',
  async ({ id, data }: { id: string | number; data: any }, { rejectWithValue }) => {
    try {
      return await reportService.getSalesPersonHistoryWithId(id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

const reportSlice = createSlice({
  name: 'reports',
  initialState,
  reducers: {
    clearProducts: (state) => {
      state.products = [];
      state.variants = [];
    },
    clearVariants: (state) => {
      state.variants = [];
    },
  },
  extraReducers: (builder) => {
    // eslint-disable-next-line no-unused-expressions
    extraReducer(getInwardReport, 'inwardReport', fulfilledState[2])(builder),
      extraReducer(getSaleReport, 'saleReport', fulfilledState[2])(builder),
      extraReducer(getPurchaseEnquiryReport, 'purchaseEnquiryReport', fulfilledState[2])(builder),
      extraReducer(getSalesEnquiryReport, 'salesEnquiryReport', fulfilledState[2])(builder),
      extraReducer(getCustomerReport, 'customerReport', fulfilledState[2])(builder),
      extraReducer(getReceivableGstReport, 'receivableGstReport', fulfilledState[2])(builder),
      extraReducer(getPayableGstReport, 'payableGstReport', fulfilledState[2])(builder),
      extraReducer(getItemWisePoReport, 'itemWisePoReport', fulfilledState[2])(builder),
      extraReducer(getItemWiseSoReport, 'itemWiseSoReport', fulfilledState[2])(builder),
      extraReducer(getItemWiseProfitReport, 'itemWiseProfitReport', fulfilledState[1])(builder),
      extraReducer(getPriceHistoryReport, 'priceHistoryReport', fulfilledState[2])(builder),
      extraReducer(getPendingDeliveryReport, 'pendingDeliveryReport', fulfilledState[2])(builder),
      extraReducer(getPendingGrnReport, 'pendingGrnReport', fulfilledState[2])(builder),
      extraReducer(getCommissionLedgerReport, 'commissionLedgerReport', fulfilledState[2])(builder),
      extraReducer(getAllSalesPersonHistory, 'salesPersonReport', fulfilledState[2])(builder);

    builder.addCase(getCustomerDetailReport.pending, (state) => {
      state.customerDetailReport.isLoading = true;
      state.customerDetailReport.error = null;
    });
    builder.addCase(getCustomerDetailReport.fulfilled, (state, action) => {
      state.customerDetailReport.isLoading = false;
      state.customerDetailReport.data = action.payload.data;
    });
    builder.addCase(getCustomerDetailReport.rejected, (state, action) => {
      state.customerDetailReport.isLoading = false;
      state.customerDetailReport.error = action.payload as string;
    });

    builder.addCase(getSalesPersonHistoryWithId.pending, (state) => {
      state.salesPersonDetailReport.isLoading = true;
      state.salesPersonDetailReport.error = null;
    });
    builder.addCase(getSalesPersonHistoryWithId.fulfilled, (state, action) => {
      state.salesPersonDetailReport.isLoading = false;
      state.salesPersonDetailReport.data = action.payload.data;
    });
    builder.addCase(getSalesPersonHistoryWithId.rejected, (state, action) => {
      state.salesPersonDetailReport.isLoading = false;
      state.salesPersonDetailReport.error = action.payload as string;
    });

    builder.addCase(getReportMetadata.pending, (state) => {
      state.metadataLoading = true;
    });
    builder.addCase(getReportMetadata.fulfilled, (state, action) => {
      state.metadataLoading = false;
      state.quotationStatuses = action.payload.quotationStatuses?.data || [];
      state.inquiryStatuses = action.payload.inquiryStatuses?.data || [];
      state.categories = action.payload.categories?.data || [];
    });
    builder.addCase(getReportMetadata.rejected, (state) => {
      state.metadataLoading = false;
    });

    builder.addCase(getProductsByCategory.fulfilled, (state, action) => {
      state.products = action.payload?.data || [];
    });
    builder.addCase(getVariantsByProduct.fulfilled, (state, action) => {
      state.variants = action.payload?.data || [];
    });
  },
});

export const { clearProducts, clearVariants } = reportSlice.actions;

// Selectors
export const inwardReportData = (state: RootState) => state.reports?.inwardReport?.data;
export const inwardReportRecords = (state: RootState) => state.reports?.inwardReport?.totalRecords;
export const inwardReportLoading = (state: RootState) => state.reports?.inwardReport?.isLoading;

export const saleReportData = (state: RootState) => state.reports?.saleReport?.data;
export const saleReportRecords = (state: RootState) => state.reports?.saleReport?.totalRecords;
export const saleReportLoading = (state: RootState) => state.reports?.saleReport?.isLoading;

export const purchaseEnquiryData = (state: RootState) => state.reports?.purchaseEnquiryReport?.data;
export const purchaseEnquiryRecords = (state: RootState) => state.reports?.purchaseEnquiryReport?.totalRecords;
export const purchaseEnquiryLoading = (state: RootState) => state.reports?.purchaseEnquiryReport?.isLoading;

export const salesEnquiryData = (state: RootState) => state.reports?.salesEnquiryReport?.data;
export const salesEnquiryRecords = (state: RootState) => state.reports?.salesEnquiryReport?.totalRecords;
export const salesEnquiryLoading = (state: RootState) => state.reports?.salesEnquiryReport?.isLoading;

export const customerReportData = (state: RootState) => state.reports?.customerReport?.data;
export const customerReportRecords = (state: RootState) => state.reports?.customerReport?.totalRecords;
export const customerReportLoading = (state: RootState) => state.reports?.customerReport?.isLoading;

export const customerDetailData = (state: RootState) => state.reports?.customerDetailReport?.data;
export const customerDetailLoading = (state: RootState) => state.reports?.customerDetailReport?.isLoading;

export const salesPersonReportData = (state: RootState) => state.reports?.salesPersonReport?.data;
export const salesPersonReportRecords = (state: RootState) => state.reports?.salesPersonReport?.totalRecords;
export const salesPersonReportLoading = (state: RootState) => state.reports?.salesPersonReport?.isLoading;

export const salesPersonDetailData = (state: RootState) => state.reports?.salesPersonDetailReport?.data;
export const salesPersonDetailLoading = (state: RootState) => state.reports?.salesPersonDetailReport?.isLoading;

export const receivableGstData = (state: RootState) => state.reports?.receivableGstReport?.data;
export const receivableGstRecords = (state: RootState) => state.reports?.receivableGstReport?.totalRecords;
export const receivableGstLoading = (state: RootState) => state.reports?.receivableGstReport?.isLoading;

export const payableGstData = (state: RootState) => state.reports?.payableGstReport?.data;
export const payableGstRecords = (state: RootState) => state.reports?.payableGstReport?.totalRecords;
export const payableGstLoading = (state: RootState) => state.reports?.payableGstReport?.isLoading;

export const itemWisePoData = (state: RootState) => state.reports?.itemWisePoReport?.data;
export const itemWisePoRecords = (state: RootState) => state.reports?.itemWisePoReport?.totalRecords;
export const itemWisePoLoading = (state: RootState) => state.reports?.itemWisePoReport?.isLoading;

export const itemWiseSoData = (state: RootState) => state.reports?.itemWiseSoReport?.data;
export const itemWiseSoRecords = (state: RootState) => state.reports?.itemWiseSoReport?.totalRecords;
export const itemWiseSoLoading = (state: RootState) => state.reports?.itemWiseSoReport?.isLoading;
export const itemWiseProfitData = (state: RootState) => state.reports?.itemWiseProfitReport?.data;
export const itemWiseProfitLoading = (state: RootState) => state.reports?.itemWiseProfitReport?.isLoading;

export const priceHistoryData = (state: RootState) => state.reports?.priceHistoryReport?.data;
export const priceHistoryRecords = (state: RootState) => state.reports?.priceHistoryReport?.totalRecords;
export const priceHistoryLoading = (state: RootState) => state.reports?.priceHistoryReport?.isLoading;

export const pendingDeliveryData = (state: RootState) => state.reports?.pendingDeliveryReport?.data;
export const pendingDeliveryRecords = (state: RootState) => state.reports?.pendingDeliveryReport?.totalRecords;
export const pendingDeliveryLoading = (state: RootState) => state.reports?.pendingDeliveryReport?.isLoading;

export const pendingGrnData = (state: RootState) => state.reports?.pendingGrnReport?.data;
export const pendingGrnRecords = (state: RootState) => state.reports?.pendingGrnReport?.totalRecords;
export const pendingGrnLoading = (state: RootState) => state.reports?.pendingGrnReport?.isLoading;

export const commissionLedgerReportData = (state: RootState) => state.reports.commissionLedgerReport.data;
export const commissionLedgerReportLoading = (state: RootState) => state.reports.commissionLedgerReport.isLoading;
export const commissionLedgerReportRecords = (state: RootState) => state.reports.commissionLedgerReport.totalRecords;

export const reportCategories = (state: RootState) => state.reports?.categories;
export const reportProducts = (state: RootState) => state.reports?.products;
export const reportVariants = (state: RootState) => state.reports?.variants;
export const reportsMetadataLoading = (state: RootState) => state.reports?.metadataLoading;

export default reportSlice.reducer;
