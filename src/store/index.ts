import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { reduxStorage } from '@services/storage';
import { FLUSH, PAUSE, PERSIST, persistReducer, persistStore, PURGE, REGISTER, REHYDRATE } from 'redux-persist';
import authReducer from '../screens/auth/authSlice';
import dashboardReducer from '../screens/dashboard/dashboardSlice';
import themeReducer from './slices/themeSlice';
import userReducer from '../screens/user/userSlice';
import uomReducer from '../screens/uom/uomSlice';
import reminderReducer from '../screens/reminder/reminderSlice';
import customerReducer from '../screens/customer/customerSlice';
import companyReducer from '../screens/company/companySlice';
import vendorReducer from '../screens/vendor/vendorSlice';
import purchaseOrderReducer from '../screens/purchaseOrder/purchaseOrderSlice';
import salesOrderReducer from '../screens/salesOrder/salesOrderSlice';
import enquiryReducer from '../screens/enquiry/enquirySlice';
import permissionTemplateReducer from '../screens/permission_template/permissionTemplateSlice';
import roleReducer from '../screens/role/roleSlice';
import cartTokenReducer from '../screens/cart-token/cartTokenSlice';
import termsConditionReducer from '../screens/terms-condition/termsConditionSlice';
import locationReducer from '../screens/locations/locationsSlice';
import storeReducer from '../screens/store/storeSlice';
import productCategoryReducer from '../screens/product_category/product_category_slice';
import productReducer from '../screens/product/productSlice';
import variantReducer from '../screens/product/Variant/variantSlice';
import coaReducer from '../screens/accounts/coa/coaSlice';
import productGstRevisedReducer from '../screens/product_gst_revised/productGstRevisedSlice';
import deliveryChallanReducer from '../screens/delivery_challan/delivery_challanSlice';
import quotationReducer from '../screens/quotation/quotationSlice';
import emailHistoryReducer from '../screens/history/email-history/EmailHistorySlice';
import loginHistoryReducer from '../screens/history/login-history/LoginHistorySlice';
import schedulerHistoryReducer from '../screens/history/scheduler-history/SchedulerHistorySlice';
import schedulerReducer from '../screens/scheduler/schedulerSlice';
import reportHistoryReducer from '../screens/history/report-history/ReportHistorySlice';
import reportReducer from '../screens/reports/reportSlice';
import activityReducer from '../screens/purchaseOrder/activity/activitySlice';
import stockReducer from '../screens/stock/stockSlice';
import cartReducer from '../screens/cart/cartSlice';
import grnReducer from '../screens/grn/grnSlice';
import journalReducer from '../screens/accounts/journal_voucher/journal_voucherSlice';
import accountReportReducer from '../screens/accounts/reports/accountReportSlice';
import paymentsReducer from '../screens/payment_receipt/payment_receiptSlice';
import receiptReducer from '../screens/receipt/receiptSlice';
import stockCountReducer from '../screens/stock_count/stock_countSlice';
import transferReducer from '../screens/transfer/transferSlice';
import storageUsageReducer from '../screens/history/storage-usage/StorageUsageSlice';
import financialYearReducer from '../screens/financial_year/financialYearSlice';
import debitCreditNoteReducer from '../screens/accounts/debit_credit_note/debitCreditNoteSlice';
import commissionPersonReducer from '../screens/commission_person/commissionPersonSlice';
import chargeMasterReducer from '../screens/charge_master/chargeMasterSlice';
import customerCategoryReducer from '../screens/customer_category/customerCategorySlice';
import mslReducer from '../screens/msl/mslSlice';


const defaultThemeConfigState = {
  config: { data: {}, isLoading: false, error: null },
  logoUpload: { data: null, isLoading: false, error: null },
  notifications: { data: [], totalRecords: 0, totalPages: 0, currentPage: 1, total: 0, isLoading: false, error: null },
  clientQR: { data: null, isLoading: false, error: null },
  upiId: '',
  logo: null,
};

const persistConfig = {
  key: 'simpli-pos-root',
  version: 2,
  storage: reduxStorage,
  whitelist: ['auth', 'themeConfig'],
  blacklist: ['dashboard'], // Dashboard data usually shouldn't be persisted
  migrate: async (state: any) => {
    if (state?.auth) {
      state.auth = {
        ...state.auth,
        profile: state.auth.profile || { data: null, isLoading: false, error: null },
        sessions: state.auth.sessions || { data: null, isLoading: false, logoutLoading: false, error: null },
      };
    }

    if (!state?.themeConfig) {
      return state;
    }

    return {
      ...state,
      themeConfig: {
        ...defaultThemeConfigState,
        ...state.themeConfig,
        config: {
          ...defaultThemeConfigState.config,
          ...state.themeConfig.config,
        },
        logoUpload: {
          ...defaultThemeConfigState.logoUpload,
          ...state.themeConfig.logoUpload,
        },
        notifications: {
          ...defaultThemeConfigState.notifications,
          ...state.themeConfig.notifications,
        },
        clientQR: {
          ...defaultThemeConfigState.clientQR,
          ...state.themeConfig.clientQR,
        },
      },
    };
  },
};

const rootReducer = combineReducers({
  auth: authReducer,
  dashboard: dashboardReducer,
  themeConfig: themeReducer,
  clientUser: userReducer,
  uom: uomReducer,
  reminder: reminderReducer,
  customer: customerReducer,
  company: companyReducer,
  vendor: vendorReducer,
  purchaseOrder: purchaseOrderReducer,
  salesOrder: salesOrderReducer,
  enquiry: enquiryReducer,
  permissionTemplate: permissionTemplateReducer,
  role: roleReducer,
  cart_token: cartTokenReducer,
  termsCondition: termsConditionReducer,
  location: locationReducer,
  store: storeReducer,
  product_category: productCategoryReducer,
  product: productReducer,
  variant: variantReducer,
  coa: coaReducer,
  productGstRevised: productGstRevisedReducer,
  deliveryChallan: deliveryChallanReducer,
  quotation: quotationReducer,
  emailHistory: emailHistoryReducer,
  loginHistory: loginHistoryReducer,
  schedulerHistory: schedulerHistoryReducer,
  scheduler: schedulerReducer,
  reportHistory: reportHistoryReducer,
  reports: reportReducer,
  activity: activityReducer,
  stock: stockReducer,
  cart: cartReducer,
  grn: grnReducer,
  journal: journalReducer,
  payments: paymentsReducer,
  receipt: receiptReducer,
  stock_counting: stockCountReducer,
  transfer: transferReducer,
  accountReport: accountReportReducer,
  storageUsage: storageUsageReducer,
  financialYear: financialYearReducer,
  debitCreditNote: debitCreditNoteReducer,
  commissionPerson: commissionPersonReducer,
  chargeMaster: chargeMasterReducer,
  customerCategory: customerCategoryReducer,
  msl: mslReducer,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
      immutableCheck: false,
    }),
});

export const persistor = persistStore(store);
export * from './slices';

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export { store as default };
