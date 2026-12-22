import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getAllCompanyDueIntervalsAPI, activeCompanyApi, createCompany, deleteCompany, getCompany, getCompanyPagi, getCompanySettings, getCompanyWithStore, singleCompany, updateComapny, updateCompanySettings, createBankApi, getBanksApi, updateBankApi, deleteBankApi, getInvoiceTemplate, updateInvoiceTemplate, getAllInvoiceTemplates, createClientQrApi, getValidationSettings, updateValidationSettings } from './companyService';
import extraReducer from '@services/extraReducer';
import { fulfilledState } from '@constants/common-constants';
import { RootState } from '@store';
import userService from '../user/userService';

interface CompanyState {
  dueIntervals: { data: any[]; isLoading: boolean; error: string | null };
  company_list: { isLoading: boolean; data: any[] };
  company_store_list: { isLoading: boolean; data: any[] };
  company_list_pagi: { isLoading: boolean; data: any[]; totalRecords: number };
  company: { isLoading: boolean; data: any };
  settings: { isLoading: boolean; data: any[] };
  banks: { isLoading: boolean; data: any[] };
  bank: { isLoading: boolean; data: any };
  invoice_template: { isLoading: boolean; data: any };
  all_invoice_templates: { isLoading: boolean; data: any };
  companyUploads: { data: any[]; isLoading: boolean; error: string | null };
  companyLogoUploads: { data: any[]; isLoading: boolean; error: string | null };
  validationSettings: { isLoading: boolean; data: any };
}

const initialState: CompanyState = {
  dueIntervals: { data: [], isLoading: false, error: null },
  company_list: { isLoading: false, data: [] },
  company_store_list: { isLoading: false, data: [] },
  company_list_pagi: { isLoading: false, data: [], totalRecords: 0 },
  company: { isLoading: false, data: {} },
  settings: { isLoading: false, data: [] },
  banks: { isLoading: false, data: [] },
  bank: { isLoading: false, data: {} },
  invoice_template: { isLoading: false, data: {} },
  all_invoice_templates: { isLoading: false, data: {} },
  companyUploads: { data: [], isLoading: false, error: null },
  companyLogoUploads: { data: [], isLoading: false, error: null },
  validationSettings: { isLoading: false, data: null },
};

export const fetchDueIntervals = createAsyncThunk(
  'company/fetchDueIntervals',
  async (_, { rejectWithValue }) => {
    try {
      return await getAllCompanyDueIntervalsAPI();
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getAllCompany = createAsyncThunk(
  "companies/get-company-list",
  async (_, { rejectWithValue }) => {
    try {
      let res = await getCompany();
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const getAllCompanyWithStore = createAsyncThunk(
  "companies/get-company-store-list",
  async (_, { rejectWithValue }) => {
    try {
      let res = await getCompanyWithStore();
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const getAllCompanyPagination = createAsyncThunk(
  "companies/get-company-list-pagination",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await getCompanyPagi(data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const createNewCompany = createAsyncThunk(
  "companies/create-company",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await createCompany(data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const deleteCompanyByID = createAsyncThunk(
  "companies/delete-company",
  async (id: number | string, { rejectWithValue }) => {
    try {
      let res = await deleteCompany(id);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const getSingleCompany = createAsyncThunk(
  "companies/get-single-company",
  async (id: number | string, { rejectWithValue }) => {
    try {
      let res = await singleCompany(id);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const updateCompanyByID = createAsyncThunk(
  "companies/update-company",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await updateComapny(data.id, data.data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const activeCompany = createAsyncThunk(
  "companies/company-active",
  async (payload: any, { rejectWithValue }) => {
    try {
      let res = await activeCompanyApi(payload);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const GetCompanySettings = createAsyncThunk(
  "companies/company-settings",
  async (id: number | string, { rejectWithValue }) => {
    try {
      let res = await getCompanySettings(id);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const UpdateCompanySettings = createAsyncThunk(
  "companies/company-settings-update",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await updateCompanySettings(data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

// Bank Thunks
export const CreateBank = createAsyncThunk(
  "companies/create-bank",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await createBankApi(data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const GetBanks = createAsyncThunk(
  "companies/get-banks",
  async (company_id: number | string, { rejectWithValue }) => {
    try {
      let res = await getBanksApi(company_id);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const UpdateBank = createAsyncThunk(
  "companies/update-bank",
  async ({ bank_id, data }: any, { rejectWithValue }) => {
    try {
      let res = await updateBankApi(bank_id, data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const DeleteBank = createAsyncThunk(
  "companies/delete-bank",
  async (bank_id: number | string, { rejectWithValue }) => {
    try {
      let res = await deleteBankApi(bank_id);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

//! Invoice Template Thunks
export const GetCompanyInvoiceTemplate = createAsyncThunk(
  "companies/get-company-invoice-template",
  async (company_id: number | string, { rejectWithValue }) => {
    try {
      let res = await getInvoiceTemplate(company_id);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);
export const GetAllInvoiceTemplates = createAsyncThunk(
  "companies/get-all-invoice-templates",
  async (_, { rejectWithValue }) => {
    try {
      let res = await getAllInvoiceTemplates();
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const UpdateCompanyInvoiceTemplate = createAsyncThunk(
  "companies/update-company-invoice-template",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await updateInvoiceTemplate(data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const fetchCompanyUploads = createAsyncThunk(
  'company/fetchUploads',
  async (companyId: string | number, { rejectWithValue }) => {
    try {
      return await userService.getFiles({ type: 'company', id: companyId });
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const deleteCompanyUpload = createAsyncThunk(
  'company/deleteUpload',
  async (uploadId: string | number, { rejectWithValue }) => {
    try {
      return await userService.fileDelete(uploadId);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchCompanyLogoUploads = createAsyncThunk(
  'company/fetchLogoUploads',
  async (companyId: string | number, { rejectWithValue }) => {
    try {
      return await userService.getFiles({ type: 'company_logo', id: companyId });
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const deleteCompanyLogoUpload = createAsyncThunk(
  'company/deleteLogoUpload',
  async (uploadId: string | number, { rejectWithValue }) => {
    try {
      return await userService.fileDelete(uploadId);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const GetValidationSettings = createAsyncThunk(
  "companies/get-validation-settings",
  async (id: number | string, { rejectWithValue }) => {
    try {
      let res = await getValidationSettings(id);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const UpdateValidationSettings = createAsyncThunk(
  "companies/update-validation-settings",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await updateValidationSettings(data);
      return res;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

const companySlice = createSlice({
  name: 'company',
  initialState,
  reducers: {
    clearCompanyState: (state) => {
      state.dueIntervals = initialState.dueIntervals;
      state.company = initialState.company;
      state.settings = initialState.settings;
      state.banks = initialState.banks;
      state.bank = initialState.bank;
      state.invoice_template = initialState.invoice_template;
      state.all_invoice_templates = initialState.all_invoice_templates;
      state.companyUploads.data = [];
      state.companyLogoUploads.data = [];
      state.validationSettings = initialState.validationSettings;
    },
    updateCompanyStatusLocally: (state, action) => {
      const { company_id, is_active } = action.payload;
      const index = state.company_list_pagi.data.findIndex(
        (cat) => cat.company_id === company_id
      );
      if (index !== -1) {
        state.company_list_pagi.data[index].is_active = is_active;
      }
    },
    clearTemplateState: (state) => {
      state.invoice_template = initialState.invoice_template;
      state.all_invoice_templates = initialState.all_invoice_templates;
    },
    clearValidationSettings: (state) => {
      state.validationSettings = initialState.validationSettings;
    }
  },
  extraReducers: (builder) => {
    extraReducer(fetchDueIntervals, 'dueIntervals', fulfilledState[1])(builder),
      extraReducer(getAllCompany, "company_list", fulfilledState[1])(builder),
      extraReducer(getAllCompanyWithStore, "company_store_list", fulfilledState[1])(builder),
      extraReducer(getAllCompanyPagination, "company_list_pagi", fulfilledState[2])(builder),
      extraReducer(createNewCompany, null, null)(builder),
      extraReducer(GetCompanySettings, "settings", fulfilledState[1])(builder),
      extraReducer(deleteCompanyByID, null, null)(builder),
      extraReducer(getSingleCompany, "company", fulfilledState[0])(builder),
      extraReducer(updateCompanyByID, null, null)(builder),
      extraReducer(GetBanks, "banks", fulfilledState[1])(builder),
      extraReducer(CreateBank, null, null)(builder),
      extraReducer(UpdateBank, null, null)(builder),
      extraReducer(DeleteBank, null, null)(builder),
      extraReducer(GetCompanyInvoiceTemplate, "invoice_template", fulfilledState[1])(builder),
      extraReducer(GetAllInvoiceTemplates, "all_invoice_templates", fulfilledState[1])(builder),
      extraReducer(fetchCompanyUploads, 'companyUploads', fulfilledState[1])(builder),
      extraReducer(deleteCompanyUpload, null, null)(builder),
      extraReducer(fetchCompanyLogoUploads, 'companyLogoUploads', fulfilledState[1])(builder),
      extraReducer(deleteCompanyLogoUpload, null, null)(builder),
      extraReducer(GetValidationSettings, "validationSettings", fulfilledState[1])(builder),
      builder.addCase(UpdateValidationSettings.fulfilled, (state, action) => {
        const settings = action.payload?.data?.settings || action.meta?.arg?.settings;
        if (settings) {
          state.validationSettings.data = settings;
        }
      });
  },
});

export const { clearCompanyState, clearTemplateState, updateCompanyStatusLocally, clearValidationSettings } = companySlice.actions;

export const selectDueIntervals = (state: RootState) => state.company.dueIntervals.data;
export const selectDueIntervalsLoading = (state: RootState) => state.company.dueIntervals.isLoading;

export const company_pagi = (state: RootState) => state.company?.company_list_pagi?.data;
export const company_pagi_records = (state: RootState) => state.company?.company_list_pagi?.totalRecords;
export const company_pagi_loading = (state: RootState) => state.company?.company_list_pagi?.isLoading;
export const companies = (state: RootState) => state.company?.company_list?.data;
export const companies_loading = (state: RootState) => state.company?.company_list?.isLoading;

export const company_store = (state: RootState) => state.company?.company_store_list?.data;

export const Settings = (state: RootState) => state.company?.settings?.data;

export const single_company = (state: RootState) => state.company?.company?.data;
export const single_company_loading = (state: RootState) => state.company?.company?.isLoading;

// Bank selectors
export const banks = (state: RootState) => state.company?.banks?.data;
export const banks_loading = (state: RootState) => state.company?.banks?.isLoading;
export const bank = (state: RootState) => state.company?.bank?.data;

//! Invoice template selectors
export const invoice_template = (state: RootState) => state.company?.invoice_template?.data?.raw_data;
export const invoice_template_loading = (state: RootState) => state.company?.invoice_template?.isLoading;

//! All invoice template selectors
export const all_invoice_templates = (state: RootState) => state.company?.all_invoice_templates?.data?.raw_data;
export const all_invoice_templates_loading = (state: RootState) => state.company?.all_invoice_templates?.isLoading;

export const selectCompanyUploads = (state: RootState) => state.company.companyUploads.data;
export const selectCompanyUploadsLoading = (state: RootState) => state.company.companyUploads.isLoading;

export const selectCompanyLogoUploads = (state: RootState) => state.company.companyLogoUploads.data;
export const selectCompanyLogoUploadsLoading = (state: RootState) => state.company.companyLogoUploads.isLoading;

export const selectValidationSettings = (state: RootState) => state.company?.validationSettings?.data;
export const selectValidationSettingsLoading = (state: RootState) => state.company?.validationSettings?.isLoading;
export const isNegativeStockAllowed = (state: RootState) =>
  state.company?.validationSettings?.data?.company?.allow_negative_stock === 1;

export default companySlice.reducer;
