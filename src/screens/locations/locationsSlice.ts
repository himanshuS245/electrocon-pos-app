import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getFullLocation, getLocationsAPI, importLocationApi, postLocationsAPI, deleteLocationAPI } from "./locationsService";
import extraReducer from "@/src/services/extraReducer";
import { fulfilledState } from "@/src/constants/common-constants";

interface LocationState {
    post_location: {
        data: any;
        isLoading: boolean;
        error: string | null;
    };
    locations: {
        data: any[];
        isLoading: boolean;
        error: string | null;
    };
    delete_location: {
        data: any | null;
        isLoading: boolean;
        error: string | null;
    };
}
export const postLocations = createAsyncThunk(
    "locations/post-locations",
    async (data, { rejectWithValue }) => {
        try {
            let res = await postLocationsAPI(data);
            return res;
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Failed to update role');
        }
    }
);

export const GetLocationByLocationId = createAsyncThunk(
    "locations/get-locations",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await getLocationsAPI(data.parent_location_id, data.store_id);
            return res;
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Failed to update role');
        }
    }
);

export const GetFullLocationByLocationId = createAsyncThunk(
    "locations/get-full-locations",
    async (id: string, { rejectWithValue }) => {
        try {
            let res = await getFullLocation(id);
            return res;
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Failed to update role');
        }
    }
);

export const importBinLocationAsyncThunk = createAsyncThunk(
    "locations/import-locations",
    async (data: any, { rejectWithValue }) => {
        try {
            let res = await importLocationApi(data);
            return res;
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Failed to update role');
        }
    }
);

export const deleteLocationAsyncThunk = createAsyncThunk(
    "locations/delete-location",
    async (id: number, { rejectWithValue }) => {
        try {
            let res = await deleteLocationAPI(id);
            return res;
        } catch (err: any) {
            return rejectWithValue(err?.message || 'Failed to update role');
        }
    }
);
const initialValue: LocationState = {
    post_location: { isLoading: false, data: {}, error: null },
    locations: { isLoading: false, data: [], error: null },
    delete_location: { isLoading: false, data: {}, error: null },
};

const locationsSlice = createSlice({
    name: "location",
    initialState: initialValue,
    reducers: {
        clearLocationLocally: (state, action) => {
            state.locations.data = [];
        }
    },
    extraReducers: (builder) => {
        extraReducer(postLocations, "post_location", fulfilledState[1])(builder),
            extraReducer(GetLocationByLocationId, "locations", fulfilledState[1])(builder),
            extraReducer(deleteLocationAsyncThunk, "delete_location", fulfilledState[1])(builder),
            extraReducer(GetFullLocationByLocationId, null, null)(builder);
    },
});

export const locations_list = (state: any) => state.location.locations?.data;
export const locations_list_loading = (state: any) => state.location.locations?.isLoading;
export const locations_list_error = (state: any) => state.location.locations?.error;

export const post_location = (state: any) => state.location.post_location?.data;
export const post_location_loading = (state: any) => state.location.post_location?.isLoading;
export const post_location_error = (state: any) => state.location.post_location?.error;

export const delete_location = (state: any) => state.location.delete_location?.data;
export const delete_location_loading = (state: any) => state.location.delete_location?.isLoading;
export const delete_location_error = (state: any) => state.location.delete_location?.error;

export const { clearLocationLocally } = locationsSlice.actions

export default locationsSlice.reducer;