import { createSlice, PayloadAction, createAsyncThunk } from '@reduxjs/toolkit';
import authService from './authService';
import { Utils } from '@constants/utils';
import { setConfigValues, setLanguage } from '@store/slices/themeSlice';
import { setClientUserLanguage } from '../user/userSlice';

interface AuthState {
  token: string | null;
  user: any | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  error: string | null;
  otpSent: boolean;
  isVerifyingOtp: boolean;
  companiesList: any[] | null;
  tempToken: string | null;
  tempUser: any | null;
  profile: {
    data: any | null;
    isLoading: boolean;
    error: string | null;
  };
  sessions: {
    data: any | null;
    isLoading: boolean;
    logoutLoading: boolean;
    error: string | null;
  };
}

const initialState: AuthState = {
  token: null,
  user: null,
  isLoggedIn: false,
  isLoading: false,
  error: null,
  otpSent: false,
  isVerifyingOtp: false,
  companiesList: null,
  tempToken: null,
  tempUser: null,
  profile: {
    data: null,
    isLoading: false,
    error: null,
  },
  sessions: {
    data: null,
    isLoading: false,
    logoutLoading: false,
    error: null,
  },
};

const ensureProfileState = (state: AuthState) => {
  if (!state.profile) {
    state.profile = { ...initialState.profile };
  }
};

const ensureSessionsState = (state: AuthState) => {
  if (!state.sessions) {
    state.sessions = { ...initialState.sessions };
  }
};

export const loginAsync = createAsyncThunk(
  'auth/login',
  async (data: any, { dispatch, rejectWithValue }) => {
    try {
      const response = await authService.login(data);
      await Utils.storeAuthData(response.data);
      if (response.data.user?.config) {
        dispatch(setConfigValues(response.data.user.config));
      }
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const sendOtpAsync = createAsyncThunk(
  'auth/sendOtp',
  async (data: { email: string }, { rejectWithValue }) => {
    try {
      const response = await authService.sendOtp(data);
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const verifyOtpAsync = createAsyncThunk(
  'auth/verifyOtp',
  async (data: { email: string; otp: string; user_native: any }, { dispatch, rejectWithValue }) => {
    try {
      const response = await authService.verifyOtp(data);
      await Utils.storeAuthData(response.data);
      if (response.data.user?.config) {
        dispatch(setConfigValues(response.data.user.config));
      }
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const forgotPasswordAsync = createAsyncThunk(
  'auth/forgotPassword',
  async (data: { email: string }, { rejectWithValue }) => {
    try {
      const response = await authService.forgotPassword(data);
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const verifyTokenAsync = createAsyncThunk(
  'auth/verifyToken',
  async (token: string, { rejectWithValue }) => {
    try {
      const response = await authService.verifyToken(token);
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const resetPasswordAsync = createAsyncThunk(
  'auth/resetPassword',
  async (data: any, { rejectWithValue }) => {
    try {
      const response = await authService.resetPassword(data);
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const setDefaultCompanyAsync = createAsyncThunk(
  'auth/setDefaultCompany',
  async (data: { company_id: number; token: string }, { rejectWithValue, getState }) => {
    try {
      const response = await authService.setDefaultCompany(data);
      const state = getState() as { auth: AuthState };
      const user = {
        ...state.auth.tempUser,
        default_company_id: data.company_id,
      };
      await Utils.storeAuthData({ token: data.token, user });
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err);
    }
  }
);

export const fetchProfile = createAsyncThunk(
  'auth/fetchProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authService.getProfile();
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const changePasswordAsync = createAsyncThunk(
  'auth/changePassword',
  async (data: any, { rejectWithValue }) => {
    try {
      const response = await authService.changePassword(data);
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const fetchUserSessionsAsync = createAsyncThunk(
  'auth/fetchUserSessions',
  async (userId: number | string, { rejectWithValue }) => {
    try {
      const response = await authService.getSessions(userId);
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const logoutSessionsAsync = createAsyncThunk(
  'auth/logoutSessions',
  async (accesstoken_ids: string[], { rejectWithValue }) => {
    try {
      const response = await authService.logoutSessions(accesstoken_ids);
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const updateUserLoginLimitsAsync = createAsyncThunk(
  'auth/updateUserLoginLimits',
  async (data: { user_id: number | string; max_web_login_count: number; max_app_login_count: number }, { rejectWithValue }) => {
    try {
      const response = await authService.updateLoginLimits(data);
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

export const logoutCurrentAsync = createAsyncThunk(
  'auth/logoutCurrent',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authService.logoutCurrent();
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err?.message || err);
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    resetOtpState: (state) => {
      state.otpSent = false;
      state.isVerifyingOtp = false;
    },
    setAuthData: (state, action: PayloadAction<{ token: string; user: any }>) => {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.isLoggedIn = true;
      state.isLoading = false;
    },
    logout: (state) => {
      state.token = null;
      state.user = null;
      state.isLoggedIn = false;
      state.isLoading = false;
      state.companiesList = null;
      state.profile = { ...initialState.profile };
      state.sessions = { ...initialState.sessions };
    },
    setCompaniesList: (state, action: PayloadAction<any[]>) => {
      state.companiesList = action.payload;
    },
    setAuthDefaultCompany: (state, action: PayloadAction<number>) => {
      if (state.user) {
        state.user.default_company_id = action.payload;
      }
    },
    setAuthUserConfig: (state, action: PayloadAction<Record<string, any>>) => {
      if (state.user) {
        state.user.config = {
          ...state.user.config,
          ...action.payload,
        };
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        if (action.payload.token && (!action.payload.companiesList || action.payload.companiesList.length === 0 || action.payload.user?.default_company_id === 0 || action.payload.user?.default_company_id)) {
          state.token = action.payload.token;
          state.user = action.payload.user;
          state.isLoggedIn = true;
        } else {
          state.tempToken = action.payload.token;
          state.tempUser = action.payload.user;
        }
        state.companiesList = action.payload.companiesList || null;
      })
      .addCase(loginAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Send OTP
      .addCase(sendOtpAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(sendOtpAsync.fulfilled, (state) => {
        state.isLoading = false;
        state.otpSent = true;
      })
      .addCase(sendOtpAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Verify OTP
      .addCase(verifyOtpAsync.pending, (state) => {
        state.isVerifyingOtp = true;
        state.error = null;
      })
      .addCase(verifyOtpAsync.fulfilled, (state, action) => {
        state.isVerifyingOtp = false;
        if (action.payload.token && (!action.payload.companiesList || action.payload.companiesList.length === 0 || action.payload.user?.default_company_id === 0 || action.payload.user?.default_company_id)) {
          state.token = action.payload.token;
          state.user = action.payload.user;
          state.isLoggedIn = true;
        } else {
          state.tempToken = action.payload.token;
          state.tempUser = action.payload.user;
        }
        state.companiesList = action.payload.companiesList || null;
      })
      .addCase(verifyOtpAsync.rejected, (state, action) => {
        state.isVerifyingOtp = false;
        state.error = action.payload as string;
      })
      // Set Default Company
      .addCase(setDefaultCompanyAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(setDefaultCompanyAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        state.token = state.tempToken;
        state.user = { ...state.tempUser, default_company_id: action.meta.arg.company_id };
        state.isLoggedIn = true;
        state.tempToken = null;
        state.tempUser = null;
        state.companiesList = null;
      })
      .addCase(setDefaultCompanyAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Verify Token (Reset Password)
      .addCase(verifyTokenAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(verifyTokenAsync.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(verifyTokenAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Reset Password
      .addCase(resetPasswordAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(resetPasswordAsync.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(resetPasswordAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Fetch Profile
      .addCase(fetchProfile.pending, (state) => {
        ensureProfileState(state);
        state.profile.isLoading = true;
        state.profile.error = null;
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        ensureProfileState(state);
        state.profile.isLoading = false;
        state.profile.data = action.payload;
        // Optionally update the main user object if needed
        if (state.user && action.payload) {
          state.user = { ...state.user, ...action.payload };
        }
      })
      .addCase(fetchProfile.rejected, (state, action) => {
        ensureProfileState(state);
        state.profile.isLoading = false;
        state.profile.error = action.payload as string;
      })
      // Change Password
      .addCase(changePasswordAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(changePasswordAsync.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(changePasswordAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Set Language
      .addCase(setClientUserLanguage.fulfilled, (state, action) => {
        if (state.user) {
          state.user.language = action.meta.arg.language;
        }
      })
      // Fetch User Sessions
      .addCase(fetchUserSessionsAsync.pending, (state) => {
        ensureSessionsState(state);
        state.sessions.isLoading = true;
        state.sessions.error = null;
      })
      .addCase(fetchUserSessionsAsync.fulfilled, (state, action) => {
        ensureSessionsState(state);
        state.sessions.isLoading = false;
        state.sessions.data = action.payload;
      })
      .addCase(fetchUserSessionsAsync.rejected, (state, action) => {
        ensureSessionsState(state);
        state.sessions.isLoading = false;
        state.sessions.error = action.payload as string;
      })
      // Logout Sessions
      .addCase(logoutSessionsAsync.pending, (state) => {
        ensureSessionsState(state);
        state.sessions.logoutLoading = true;
      })
      .addCase(logoutSessionsAsync.fulfilled, (state, action) => {
        ensureSessionsState(state);
        state.sessions.logoutLoading = false;
        const loggedOutIds: string[] = action.meta.arg;
        if (state.sessions.data?.sessions) {
          state.sessions.data.sessions = state.sessions.data.sessions.filter(
            (s: any) => !loggedOutIds.includes(s.accesstoken_id)
          );
        }
      })
      .addCase(logoutSessionsAsync.rejected, (state) => {
        ensureSessionsState(state);
        state.sessions.logoutLoading = false;
      });
  },
});

export const {
  setLoading,
  setAuthData,
  logout,
  clearError,
  resetOtpState,
  setCompaniesList,
  setAuthDefaultCompany,
  setAuthUserConfig,
} = authSlice.actions;

export const selectUser = (state: { auth: AuthState }) => state.auth.user;

export default authSlice.reducer;
