export const fulfilledState = ['single', 'select', 'list'] as const;
export type FulfilledStateType = (typeof fulfilledState)[number];

export const GRID_NAMES = {
  UOM: 'uom_list',
  FINANCIAL_YEAR: 'financial_years_list',
  ROLES: 'role_list',
  PERMISSIONTEMPLATE: 'permission_template_list',
  CARTTOKEN: 'cart_token_list',
  TERMS_CONDITION: 'terms_condition_list',
  PRODUCT_CATEGORY: 'product_category_list',
  PRODUCT: 'product_list',
  PRODUCT_VARIANT: 'product_variant_list',
  STORE: 'store_list',
  STORE_LOCATION: 'store_location_list',
  PRODUCT_GST_REVISED: 'product_gst_revised_list',
  PRODUCT_PRICE_CHANGE: 'product_price_change_list',
  CUSTOMER: 'customer_list',
  CUSTOMER_ADDRESS_LIST: 'customer_address_list',
  CHALLAN: 'challan_list',
  VENDOR: 'vendor_list',
  VENDOR_ADDRESS: 'vendor_address_list',
  COMPANY: 'company_list',
  EMAIL_HISTORY: 'email_history',
  LOGIN_HISTORY: 'login_history',
  PURCHASE_ORDER: 'purchase_order_list',
  PURCHASE_ORDER_ITEMS: 'purchase_order_item_view',
  MASTER_STOCK: 'master_stock_list',
  STORE_STOCK: 'store_stock',
  JOURNAL_VOUCHER: 'journal_voucher',
  LOCATION_STOCK_MASTER: 'location_stock_master',
  LOCATION_STOCK_DETAILS: 'location_stock_details',
  STOCK_COUNTING: 'stock_counting',
  STOCK_COUNT_DETAILS_VIEW: 'stock_count_details_item_view',
  STOCK_COUNT_DETAILS_EDIT: 'stock_count_details_item_edit',
  ADD_STOCK_COUNTING: 'add_stock_counting_item',
  QUOTATION_LIST: 'quotation_list',
  QUOTATION_ITEM_DETAILS_VIEW: 'quotation_item_details_view',
  QUOTATION_ITEM_DETAILS_EDIT: 'quotation_item_details_edit',
  PURCHASE_ORDER_RETURN_LIST: 'po_return_list',
  PO_RETURN_ITEM_DETAILS_EDIT: 'po_return_item_details_edit',
  PO_RETURN_ITEM_DETAILS_VIEW: 'po_return_item_details_view',
  GRN_LIST: 'grn_list',
  GRN_ITEM_DETAILS_EDIT: 'grn_item_details_edit',
  GRN_ITEM_DETAILS_VIEW: 'grn_item_details_view',
  SALES_ORDER_LIST: 'sales_order_list',
  PERFORMA_ITEM_VIEW: 'performa_item_view',
  PERFORMA_ITEM_EDIT: 'performa_item_edit',
  DIRECT_SALE_ITEM: 'direct_sale_item',
  GLOBAL_SALE_ITEM: 'global_sale_item',
  SALES_ORDER_RETURN_LIST: 'so_return_list',
  SO_RETURN_ITEM_DETAILS_EDIT: 'so_return_item_details_edit',
  SO_RETURN_ITEM_DETAILS_VIEW: 'so_return_item_details_view',
  DELIVERY_CHALLAN_LIST: 'delivery_challan_list',
  DC_ITEM_DETAILS_EDIT: "dc_item_details_edit",
  DC_ITEM_DETAILS_VIEW: "dc_item_details_view",
  INQUIRY_LIST: 'inquiry_list',
  INQUIRY_ITEM_DETAILS_VIEW: 'inquiry_item_details_view',
  INQUIRY_ITEM_DETAILS_EDIT: 'inquiry_item_details_edit',
  CART_LIST: 'cart_list',
  CART_ITEM_DETAILS_VIEW: 'cart_item_details_view',
  CART_ITEM_DETAILS_EDIT: 'cart_item_details_edit',
  STOCK_TRANSFER_LIST: 'stock_transfer_list',
  TRANSFER_ITEM_DETAILS_VIEW: 'transfer_item_details_view',
  TRANSFER_ITEM_DETAILS_EDIT: 'transfer_item_details_edit',
  RECEIVE_TRANSFER_ITEM_DETAILS: 'receive_transfer_item_details',
  PAYABLE_GST_REPORT: 'payable_gst_report',
  CUSTOMER_REPORT: 'customer_report',
  INWARD_REPORT: 'inward_report',
  PURCHASE_ENQUIRY_REPORT: 'purchase_enquiry_report',
  SALE_REPORT: 'sale_report',
  SALES_ENQUIRY_REPORT: 'sales_enquiry_report',
  RECEIVABLE_GST_REPORT: 'receivable_gst_report',
  ITEM_WISE_SO_REPORT: "item_wise_so_report",
  ITEM_WISE_PROFIT_REPORT: "item_wise_profit_report",
  ITEM_WISE_PO_REPORT: "item_wise_po_report",
  REPORT_HISTORY: 'report_history',
  DEBIT_CREDIT_NOTE: 'debit_credit_note',
  COMMISSION_OUTSTANDING_REPORT: 'commission_outstanding_report',
  COMMISSION_LEDGER_REPORT: 'commission_ledger_report',
  CHARGE_MASTER: 'charge_master_list',
  CUSTOMER_CATEGORY: 'customer_category_list',
  MSL_LIST: 'msl_list',
} as const;

export const CLIENT_TOKEN = 'client_token';
export const CLIENT_DATA = 'client_data';
export const SIDEBAR_POSITION = 'right';

export const sortOrderMap: Record<string | number, string | number> = {
  1: 'asc',
  [-1]: 'desc',
  0: 'asc',
  asc: 1,
  desc: -1,
};
export const DEFAULT_FONT_SIZE = 12;
export const FONT_VARIANTS = {
  title: 18,
  subtitle: 14,
  body: 12,
  caption: 10,
  header: 22,
  bodySmall: 9,
  bodyMedium: 13,
  headlineSmall: 16,
};
export const soMode = ['created', 'edit', 'view'];
export const SoStatus = ['Created', 'Performa', 'Finalize'];
export const poStatus = ['created', 'partial', 'completed'];
export const transferStatus = ['Created', 'Finalized', 'Partial Transfer', 'Transferred'];

export const commonDateFormate = 'DD/MM/YYYY  hh:mm A';

export const allowedExtensionsForGRNFiles = ['.docx', '.xlsx', '.xls', '.png', '.jpg', '.jpeg', '.pdf'];
export const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'webp'];

export const accountRootType = ['Assets', 'Liabilities', 'Equity', 'Income', 'Expenses'];

export const getAccountTypesByRootType = (rootType: string): string[] => {
  const mapping: Record<string, string[]> = {
    Assets: [
      'Accumulated Depreciation',
      'Asset Received But Not Billed',
      'Bank',
      'Cash',
      'Capital Work in Progress',
      'Current Asset',
      'Fixed Asset',
      'Receivable',
      'Stock',
      'Stock Received But Not Billed',
    ],
    Liabilities: [
      'Current Liability',
      'Liability',
      'Payable',
      'Service Received But Not Billed',
      'Tax',
    ],
    Equity: ['Equity', 'Temporary'],
    Income: ['Direct Income', 'Income Account', 'Indirect Income'],
    Expenses: [
      'Chargeable',
      'Cost of Goods Sold',
      'Depreciation',
      'Direct Expense',
      'Expense Account',
      'Expenses Included In Asset Valuation',
      'Expenses Included In Valuation',
      'Indirect Expense',
      'Stock Adjustment',
      'Round Off',
      'Round Off for Opening',
    ],
  };
  return mapping[rootType] || [];
};

export const accountType = [
  'Accumulated Depreciation',
  'Asset Received But Not Billed',
  'Bank',
  'Cash',
  'Chargeable',
  'Capital Work in Progress',
  'Cost of Goods Sold',
  'Current Asset',
  'Current Liability',
  'Depreciation',
  'Direct Expense',
  'Direct Income',
  'Equity',
  'Expense Account',
  'Expenses Included In Asset Valuation',
  'Expenses Included In Valuation',
  'Fixed Asset',
  'Income Account',
  'Indirect Expense',
  'Indirect Income',
  'Liability',
  'Payable',
  'Receivable',
  'Round Off',
  'Round Off for Opening',
  'Stock',
  'Stock Adjustment',
  'Stock Received But Not Billed',
  'Service Received But Not Billed',
  'Tax',
  'Temporary',
];

export const gstTreatmentOptions = [
  { label: 'Registered', value: 'Registered' },
  { label: 'Unregistered', value: 'Unregistered' },
  { label: 'Composition', value: 'Composition' },
  { label: 'SEZ', value: 'SEZ' },
  { label: 'Export', value: 'Export' },
  { label: 'Consumer', value: 'Consumer' },
];

export const journalVoucherTypeOptions = [
  'Sales Invoice',
  'Purchase Invoice',
  'Journal Entry',
  'Inter Company Journal Entry',
  'Bank Entry',
  'Cash Entry',
  'Stock Adjustment',
  'Credit Card Entry',
  'Debit Note',
  'Credit Note',
  'Contra Entry',
  'Excise Entry',
  'Write Off Entry',
  'Opening Entry',
  'Depreciation Entry',
  'Exchange Rate Revaluation',
  'Exchange Gain Or Loss',
  'Deferred Revenue',
  'Deferred Expense',
  'Reversal Of ITC',
  'Reclaim of ITC Reversal',
  'SO Interest',
  'Year Closing Adjustment',
  'Closing Entry',
  'Commission Payment',
  'Commission Entry',
];

export const DEFAULT_PAGINATION = {
  pageIndex: 1,
  pageSize: 10,
  first: 0,
  sortColumn: 'created_on',
  orderBy: 'desc',
  searchValue: '',
  is_active: '2',
  start_date: null as string | null,
  end_date: null as string | null,
};

export const paymentModeJournalVoucher = [
  'Bank Draft',
  'Cash',
  'Cheque',
  'Credit Card',
  'Debit Card',
  'NEFT/RTGS',
  'Wire Transfer',
  'UPI',
];

export const lockOptions = (t: any) => [
  { label: t.all, value: '2' },
  { label: t.locked, value: '1' },
  { label: t.unlocked, value: '0' },
];

export const activeOptions = (t: any) => [
  { label: t.all, value: '2' },
  { label: t.active, value: '1' },
  { label: t.inactive, value: '0' },
];

export const storeCategoryOptions = (t: any) => [
  { label: t.all, value: '2' },
  { label: t.warehouse, value: '1' },
  { label: t.branch, value: '0' },
];

export const receipt_const = [
  { type: 'po', file: 'POReceiptTemplate', filename: 'PO_Receipt_', key: 'po_number' },
  { type: 'grn', file: 'GRNReceiptTemplate', filename: 'GRN_Receipt_', key: 'grn_number' },
  { type: 'so', file: 'SOReceiptTemplate', filename: 'SO_Receipt_', key: 'so_number' },
  { type: 'inq', file: 'InquiryReceiptTemplate', filename: 'Inquiry_Receipt_', key: 'inquiry_no' },
  { type: 'dc', file: 'DeliveryReceiptTemplate', filename: 'DC_Receipt_', key: 'dc_number' },
  { type: 'ewb', file: 'EWBReceiptTemplate', filename: 'EWB_Receipt_', key: 'ewb_number' },
  { type: 'pr', file: 'PRReceiptTemplate', filename: 'PR_Receipt_', key: 'po_return_number' },
  { type: 'sr', file: 'SRReceiptTemplate', filename: 'SR_Receipt_', key: 'so_return_number' },
];

export const paymentModes = [
  { label: 'Cash', value: 'Cash' },
  { label: 'UPI', value: 'UPI' },
  { label: 'Bank Transfer', value: 'Bank Transfer' },
  { label: 'Cheque', value: 'Cheque' },
  { label: 'Card', value: 'Card' },
];

export const paymentTypeJournalVoucher = ['Receive', 'Pay', 'Advance'];

export const registrationTypeOptions = [
  { label: 'Proprietorship', value: 'PROPRIETORSHIP' },
  { label: 'Partnership', value: 'PARTNERSHIP' },
  { label: 'LLP', value: 'LLP' },
  { label: 'Private Limited', value: 'PRIVATE_LIMITED' },
  { label: 'Public Limited', value: 'PUBLIC_LIMITED' },
  { label: 'NGO', value: 'NGO' },
  { label: 'Trust', value: 'TRUST' },
];

export const termsTypeOptions = [
  { label: 'PO', value: 'PO' },
  { label: 'SO', value: 'SO' },
  { label: 'Vendor', value: 'Vendor' },
];
