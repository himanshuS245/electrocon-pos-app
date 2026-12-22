import { fulfilledState } from '@constants/common-constants';
import extraReducer from '@services/extraReducer';
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  getFinancialYearsPagi,
  getSingleFinancialYear,
  getFinancialYearDropdown,
  createFinancialYear,
  updateFinancialYear,
  deleteFinancialYear,
  activateFinancialYear,
  closeFinancialYear,
} from './financialYearService';
import { RootState } from '@store';

interface FinancialYearState {
  financial_year_list: {
    data: any[];
    totalRecords: number;
    isLoading: boolean;
    error: string | null;
  };
  financial_year: {
    data: any;
    isLoading: boolean;
    error: string | null;
  };
  financial_year_dropdown: {
    data: any[];
    isLoading: boolean;
    error: string | null;
  };
}

const initialState: FinancialYearState = {
  financial_year_list: { data: [], totalRecords: 0, isLoading: false, error: null },
  financial_year: { data: null, isLoading: false, error: null },
  financial_year_dropdown: { data: [], isLoading: false, error: null },
};

export const fetchFinancialYearsPagi = createAsyncThunk(
  'financialYear/fetchList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await getFinancialYearsPagi(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const fetchSingleFinancialYear = createAsyncThunk(
  'financialYear/fetchSingle',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await getSingleFinancialYear(id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const fetchFinancialYearDropdown = createAsyncThunk(
  'financialYear/fetchDropdown',
  async (_, { rejectWithValue }) => {
    try {
      const res = await getFinancialYearDropdown();
      if (res) {
        let list: any[] = [];
        let isWrapped = false;
        if (res && Array.isArray(res.data)) {
          list = res.data;
          isWrapped = true;
        } else if (Array.isArray(res)) {
          list = res;
        }

        if (list && list.length > 0) {
          const activeIndex = list.findIndex((fy: any) => fy.is_active === 1);
          if (activeIndex > 0) {
            const sortedList = [...list];
            const [activeItem] = sortedList.splice(activeIndex, 1);
            sortedList.unshift(activeItem);

            if (isWrapped) {
              return {
                ...res,
                data: sortedList,
              };
            } else {
              return sortedList;
            }
          }
        }
      }
      return res;
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const createFinancialYearAction = createAsyncThunk(
  'financialYear/create',
  async (data: any, { rejectWithValue }) => {
    try {
      return await createFinancialYear(data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const updateFinancialYearAction = createAsyncThunk(
  'financialYear/update',
  async ({ id, data }: { id: number | string; data: any }, { rejectWithValue }) => {
    try {
      return await updateFinancialYear(id, data);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const deleteFinancialYearAction = createAsyncThunk(
  'financialYear/delete',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await deleteFinancialYear(id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const activateFinancialYearAction = createAsyncThunk(
  'financialYear/activate',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await activateFinancialYear(id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const closeFinancialYearAction = createAsyncThunk(
  'financialYear/close',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await closeFinancialYear(id);
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

const financialYearSlice = createSlice({
  name: 'financialYear',
  initialState,
  reducers: {
    clearSingleFinancialYear: (state) => {
      state.financial_year.data = null;
    },
  },
  extraReducers: (builder) => {
    extraReducer(fetchFinancialYearsPagi, 'financial_year_list', fulfilledState[2])(builder);
    extraReducer(fetchSingleFinancialYear, 'financial_year', fulfilledState[0])(builder);
    extraReducer(fetchFinancialYearDropdown, 'financial_year_dropdown', fulfilledState[1])(builder);
    extraReducer(createFinancialYearAction, null, null)(builder);
    extraReducer(updateFinancialYearAction, null, null)(builder);
    extraReducer(deleteFinancialYearAction, null, null)(builder);
    extraReducer(activateFinancialYearAction, null, null)(builder);
    extraReducer(closeFinancialYearAction, null, null)(builder);
  },
});

// Selectors
export const financialYearListData = (state: RootState) => state.financialYear.financial_year_list.data;
export const financialYearListLoading = (state: RootState) => state.financialYear.financial_year_list.isLoading;
export const financialYearListRecords = (state: RootState) => state.financialYear.financial_year_list.totalRecords;

export const singleFinancialYearData = (state: RootState) => state.financialYear.financial_year.data;
export const singleFinancialYearLoading = (state: RootState) => state.financialYear.financial_year.isLoading;

export const selectFinancialYearDropdown = (state: RootState) => state.financialYear.financial_year_dropdown.data;
export const selectFinancialYearDropdownLoading = (state: RootState) => state.financialYear.financial_year_dropdown.isLoading;

export const { clearSingleFinancialYear } = financialYearSlice.actions;
export default financialYearSlice.reducer;
