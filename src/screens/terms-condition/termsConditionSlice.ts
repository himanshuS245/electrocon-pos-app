import { fulfilledState } from '@constants/common-constants';
import extraReducer from '@services/extraReducer';
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  getTermsConditionPagination,
  getTermsConditionById,
  createTermsCondition,
  updateTermsCondition,
  deleteTermsCondition,
  getTermsConditionListByType,
  getTermsByVendor
} from '@/src/services/termsConditionService';
import { RootState } from '@store';

interface TermsConditionState {
  terms_condition_list_pagi: {
    data: any[];
    totalRecords: number;
    isLoading: boolean;
    error: string | null;
  };
  terms_condition: {
    data: any;
    isLoading: boolean;
    error: string | null;
  };
  tearms_condition_list: {
    data: any;
    isLoading: boolean;
  };
}

const initialState: TermsConditionState = {
  terms_condition_list_pagi: { data: [], totalRecords: 0, isLoading: false, error: null },
  terms_condition: { data: null, isLoading: false, error: null },
  tearms_condition_list: { data: null, isLoading: false },
};


export const fetchTermsConditionByType = createAsyncThunk(
  "termsCondition/fetch-list-by-type",
  async (type: string, { rejectWithValue }) => {
    try {
      let res = await getTermsConditionListByType(type);
      return res;
    } catch (error: any) {
      return rejectWithValue(error);
    }
  }
);

export const fetchTermsConditionList = createAsyncThunk(
  'termsCondition/fetchList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await getTermsConditionPagination(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const fetchSingleTermsCondition = createAsyncThunk(
  'termsCondition/fetchSingle',
  async (id: number, { rejectWithValue }) => {
    try {
      return await getTermsConditionById(id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const createTermsConditionAction = createAsyncThunk(
  'termsCondition/create',
  async (data: any, { rejectWithValue }) => {
    try {
      return await createTermsCondition(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const updateTermsConditionAction = createAsyncThunk(
  'termsCondition/update',
  async ({ id, data }: { id: number; data: any }, { rejectWithValue }) => {
    try {
      return await updateTermsCondition(id, data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const removeTermsConditionAction = createAsyncThunk(
  'termsCondition/remove',
  async (id: number, { rejectWithValue }) => {
    try {
      return await deleteTermsCondition(id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const getTermsByVendorId = createAsyncThunk(
  'termsCondition/fetch-by-vendor',
  async (id: number, { rejectWithValue }) => {
    try {
      return await getTermsByVendor(id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

const termsConditionSlice = createSlice({
  name: 'termsCondition',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    extraReducer(fetchTermsConditionByType, "tearms_condition_list", fulfilledState[1])(builder),
      extraReducer(fetchTermsConditionList, 'terms_condition_list_pagi', fulfilledState[2])(builder);
    extraReducer(fetchSingleTermsCondition, 'terms_condition', fulfilledState[1])(builder);
    extraReducer(createTermsConditionAction, null, null)(builder);
    extraReducer(updateTermsConditionAction, null, null)(builder);
    extraReducer(removeTermsConditionAction, null, null)(builder);
  },
});

export const getAllTerms = (state: RootState) => state.termsCondition.tearms_condition_list.data;
export const getAllTermsLoading = (state: RootState) => state.termsCondition.tearms_condition_list.isLoading;


export const termsConditionListData = (state: RootState) => state.termsCondition.terms_condition_list_pagi.data;
export const termsConditionListLoading = (state: RootState) => state.termsCondition.terms_condition_list_pagi.isLoading;
export const termsConditionListRecords = (state: RootState) => state.termsCondition.terms_condition_list_pagi.totalRecords;

export const singleTermsConditionData = (state: RootState) => state.termsCondition.terms_condition.data;
export const singleTermsConditionLoading = (state: RootState) => state.termsCondition.terms_condition.isLoading;

export default termsConditionSlice.reducer;
