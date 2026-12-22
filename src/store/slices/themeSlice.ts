import { fulfilledState } from '@/src/constants/common-constants';
import { Utils } from '@/src/constants/utils';
import extraReducer from '@/src/services/extraReducer';
import translations from '@i18n/translations';
import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import themeService, { ConfigPayload } from '@services/themeService';
import { ThemeColorConfig } from '@theme/theme';

interface ThemeState {
  config: {
    data: Record<string, any>;
    isLoading: boolean;
    error: string | null;
  };
  logoUpload: {
    data: any;
    isLoading: boolean;
    error: string | null;
  };
  notifications: {
    data: any[];
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    total: number;
    isLoading: boolean;
    error: string | null;
  };
  all_notifications: {
    data: any[];
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    total: number;
    isLoading: boolean;
    error: string | null;
  };
  clientQR: {
    data: {
      qr?: string;
      upiLink?: string;
      upiId?: string;
    } | null;
    isLoading: boolean;
    error: string | null;
  };
  selectedTheme: typeof Utils.themeColors[number];
  fontSize: number;
  language: string;
  translations: any;
  upiId: string;
  logo: string | null;
  globalLoading: boolean;
}

const initialState: ThemeState = {
  config: { data: {}, isLoading: false, error: null },
  logoUpload: { data: null, isLoading: false, error: null },
  notifications: { data: [], totalRecords: 0, totalPages: 0, currentPage: 1, total: 0, isLoading: false, error: null },
  all_notifications: { data: [], totalRecords: 0, totalPages: 0, currentPage: 1, total: 0, isLoading: false, error: null },
  clientQR: { data: null, isLoading: false, error: null },
  selectedTheme: Utils.themeColors.find((c) => c.colorId === 30) || Utils.themeColors[3],
  fontSize: 0,
  language: Utils.DEFAULT_LANGUAGE,
  translations: translations[Utils.DEFAULT_LANGUAGE] || translations['en'],
  upiId: '',
  logo: null,
  globalLoading: false,
};

const ensureThemeState = (state: ThemeState) => {
  state.config ||= { ...initialState.config };
  state.logoUpload ||= { ...initialState.logoUpload };
  state.notifications ||= { ...initialState.notifications };
  state.clientQR ||= { ...initialState.clientQR };
  state.selectedTheme ||= initialState.selectedTheme;
  state.language ||= initialState.language;
  state.translations ||= translations[state.language] || initialState.translations;
  state.upiId ||= initialState.upiId;
  state.logo ??= initialState.logo;
  state.globalLoading ??= initialState.globalLoading;
  state.fontSize = Number(state.fontSize) || initialState.fontSize;
};

const parseThemeColors = (value: any): ThemeColorConfig | null => {
  if (!value) return null;
  if (typeof value !== 'string') return value;

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const applyConfigToState = (state: ThemeState, configData: Record<string, any>) => {
  const parsedTheme = parseThemeColors(configData.themeColors);
  if (parsedTheme) {
    state.selectedTheme = parsedTheme;
  }

  if (configData.posFontSize !== undefined && configData.posFontSize !== null) {
    state.fontSize = Number(configData.posFontSize) || 0;
  }

  state.upiId = configData.upiId || '';
  state.logo = configData.logo || null;
};

export const getAllUserConfigs = createAsyncThunk(
  'theme/getAllUserConfigs',
  async (_, { rejectWithValue }) => {
    try {
      return await themeService.getConfig();
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const createNewConfig = createAsyncThunk(
  'theme/createNewConfig',
  async (data: ConfigPayload, { rejectWithValue }) => {
    try {
      return await themeService.createConfig(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const uploadCompanyLogo = createAsyncThunk(
  'theme/uploadCompanyLogo',
  async (logoFile: any, { rejectWithValue }) => {
    try {
      return await themeService.uploadLogo(logoFile);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const NotificationList = createAsyncThunk(
  'theme/notificationList',
  async (data: any, { rejectWithValue }) => {
    try {
      return await themeService.getNotificationList(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);


export const NotificationFilterList = createAsyncThunk(
  "portal/notification-filter-list",
  async (data: any, { rejectWithValue }) => {
    try {
      let res = await themeService.getNotificationFilterList(data);

      return res;
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

export const CreateClientQr = createAsyncThunk(
  'theme/createClientQr',
  async (_, { rejectWithValue }) => {
    try {
      return await themeService.createClientQR();
    } catch (error: any) {
      return rejectWithValue(error?.message || error);
    }
  }
);

const themeSlice = createSlice({
  name: 'themeConfig',
  initialState,
  reducers: {
    setSelectedTheme: (state, action: PayloadAction<typeof Utils.themeColors[number]>) => {
      ensureThemeState(state);
      state.selectedTheme = action.payload;
    },
    setFontSize: (state, action: PayloadAction<number>) => {
      ensureThemeState(state);
      state.fontSize = action.payload;
    },
    setLanguage: (state, action: PayloadAction<string>) => {
      ensureThemeState(state);
      state.language = action.payload;
      state.translations = translations[action.payload] || translations['en'];
    },
    setConfigValues: (state, action: PayloadAction<Record<string, any>>) => {
      ensureThemeState(state);
      state.config.data = action.payload;
      applyConfigToState(state, action.payload);
    },
    setLogoPath: (state, action: PayloadAction<string | null>) => {
      ensureThemeState(state);
      state.logo = action.payload;
      state.config.data = {
        ...state.config.data,
        logo: action.payload,
      };
    },
    setGlobalLoading: (state, action: PayloadAction<boolean>) => {
      ensureThemeState(state);
      state.globalLoading = action.payload;
    },
    clearClientQR: (state) => {
      ensureThemeState(state);
      state.clientQR = { data: null, isLoading: false, error: null };
    },
  },
  extraReducers: (builder) => {
    // extraReducer(createNewConfig, null, null)(builder),
      extraReducer(uploadCompanyLogo, 'logoUpload', fulfilledState[1])(builder),
      extraReducer(NotificationList, 'notifications', fulfilledState[2])(builder),
      extraReducer(NotificationFilterList, 'all_notifications', fulfilledState[2])(builder),
      extraReducer(CreateClientQr, 'clientQR', fulfilledState[1])(builder);
  },
  // extraReducers: (builder) => {
  //   builder
  //     .addCase(getAllUserConfigs.pending, (state) => {
  //       ensureThemeState(state);
  //       state.config.isLoading = true;
  //       state.config.error = null;
  //     })
  //     .addCase(getAllUserConfigs.fulfilled, (state, action) => {
  //       ensureThemeState(state);
  //       state.config.isLoading = false;
  //       const configData = action.payload?.data || action.payload || {};
  //       state.config.data = configData;
  //       applyConfigToState(state, configData);
  //     })
  //     .addCase(getAllUserConfigs.rejected, (state, action) => {
  //       ensureThemeState(state);
  //       state.config.isLoading = false;
  //       state.config.error = action.payload as string;
  //     })
  //     .addCase(createNewConfig.fulfilled, (state) => {
  //       ensureThemeState(state);
  //       state.config.error = null;
  //     })
  //     .addCase(uploadCompanyLogo.pending, (state) => {
  //       ensureThemeState(state);
  //       state.logoUpload.isLoading = true;
  //       state.logoUpload.error = null;
  //     })
  //     .addCase(uploadCompanyLogo.fulfilled, (state, action) => {
  //       ensureThemeState(state);
  //       state.logoUpload.isLoading = false;
  //       state.logoUpload.data = action.payload?.data || action.payload;
  //       const logoPath = action.payload?.data?.logo?.path || action.payload?.data?.path || null;
  //       if (logoPath) {
  //         state.logo = logoPath;
  //         state.config.data = {
  //           ...state.config.data,
  //           logo: logoPath,
  //         };
  //       }
  //     })
  //     .addCase(uploadCompanyLogo.rejected, (state, action) => {
  //       ensureThemeState(state);
  //       state.logoUpload.isLoading = false;
  //       state.logoUpload.error = action.payload as string;
  //     })
  //     .addCase(NotificationList.pending, (state) => {
  //       ensureThemeState(state);
  //       state.notifications.isLoading = true;
  //       state.notifications.error = null;
  //     })
  //     .addCase(NotificationList.fulfilled, (state, action) => {
  //       ensureThemeState(state);
  //       const payload = action.payload?.data || {};
  //       const data = payload.data || [];
  //       state.notifications.isLoading = false;
  //       state.notifications.data = data;
  //       state.notifications.totalRecords = payload.totalRecords || data.length || 0;
  //       state.notifications.totalPages = payload.totalPages || 0;
  //       state.notifications.currentPage = payload.currentPage || 1;
  //       state.notifications.total = payload.total ?? data.filter((item: any) => item?.is_read === 0 && item?.status === 'pending').length;
  //     })
  //     .addCase(NotificationList.rejected, (state, action) => {
  //       ensureThemeState(state);
  //       state.notifications.isLoading = false;
  //       state.notifications.error = action.payload as string;
  //     })
  //     .addCase(CreateClientQr.pending, (state) => {
  //       ensureThemeState(state);
  //       state.clientQR.isLoading = true;
  //       state.clientQR.error = null;
  //     })
  //     .addCase(CreateClientQr.fulfilled, (state, action) => {
  //       ensureThemeState(state);
  //       state.clientQR.isLoading = false;
  //       state.clientQR.data = action.payload?.data || null;
  //     })
  //     .addCase(CreateClientQr.rejected, (state, action) => {
  //       ensureThemeState(state);
  //       state.clientQR.isLoading = false;
  //       state.clientQR.error = action.payload as string;
  //     });
  // },
});

export const userTheme = (state: { themeConfig: ThemeState }) => state.themeConfig.selectedTheme;

export const logoData = (state: { themeConfig: ThemeState }) => state.themeConfig.logoUpload?.data;
export const logoLoading = (state: { themeConfig: ThemeState }) => state.themeConfig.logoUpload?.isLoading;
export const logoError = (state: { themeConfig: ThemeState }) => state.themeConfig.logoUpload?.error;

export const notification_data = (state: { themeConfig: ThemeState }) => state.themeConfig.notifications?.data;
export const notification_data_records = (state: { themeConfig: ThemeState }) => state.themeConfig.notifications?.totalRecords;
export const notification_data_loading = (state: { themeConfig: ThemeState }) => state.themeConfig.notifications?.isLoading;
export const notification_CurrentPage = (state: { themeConfig: ThemeState }) => state.themeConfig.notifications?.currentPage;
export const notification_TotalPage = (state: { themeConfig: ThemeState }) => state.themeConfig.notifications?.totalPages;
export const notification_count = (state: { themeConfig: ThemeState }) => state.themeConfig.notifications?.total;

export const all_notification_data = (state: { themeConfig: ThemeState }) => state.themeConfig.all_notifications?.data;
export const all_notification_data_records = (state: { themeConfig: ThemeState }) => state.themeConfig.all_notifications?.totalRecords;
export const all_notification_data_loading = (state: { themeConfig: ThemeState }) => state.themeConfig.all_notifications?.isLoading;
export const all_notification_CurrentPage = (state: { themeConfig: ThemeState }) => state.themeConfig.all_notifications?.currentPage;
export const all_notification_TotalPage = (state: { themeConfig: ThemeState }) => state.themeConfig.all_notifications?.totalPages;
export const all_notification_count = (state: { themeConfig: ThemeState }) => state.themeConfig.all_notifications?.total;

export const { setSelectedTheme, setFontSize, setLanguage, setConfigValues, setLogoPath, setGlobalLoading, clearClientQR } = themeSlice.actions;

const EMPTY_OBJ = {};

// Selectors mimicking web pattern
export const selectGlobalLoading = (state: { themeConfig: ThemeState }) => state.themeConfig.globalLoading;
export const currentLanguage = (state: { themeConfig: ThemeState }) => state.themeConfig.language;
export const translationData = (state: { themeConfig: ThemeState }) => state.themeConfig.translations;
export const currentScreenLangData = (screen: string) => (state: { themeConfig: ThemeState }) => {
  const lang = state.themeConfig.language || 'en';
  return translations[lang]?.[screen] || translations['en']?.[screen] || EMPTY_OBJ;
};

export default themeSlice.reducer;
