import { fulfilledState } from '@constants/common-constants';
import extraReducer from '@services/extraReducer';
import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import userService from './userService';
import { RootState } from '@store';

interface UserState {
  users: {
    data: any[];
    totalRecords: number;
    isLoading: boolean;
    error: string | null;
  };
  singleUser: {
    data: any | null;
    isLoading: boolean;
    error: string | null;
  };
  company: {
    data: any[];
    isLoading: boolean;
    error: string | null;
  };
  profileUpdate: {
    isLoading: boolean;
    error: string | null;
  };
  defaultCompanyUpdate: {
    isLoading: boolean;
    error: string | null;
  };
  gridConfig: {
    data: any;
    isLoading: boolean;
    error: string | null;
  };
  salespersons: {
    data: any[];
    isLoading: boolean;
    error: string | null;
  };
  logoUpload: {
    isLoading: boolean;
    error: string | null;
  };
}

const initialState: UserState = {
  users: { data: [], totalRecords: 0, isLoading: false, error: null },
  singleUser: { data: null, isLoading: false, error: null },
  company: { data: [], isLoading: false, error: null },
  profileUpdate: { isLoading: false, error: null },
  defaultCompanyUpdate: { isLoading: false, error: null },
  gridConfig: { data: {}, isLoading: false, error: null },
  salespersons: { data: [], isLoading: false, error: null },
  logoUpload: { isLoading: false, error: null },
};

export const getClientUsers = createAsyncThunk(
  'clientUser/getUsers',
  async (data: any, { rejectWithValue }) => {
    try {
      return await userService.getUsers(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getClientUser = createAsyncThunk(
  'clientUser/getUserById',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await userService.getUserById(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const createClientUser = createAsyncThunk(
  'clientUser/createUser',
  async (data: any, { rejectWithValue }) => {
    try {
      return await userService.createUser(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const updateClientUser = createAsyncThunk(
  'clientUser/updateUser',
  async ({ id, data }: { id: number | string; data: any }, { rejectWithValue }) => {
    try {
      return await userService.updateUser(id, data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const deleteClientUser = createAsyncThunk(
  'clientUser/deleteUser',
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await userService.deleteUser(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const activeUser = createAsyncThunk(
  'clientUser/activeUser',
  async (data: { user_id: number | string; is_active: number }, { rejectWithValue }) => {
    try {
      return await userService.activeUser(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const lockUser = createAsyncThunk(
  'clientUser/lockUser',
  async (data: { user_id: number | string; is_lock: number }, { rejectWithValue }) => {
    try {
      return await userService.lockUser(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getClientUsersDropdown = createAsyncThunk(
  'clientUser/getUsersDropdown',
  async (_, { rejectWithValue }) => {
    try {
      return await userService.getUsersDropdown();
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getDefaultCompany = createAsyncThunk(
  'clientUser/getDefaultCompany',
  async (_, { rejectWithValue }) => {
    try {
      return await userService.getDefaultCompany();
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const setDefaultCompany = createAsyncThunk(
  'clientUser/setDefaultCompany',
  async ({ company_id }: { company_id: number }, { rejectWithValue }) => {
    try {
      return await userService.setDefaultCompany(company_id);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const setClientUserLanguage = createAsyncThunk(
  'clientUser/setLanguage',
  async (data: { language: string }, { rejectWithValue }) => {
    try {
      return await userService.setUserLanguage(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const updateClientUserProfile = createAsyncThunk(
  'clientUser/updateProfile',
  async (data: any, { rejectWithValue }) => {
    try {
      return await userService.updateUserProfile(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const uploadUserProfileLogo = createAsyncThunk(
  'clientUser/uploadLogo',
  async (data: any, { rejectWithValue }) => {
    try {
      return await userService.uploadUserProfileLogo(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const fetchGridConfig = createAsyncThunk(
  'clientUser/fetchGridConfig',
  async (gridName: string, { rejectWithValue }) => {
    try {
      return await userService.getGridConfiguration(gridName);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const updateGridConfig = createAsyncThunk(
  'clientUser/updateGridConfig',
  async (data: any, { rejectWithValue }) => {
    try {
      return await userService.saveGridConfiguration(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const getSalespersonsDropdown = createAsyncThunk(
  'clientUser/getSalespersonsDropdown',
  async (_, { rejectWithValue }) => {
    try {
      return await userService.getSalespersons();
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

const userSlice = createSlice({
  name: 'clientUser',
  initialState,
  reducers: {
    setDefaultCompanyLocally: (state, action: PayloadAction<{ company_id: number }>) => {
      state.company.data = state.company.data.map((com) => ({
        ...com,
        is_default: com.company_id === action.payload.company_id,
      }));
    },
    updateUserStatusLocally: (state, action: PayloadAction<{ user_id: number | string; is_active: number }>) => {
      const { user_id, is_active } = action.payload;
      const index = state.users.data.findIndex((user) => user.user_id === user_id);
      if (index !== -1) {
        state.users.data[index].is_active = is_active;
      }
    },
    updateUserLockStatusLocally: (state, action: PayloadAction<{ user_id: number | string; is_lock: number }>) => {
      const { user_id, is_lock } = action.payload;
      const index = state.users.data.findIndex((user) => user.user_id === user_id);
      if (index !== -1) {
        state.users.data[index].is_lock = is_lock;
      }
    },
  },
  extraReducers: (builder) => {
    extraReducer(getClientUsers, 'users', fulfilledState[2])(builder),
      extraReducer(getClientUser, 'singleUser', fulfilledState[0])(builder),
      extraReducer(getClientUsersDropdown, 'users', fulfilledState[1])(builder),
      extraReducer(getSalespersonsDropdown, 'salespersons', fulfilledState[1])(builder),
      extraReducer(setClientUserLanguage, null, null)(builder),
      extraReducer(setDefaultCompany, null, null)(builder),
      extraReducer(getDefaultCompany, 'company', fulfilledState[1])(builder),
      extraReducer(updateClientUserProfile, null, null)(builder),
      extraReducer(uploadUserProfileLogo, 'logoUpload', fulfilledState[1])(builder),
      extraReducer(fetchGridConfig, 'gridConfig', fulfilledState[1])(builder),
      extraReducer(updateGridConfig, null, null)(builder),
      extraReducer(createClientUser, null, null)(builder),
      extraReducer(updateClientUser, null, null)(builder),
      extraReducer(deleteClientUser, null, null)(builder),
      extraReducer(activeUser, null, null)(builder),
      extraReducer(lockUser, null, null)(builder);
  },
});

export const users = (state: RootState) => state?.clientUser?.users?.data;
export const users_record = (state: RootState) => state?.clientUser?.users?.totalRecords;
export const users_loading = (state: RootState) => state?.clientUser?.users?.isLoading;

export const selectSingleUser = (state: RootState) => state?.clientUser?.singleUser?.data;
export const selectSingleUserLoading = (state: RootState) => state?.clientUser?.singleUser?.isLoading;

export const salespersons_list = (state: RootState) => state?.clientUser?.salespersons?.data;
export const salespersons_loading = (state: RootState) => state?.clientUser?.salespersons?.isLoading;

export const user_company = (state: RootState) => state?.clientUser?.company?.data;
export const user_company_loading = (state: RootState) => state?.clientUser?.company?.isLoading;

export const selectGridConfig = (state: RootState) => state?.clientUser?.gridConfig?.data;
export const selectGridConfigLoading = (state: RootState) => state?.clientUser?.gridConfig?.isLoading;

export const { setDefaultCompanyLocally, updateUserStatusLocally, updateUserLockStatusLocally } = userSlice.actions;
export default userSlice.reducer;
