import api from '@services/api';

const reportService = {
  getInwardReport: async (data: any) => {
    const response = await api.post('/grn/inwardreportlist', data);
    return response.data;
  },

  getSaleReport: async (data: any) => {
    const response = await api.post('/delivery_challan/outwardreportlist', data);
    return response.data;
  },

  getPurchaseEnquiryReport: async (data: any) => {
    const response = await api.post('/quotation/cancelQuotationReport/list', data);
    return response.data;
  },

  getSalesEnquiryReport: async (data: any) => {
    const response = await api.post('inquiry/cancelInquiryReport/list', data);
    return response.data;
  },

  getCustomerReport: async (data: any) => {
    const response = await api.post('/customer/all-history', data);
    return response.data;
  },

  getCustomerDetailReport: async (id: string, data: any) => {
    const response = await api.post(`/customer/all-history/${id}`, data);
    return response.data;
  },

  getReceivableGstReport: async (data: any) => {
    const response = await api.post('/sale_order/receivable_gst', data);
    return response.data;
  },

  getPayableGstReport: async (data: any) => {
    const response = await api.post('/grn/payable_gst', data);
    return response.data;
  },

  getItemWisePoReport: async (data: any) => {
    const response = await api.post('/reports/purchase', data);
    return response.data;
  },

  getItemWiseSoReport: async (data: any) => {
    const response = await api.post('/reports/sales', data);
    return response.data;
  },

  getItemWiseProfitReport: async (data: any) => {
    const { start_date, end_date, variant_id, category_id, product_id, store_id, fy_id, company_id } = data;
    const response = await api.post('/reports/item-profit', {
      start_date, end_date, variant_id, category_id, product_id, store_id: store_id || null, fy_id, company_id,
    });
    return response.data;
  },

  getConfirmPriceReport: async (data: any) => {
    const response = await api.post('/reports/confirm-price-list', data);
    return response.data;
  },

  getPendingDeliveryReport: async (data: any) => {
    const response = await api.post('/delivery_challan/SOPendingreportlist', data);
    return response.data;
  },

  getPendingGrnReport: async (data: any) => {
    const response = await api.post('/grn/GRNPendingreportlist', data);
    return response.data;
  },

  getStoreList: async () => {
    const response = await api.post('/store/dropdownservice', {});
    return response.data;
  },

  getQuotationStatusList: async (companyId: string) => {
    const response = await api.get(`/quotation/statuslist?company_id=${companyId}`);
    return response.data;
  },

  getInquiryStatusList: async (companyId: string) => {
    const response = await api.get(`/inquiry/statuslist?company_id=${companyId}`);
    return response.data;
  },

  getCategoryList: async () => {
    const response = await api.post('/product_category/dropdownservice', {});
    return response.data;
  },

  getProductList: async (categoryId: string) => {
    const response = await api.post('/product/dropdownservice', { category_id: categoryId });
    return response.data;
  },

  getVariantList: async (productId: string) => {
    const response = await api.post('/product_variant/dropdownservice', { product_id: productId });
    return response.data;
  },

  // "Send Reminder" on customer / vendor (email + WhatsApp, same API as web outstanding reports)
  sendOutstandingReminder: async (data: { party_type: 'customer' | 'vendor'; party_id: string; company_id?: string; channels: { email: boolean; whatsapp: boolean } }) => {
    const response = await api.post('/accounts/account_reports/outstanding-reminder', data);
    return response.data;
  },

  getCommissionLedgerReport: async (data: any) => {
    const response = await api.post('/accounts/account_reports/commission-ledger/list', data);
    return response.data;
  },

  getAllSalesPersonHistory: async (data: any) => {
    const response = await api.post('/user/salesperson-report/all-history', data);
    return response.data;
  },

  getSalesPersonHistoryWithId: async (id: string | number, data: any) => {
    const response = await api.post(`/user/salesperson-report/all-history/${id}`, data);
    return response.data;
  },

  exportSalesTallyExcel: async (data: {
    company_id: number | string;
    store_id: number | string;
    start_date: string;
    end_date: string;
    so_status_ids?: number[];
  }) => {
    const response = await api.post('/export_reports/sales-tally', data, {
      responseType: 'arraybuffer',
      timeout: 60000,
    });
    const disposition =
      (response.headers as any)?.get?.('content-disposition') ||
      (response.headers as any)?.['content-disposition'] ||
      '';
    const match = /filename="?([^";]+)"?/i.exec(String(disposition));
    const fallbackName = `Sales_Tally_Export_${data.start_date}_to_${data.end_date}.xlsx`;

    return {
      buffer: response.data as ArrayBuffer,
      fileName: match?.[1] || fallbackName,
    };
  },
};

export default reportService;
