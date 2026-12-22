import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import roleService from './roleService';
import { extraReducer } from '@/src/services';
import { fulfilledState } from '@/src/constants/common-constants';

interface RoleState {
  role_list_pagi: {
    data: any[];
    totalRecords: number;
    isLoading: boolean;
    error: string | null;
  };
  role_list: {
    data: any[];
    isLoading: boolean;
    error: string | null;
  };
  single_role: {
    data: any | null;
    isLoading: boolean;
    error: string | null;
  };
}

const initialState: RoleState = {
  role_list_pagi: {
    data: [],
    totalRecords: 0,
    isLoading: false,
    error: null,
  },
  role_list: {
    data: [],
    isLoading: false,
    error: null,
  },
  single_role: {
    data: null,
    isLoading: false,
    error: null,
  },
};

export const fetchRoleListPagination = createAsyncThunk(
  'role/fetchPagination',
  async (payload: any, { rejectWithValue }) => {
    try {
      const response = await roleService.getRoleListPagination(payload);
      return response;
    } catch (err: any) {
      return rejectWithValue(err?.message || 'Failed to fetch roles');
    }
  }
);

export const fetchAllRoles = createAsyncThunk(
  'role/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const response = await roleService.getRoles();
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err?.message || 'Failed to fetch roles');
    }
  }
);

export const createRole = createAsyncThunk(
  'role/create',
  async (payload: any, { rejectWithValue }) => {
    try {
      const response = await roleService.addRole(payload);
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err?.message || 'Failed to create role');
    }
  }
);

export const updateRole = createAsyncThunk(
  'role/update',
  async ({ id, payload }: { id: number; payload: any }, { rejectWithValue }) => {
    try {
      const response = await roleService.updateRole(id, payload);
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err?.message || 'Failed to update role');
    }
  }
);

export const deleteRole = createAsyncThunk(
  'role/delete',
  async (id: number, { rejectWithValue }) => {
    try {
      const response = await roleService.deleteRole(id);
      return { id, ...response.data };
    } catch (err: any) {
      return rejectWithValue(err?.message || 'Failed to delete role');
    }
  }
);

export const fetchSingleRole = createAsyncThunk(
  'role/fetchSingle',
  async (id: number, { rejectWithValue }) => {
    try {
      const response = await roleService.getSingleRole(id);
      return response;
    } catch (err: any) {
      return rejectWithValue(err?.message || 'Failed to fetch role');
    }
  }
);

const roleSlice = createSlice({
  name: 'role',
  initialState,
  reducers: {
    clearSingleRole: (state) => {
      state.single_role.data = null;
      state.single_role.error = null;
    },
  },
  extraReducers: (builder) => {
    extraReducer(fetchRoleListPagination, "role_list_pagi", fulfilledState[2])(builder),
      extraReducer(fetchAllRoles, "role_list", fulfilledState[1])(builder),
      extraReducer(fetchSingleRole, "single_role", fulfilledState[0])(builder),
      extraReducer(createRole, null, null)(builder),
      extraReducer(deleteRole, null, null)(builder),
      extraReducer(updateRole, null, null,)(builder);
  },
});

export const { clearSingleRole } = roleSlice.actions;

export const role_pagi = (state: any) => state.role.role_list_pagi?.data;
export const role_pagi_records = (state: any) => state.role.role_list_pagi?.totalRecords;
export const role_pagi_loading = (state: any) => state.role.role_list_pagi?.isLoading;
export const role_pagi_error = (state: any) => state.role.role_list_pagi?.error;

export const allRoles = (state: any) => state.role.role_list?.data;
export const allRoles_loading = (state: any) => state.role.role_list?.isLoading;
export const allRoles_error = (state: any) => state.role.role_list?.error;

export const singleRoleData = (state: any) => state.role.single_role?.data;
export const singleRole_loading = (state: any) => state.role.single_role?.isLoading;
export const singleRole_error = (state: any) => state.role.single_role?.error;

export default roleSlice.reducer;
