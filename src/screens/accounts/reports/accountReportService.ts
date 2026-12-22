import api from '@services/api';

const accountReportService = {
  getGeneralLedgerList: async (data: any) => {
    const response = await api.post('/accounts/account_reports/general-ledger/list', data);
    return response.data;
  },

  getTrialBalanceList: async (data: any) => {
    const response = await api.post('/accounts/account_reports/trial-balance/list', data);
    return response.data;
  },

  getBalanceSheetList: async (data: any) => {
    const response = await api.post('/accounts/account_reports/balance-sheet/list', data);
    return response.data;
  },

  getProfitLossList: async (data: any) => {
    const response = await api.post('/accounts/account_reports/profit-loss/list', data);
    return response.data;
  },

  getAccountsReceivableList: async (data: any) => {
    const response = await api.post('/accounts/account_reports/accounts-receivable/list', data);
    return response.data;
  },

  getAccountsPayableList: async (data: any) => {
    const response = await api.post('/accounts/account_reports/accounts-payable/list', data);
    return response.data;
  },

  getCashBankBookList: async (data: any) => {
    const response = await api.post('/accounts/account_reports/cash-bank-book/list', data);
    return response.data;
  },

  getCustomerLedgerList: async (data: any) => {
    const response = await api.post('/accounts/account_reports/customer-ledger/list', data);
    return response.data;
  },

  getCapitalLedgerList: async (data: any) => {
    const response = await api.post('/accounts/account_reports/capital-ledger/list', data);
    return response.data;
  },

  getCustomerOutstandingList: async (data: any) => {
    const response = await api.post('/accounts/account_reports/customer-outstanding/list', data);
    return response.data;
  },

  getVendorOutstandingList: async (data: any) => {
    const response = await api.post('/accounts/account_reports/vendor-outstanding/list', data);
    return response.data;
  },
};

export default accountReportService;
