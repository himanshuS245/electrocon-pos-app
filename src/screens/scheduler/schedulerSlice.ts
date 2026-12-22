import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  getSchedulerJobs,
  updateSchedulerJob,
  runSchedulerJobNow,
} from './schedulerService';
import extraReducer from '@services/extraReducer';
import { fulfilledState } from '@constants/common-constants';
import { RootState } from '@store';

export const getAllSchedulerJobs = createAsyncThunk(
  'scheduler/getAllSchedulerJobs',
  async (_, { rejectWithValue }) => {
    try {
      const response = await getSchedulerJobs();
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Error fetching scheduler jobs');
    }
  }
);

export const updateSchedulerJobById = createAsyncThunk(
  'scheduler/updateSchedulerJobById',
  async ({ id, data }: { id: number | string; data: any }, { rejectWithValue }) => {
    try {
      const response = await updateSchedulerJob(id, data);
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Error updating scheduler job');
    }
  }
);

export const runSchedulerJobById = createAsyncThunk(
  'scheduler/runSchedulerJobById',
  async (id: number | string, { rejectWithValue }) => {
    try {
      const response = await runSchedulerJobNow(id);
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Error running scheduler job');
    }
  }
);

interface SchedulerState {
  jobs: {
    isLoading: boolean;
    data: any[];
  };
  runningJobId: number | string | null;
}

const initialState: SchedulerState = {
  jobs: { isLoading: false, data: [] },
  runningJobId: null,
};

const schedulerSlice = createSlice({
  name: 'scheduler',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    extraReducer(getAllSchedulerJobs, 'jobs', fulfilledState[1])(builder);
    extraReducer(updateSchedulerJobById, null, null)(builder);

    builder
      .addCase(runSchedulerJobById.pending, (state, action) => {
        state.runningJobId = action.meta.arg;
      })
      .addCase(runSchedulerJobById.fulfilled, (state) => {
        state.runningJobId = null;
      })
      .addCase(runSchedulerJobById.rejected, (state) => {
        state.runningJobId = null;
      });
  },
});

export const scheduler_jobs = (state: RootState) => state.scheduler?.jobs?.data;
export const scheduler_jobs_loading = (state: RootState) => state.scheduler?.jobs?.isLoading;
export const scheduler_running_job_id = (state: RootState) => state.scheduler?.runningJobId;

export default schedulerSlice.reducer;
