import { ActionReducerMapBuilder, AsyncThunk } from '@reduxjs/toolkit';
import { fulfilledState, FulfilledStateType } from '../constants/common-constants';

const extraReducer = (thunk: AsyncThunk<any, any, any>, key: string | null, responseState: FulfilledStateType | null) => {
  return (builder: ActionReducerMapBuilder<any>) => {
    builder
      .addCase(thunk.pending, (state) => {
        if (key) {
          if (!state[key]) state[key] = {};
          state[key].isLoading = true;
          state[key].error = null;
        }
      })
      .addCase(thunk.fulfilled, (state, action: any) => {
        if (key) {
          if (!state[key]) state[key] = {};
          state[key].isLoading = false;
          state[key].error = null;

          const index = responseState ? fulfilledState.indexOf(responseState as any) : -1;

          switch (index) {
            case 0: // "single"
              state[key].data = action.payload?.data?.[0] || action.payload?.data;
              break;
            case 1: // "select"
              state[key].data = action.payload?.data !== undefined ? action.payload.data : action.payload;
              break;
            case 2: { // "list"
              const payloadData = action.payload?.data !== undefined ? action.payload.data : action.payload;
              if (payloadData && typeof payloadData === 'object' && !Array.isArray(payloadData)) {
                Object.keys(payloadData).forEach((k) => {
                  state[key][k] = payloadData[k];
                });
              } else if (Array.isArray(payloadData)) {
                state[key].data = payloadData;
              }
              break;
            }
          }
        }
      })
      .addCase(thunk.rejected, (state, action: any) => {
        if (key) {
          if (!state[key]) state[key] = {};
          state[key].isLoading = false;
          state[key].error = action.payload || action.error?.message || 'Something went wrong';
        }
      });
  };
};

export default extraReducer;
