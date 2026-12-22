import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import extraReducer from '../../services/extraReducer';
import { permissionTemplateService } from './permissionTemplateService';
import { RootState } from '../../store';

export const fetchPermissionTemplatesPagination = createAsyncThunk(
  'permissionTemplate/fetchPagination',
  async (payload: any, thunkAPI) => {
    try {
      const response = await permissionTemplateService.getPermissionTemplatesPagination(payload);
      return response;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const fetchSinglePermissionTemplate = createAsyncThunk(
  'permissionTemplate/fetchSingle',
  async (id: number | string, thunkAPI) => {
    try {
      const response = await permissionTemplateService.getSinglePermissionTemplate(id);
      return response;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const createPermissionTemplate = createAsyncThunk(
  'permissionTemplate/create',
  async (payload: any, thunkAPI) => {
    try {
      const response = await permissionTemplateService.createPermissionTemplate(payload);
      return response;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const updatePermissionTemplate = createAsyncThunk(
  'permissionTemplate/update',
  async (data: { id: number | string; payload: any }, thunkAPI) => {
    try {
      const response = await permissionTemplateService.updatePermissionTemplate(data.id, data.payload);
      return response;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const activePermissionTemplate = createAsyncThunk(
  'permissionTemplate/toggleActive',
  async (data: { id: number | string; payload: { is_active: number } }, thunkAPI) => {
    try {
      const response = await permissionTemplateService.activePermissionTemplate(data.id, data.payload);
      return response;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const deletePermissionTemplate = createAsyncThunk(
  'permissionTemplate/delete',
  async (id: number | string, thunkAPI) => {
    try {
      const response = await permissionTemplateService.deletePermissionTemplate(id);
      return response;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

interface PermissionTemplateState {
  listPagi: {
    isLoading: boolean;
    data: any[];
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    error: any;
  };
  single: {
    isLoading: boolean;
    data: any | null;
    error: any;
  };
}

const initialState: PermissionTemplateState = {
  listPagi: {
    isLoading: false,
    data: [],
    totalRecords: 0,
    totalPages: 0,
    currentPage: 1,
    error: null,
  },
  single: {
    isLoading: false,
    data: null,
    error: null,
  },
};

const permissionTemplateSlice = createSlice({
  name: 'permissionTemplate',
  initialState,
  reducers: {
    clearSingleTemplate: (state) => {
      state.single.data = null;
      state.single.error = null;
    },
  },
  extraReducers: (builder) => {
    extraReducer(fetchPermissionTemplatesPagination, 'listPagi', 'list')(builder);
    extraReducer(fetchSinglePermissionTemplate, 'single', 'single')(builder);
  },
});

export const { clearSingleTemplate } = permissionTemplateSlice.actions;

// Selectors
export const selectPermissionTemplatePagi = (state: RootState) => state.permissionTemplate.listPagi;
export const selectSinglePermissionTemplate = (state: RootState) => state.permissionTemplate.single;

export default permissionTemplateSlice.reducer;
