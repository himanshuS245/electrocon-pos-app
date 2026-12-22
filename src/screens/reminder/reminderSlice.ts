import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  createReminderAPI,
  deleteReminderAPI,
  getRemindersByReferenceAPI,
  updateReminderAPI,
  completeNotificationAPI,
  ReminderPayload,
} from './reminderService';
import extraReducer from '@services/extraReducer';

// Adjusting interfaces to match existing convention in this project
interface ReminderState {
  reminders: {
    isLoading: boolean;
    data: any[];
    totalRecords: number;
  };
  reminderMutation: {
    isLoading: boolean;
  };
}

const initialState: ReminderState = {
  reminders: { isLoading: false, data: [], totalRecords: 0 },
  reminderMutation: { isLoading: false },
};

const normalizeReminderPayload = (payload: any) => {
  if (!payload) return { data: [], totalRecords: 0 };
  if (Array.isArray(payload)) return { data: payload, totalRecords: payload.length };
  if (Array.isArray(payload?.data)) return {
    data: payload.data,
    totalRecords: payload.totalRecords ?? payload.data.length,
  };
  if (Array.isArray(payload?.data?.data)) return {
    data: payload.data.data,
    totalRecords: payload.data.totalRecords ?? payload.data.data.length,
  };
  return { data: [], totalRecords: 0 };
};

export const getRemindersByReference = createAsyncThunk(
  'reminder/list-by-reference',
  async ({ reference_type, reference_id }: { reference_type: string; reference_id: string }, thunkAPI) => {
    try {
      const res = await getRemindersByReferenceAPI(reference_type, reference_id);
      return res;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(error?.message || 'Unable to fetch reminders');
    }
  }
);

export const createReminder = createAsyncThunk(
  'reminder/create',
  async (payload: ReminderPayload, thunkAPI) => {
    try {
      const res = await createReminderAPI(payload);
      return res;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(error?.message || 'Unable to create reminder');
    }
  }
);

export const deleteReminder = createAsyncThunk(
  'reminder/delete',
  async (notification_id: string, thunkAPI) => {
    try {
      const res = await deleteReminderAPI(notification_id);
      return res;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(error?.message || 'Unable to delete reminder');
    }
  }
);

export const updateReminder = createAsyncThunk(
  'reminder/update',
  async ({ notification_id, payload }: { notification_id: string; payload: Partial<ReminderPayload> }, thunkAPI) => {
    try {
      const res = await updateReminderAPI(notification_id, payload);
      return res;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(error?.message || 'Unable to update reminder');
    }
  }
);

export const completeNotification = createAsyncThunk(
  'reminder/complete',
  async ({ id, note }: { id: number; note: string }, thunkAPI) => {
    try {
      const res = await completeNotificationAPI(id, { note, status: 'completed' });
      return res;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(error?.message || 'Unable to complete notification');
    }
  }
);

const reminderSlice = createSlice({
  name: 'reminder',
  initialState,
  reducers: {
    resetReminderState: (state) => {
      state.reminders = { isLoading: false, data: [], totalRecords: 0 };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getRemindersByReference.pending, (state) => {
        state.reminders.isLoading = true;
      })
      .addCase(getRemindersByReference.fulfilled, (state, action) => {
        state.reminders.isLoading = false;
        const { data, totalRecords } = normalizeReminderPayload(action.payload);
        state.reminders.data = data;
        state.reminders.totalRecords = totalRecords;
      })
      .addCase(getRemindersByReference.rejected, (state) => {
        state.reminders.isLoading = false;
      })
      .addCase(createReminder.pending, (state) => {
        state.reminderMutation.isLoading = true;
      })
      .addCase(createReminder.fulfilled, (state) => {
        state.reminderMutation.isLoading = false;
      })
      .addCase(createReminder.rejected, (state) => {
        state.reminderMutation.isLoading = false;
      })
      .addCase(deleteReminder.pending, (state) => {
        state.reminderMutation.isLoading = true;
      })
      .addCase(deleteReminder.fulfilled, (state) => {
        state.reminderMutation.isLoading = false;
      })
      .addCase(deleteReminder.rejected, (state) => {
        state.reminderMutation.isLoading = false;
      })
      .addCase(updateReminder.pending, (state) => {
        state.reminderMutation.isLoading = true;
      })
      .addCase(updateReminder.fulfilled, (state) => {
        state.reminderMutation.isLoading = false;
      })
      .addCase(updateReminder.rejected, (state) => {
        state.reminderMutation.isLoading = false;
      })
      .addCase(completeNotification.pending, (state) => {
        state.reminderMutation.isLoading = true;
      })
      .addCase(completeNotification.fulfilled, (state) => {
        state.reminderMutation.isLoading = false;
      })
      .addCase(completeNotification.rejected, (state) => {
        state.reminderMutation.isLoading = false;
      });
  },
});

export const { resetReminderState } = reminderSlice.actions;
export default reminderSlice.reducer;
