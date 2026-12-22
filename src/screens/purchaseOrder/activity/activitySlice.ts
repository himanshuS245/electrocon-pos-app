import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import extraReducer from "@services/extraReducer";
import { getActivityAPIPagi, getActivityAPI, getStockActivityAPIPagi, getPOReturnActivityAPI, getPOReturnActivityAPIPagi } from "./activityService";
import { fulfilledState } from "@constants/common-constants";
import { RootState } from "@store";

export const getActivity = createAsyncThunk(
  "Activity/get-Activity-list",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await getActivityAPI(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || "Error From getActivity slice");
    }
  }
);

export const getPOReturnActivity = createAsyncThunk(
  "Activity/get-PO-Return-Activity-list",
  async (id: number | string, { rejectWithValue }) => {
    try {
      return await getPOReturnActivityAPI(id);
    } catch (error: any) {
      return rejectWithValue(error?.message || "Error From getPOReturnActivity slice");
    }
  }
);

export const getPOReturnActivityPagi = createAsyncThunk(
  "Activity/get-PO-Return-Activity-list-pagi",
  async (data: any, { rejectWithValue }) => {
    try {
      return await getPOReturnActivityAPIPagi(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || "Error From getPOReturnActivityPagi slice");
    }
  }
);

export const activityPagiAction = createAsyncThunk(
  "Activity/get-Activity-list-pagi",
  async (data: any, { rejectWithValue }) => {
    try {
      return await getActivityAPIPagi(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || "Error From activityPagi slice");
    }
  }
);

export const getStockActivityAction = createAsyncThunk(
  "Activity/get-Stock-Activity-list-pagi",
  async (data: any, { rejectWithValue }) => {
    try {
      return await getStockActivityAPIPagi(data);
    } catch (error: any) {
      return rejectWithValue(error?.message || "Error From getStockActivityPagi slice");
    }
  }
);

interface ActivityState {
  Activities: { isLoading: boolean; data: any[] };
  Activities_pagi: {
    isLoading: boolean;
    data: any[];
    totalRecords: number;
    currentPage: number;
    totalPages: number;
  };
  POReturnActivities: { isLoading: boolean; data: any[] };
  POReturnActivities_pagi: { isLoading: boolean; data: any[]; totalRecords: number; currentPage: number; totalPages: number; };
  Stock_Activities_pagi: { isLoading: boolean; data: any[]; totalRecords: number };
}

const initialState: ActivityState = {
  Activities: { isLoading: false, data: [] },
  Activities_pagi: { isLoading: false, data: [], totalRecords: 0, currentPage: 1, totalPages: 1 },
  POReturnActivities: { isLoading: false, data: [] },
  POReturnActivities_pagi: { isLoading: false, data: [], totalRecords: 0, currentPage: 1, totalPages: 1 },
  Stock_Activities_pagi: { isLoading: false, data: [], totalRecords: 0 },
};

const activitySlice = createSlice({
  name: "Activity",
  initialState,
  reducers: {
    removeStockActivityPagiDataLocally: (state) => {
      state.Stock_Activities_pagi.data = [];
    },
    clearActivityPagiData: (state) => {
      state.Activities_pagi = initialState.Activities_pagi;
    },
    clearPOReturnActivityPagiData: (state) => {
      state.POReturnActivities_pagi = initialState.POReturnActivities_pagi;
    }
  },
  extraReducers: (builder) => {
    extraReducer(getActivity, "Activities", fulfilledState[1])(builder);
    extraReducer(activityPagiAction, "Activities_pagi", fulfilledState[2])(builder);
    extraReducer(getPOReturnActivity, "POReturnActivities", fulfilledState[1])(builder);
    extraReducer(getPOReturnActivityPagi, "POReturnActivities_pagi", fulfilledState[2])(builder);
    extraReducer(getStockActivityAction, "Stock_Activities_pagi", fulfilledState[2])(builder);
  },
});

export const { removeStockActivityPagiDataLocally, clearActivityPagiData, clearPOReturnActivityPagiData } = activitySlice.actions;

// Selectors
export const selectActivities = (state: RootState) => state.activity.Activities.data;
export const selectActivitiesLoading = (state: RootState) => state.activity.Activities.isLoading;

export const selectActivitiesPagi = (state: RootState) => state.activity.Activities_pagi.data;
export const selectActivitiesPagiLoading = (state: RootState) => state.activity.Activities_pagi.isLoading;
export const selectActivitiesPagiRecords = (state: RootState) => state.activity.Activities_pagi.totalRecords;
export const selectActivitiesPagiCurrentPage = (state: RootState) => state.activity.Activities_pagi.currentPage;
export const selectActivitiesPagiTotalPages = (state: RootState) => state.activity.Activities_pagi.totalPages;

export const selectStockActivitiesPagi = (state: RootState) => state.activity.Stock_Activities_pagi.data;
export const selectStockActivitiesPagiLoading = (state: RootState) => state.activity.Stock_Activities_pagi.isLoading;
export const selectStockActivitiesPagiRecords = (state: RootState) => state.activity.Stock_Activities_pagi.totalRecords;

export const selectPOReturnActivitiesPagi = (state: RootState) => state.activity.POReturnActivities_pagi.data;
export const selectPOReturnActivitiesPagiLoading = (state: RootState) => state.activity.POReturnActivities_pagi.isLoading;
export const selectPOReturnActivitiesPagiCurrentPage = (state: RootState) => state.activity.POReturnActivities_pagi.currentPage;
export const selectPOReturnActivitiesPagiTotalPages = (state: RootState) => state.activity.POReturnActivities_pagi.totalPages;

export default activitySlice.reducer;
