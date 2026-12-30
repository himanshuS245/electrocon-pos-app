export const permissionActions = {
  VIEW: "view",
  ADD: "add",
  EDIT: "edit",
  DELETE: "delete",
  SUBMIT: "submit",
  APPROVE: "approve",
  INACTIVE: "inactive",
  ACTIVE: "active",
  EXPORT: "export",
  IMPORT: "import",
  CONVERT_TO_PO: "convert_to_po",
  LOCK: "lock",
  UPLOAD: "upload",
  CONVERT_TO_SO: "convert_to_so",
  CONVERT_FROM_CART: "convert_from_cart",
  PRINT: "print",
  BIN_CARD: "bin_card",
  SET_LOCATION: "set_location",
  PAY: "pay",
  SENT: "sent",
  NOTAPPROVE: "notapprove",
  CHECK_IN: "check_in",
  FINALIZE: "finalize",
  E_INVOICE: "e_invoice",
  COMPLETE: "complete",
  CANCEL: "cancel",
  ATTACH_DETACH: "attach_detach",
  RECEIVE: "receive",
  VERIFY: "verify",
  ADD_ADDRESS: "add_address",
  VIEW_ADDRESS: "view_address",
  EDIT_ADDRESS: "edit_address",
  DELETE_ADDRESS: "delete_address",
  ADD_VARIANT: "add_variant",
  EDIT_VARIANT: "edit_variant",
  DELETE_VARIANT: "delete_variant",
  SETTINGS: "settings",
  STATUS: "status",
  TEMPLATES: "templates",
  BANK_DETAILS: "bank_details",
  ACCOUNT_SETTINGS: "account_settings",
  POSTED: "posted",
  AMEND: "amend",
  SUMMARY_VIEW: "summary_view",
  REMINDER: "reminder",
  PURCHASE: "purchase",
  SALES: "sales",
  STOCK_IN: "stock_in",
  STOCK_OUT: "stock_out",
  LOW_STOCK_COUNT: "low_stock_count",
  ZERO_STOCK_COUNT: "zero_stock_count",
  CASH_BANK: "cash_bank",
  TOP_FIVE_SALE: "top_five_sales",
  TOP_FIVE_PURCHASE: "top_five_purchase",
  STOCK_ALERT: "stock_alert",
  APPROVE_VENDOR: "approve_vendor",
  APPROVE_CUSTOMER: "approve_customer",
  PRICE_WARNING: "price_warning",
  ADD_SO_CHARGE: "add_so_charge",
  CREATE_CHARGE_TYPE: "create_charge_type",
  CLOSE: "close",
  HISTORY: "history",
  DYNAMIC_NO: "dynamic_no",
  MESSAGE_SETTINGS: "message_settings",
  EMAIL_SETTINGS: "email_settings",
  VALIDATION_SETTINGS: "validation_settings",
  FINANCIAL_YEAR: "financial_year",
  CALCULATOR: "calculator",
  NOTIFICATION: "notification",
  UPI_QR: "upi_qr",
  LANGUAGE: "language",
  PROFILE: "profile",
  CHANGE_COMPANY: "change_company",
  SHORTCUTS: "shortcuts",
  ADD_REMINDER: "add_reminder",
  ACTIVE_SESSIONS: "active_sessions",
  THEME_SETTINGS: "theme_settings",
  TALLY_SYNC: "tally_sync",
  EXPORT_SALES_DATA: "export_sales_data"
}

export const permissionModule = {
  DASHBOARD: "Dashboard",
  STOCK: "Stock",
  LOCATION_STOCK: "Location Stock",
  SERIAL_CODES: "Serial Codes",
  PROJECTS: "Projects",
  PROJECT_QUOTATIONS: "Project Quotations",
  PROJECT_BOM: "Project BOM",
  BOM_TEMPLATES: "BOM Templates",
  PRODUCTION: "Production",
  STOCK_COUNTING: "Stock Counting",
  PAYMENT_RECEIPT: "Payment Receipt",
  PURCHASE_ENQUIRY: "Purchase Enquiry",
  DIRECT_PURCHASE: "Direct Purchase",
  PURCHASE: "Purchase",
  GRN: "GRN",
  DIRECT_SALES: "Direct Sales",
  DIRECT_SALE_DRAFT: "Direct Sale Draft",
  GLOBAL_SALES: "Global Sales",
  SALES: "Sales",
  DELIVERY_CHALLAN: "Delivery Challan",
  SALES_ENQUIRY: "Sales Enquiry",
  CART: "Cart",
  TRANSFER: "Transfer",
  INWARD: "Inward",
  SALES_REPORT: "Sales Report",
  CUSTOMER_REPORT: "Customer Report",
  SALESPERSON_REPORT: "Sales Person Report",
  SALES_ENQUIRY_REPORT: "Sales Enquiry Report",
  RECEIVABLE_GST: "Receivable GST",
  PAYABLE_GST: "Payable GST",
  PENDING_DELIVERY: "Pending Delivery",
  PENDING_GRN: "Pending GRN",
  ITEM_WISE_PO_REPORT: "Item Wise PO Report",
  ITEM_WISE_SO_REPORT: "Item Wise SO Report",
  ITEM_WISE_PROFIT_REPORT: "Item Wise Profit Report",
  FOLLOW_UP_POPUP: "Follow-up Popup",
  USERS: "Users",
  CUSTOMERS: "Customers",
  VENDORS: "Vendors",
  PRODUCT_CATEGORY: "Product Category",
  PRODUCTS: "Products",
  COMPANIES: "Companies",
  STORES: "Stores",
  UOM: "UOM",
  BIN_LOCATIONS: "BIN Locations",
  CART_TOKEN: "Cart Token",
  ROLES: "Roles",
  TEARMS_CONDITION: "T&C",
  PERMISSION_TEMPLATE: "Permission Templates",
  CHART_OF_ACCOUNTS: "Chart of Accounts",
  TDS: "TDS",
  JOURNAL_VOUCHER: "Journal Voucher",
  GENERAL_LEDGER: "General Ledger",
  TRIAL_BALANCE: "Trial Balance",
  BALANCE_SHEET: "Balance Sheet",
  PROFIT_AND_LOSS: "Profit Loss",
  ACCOUNT_RECEIVABLE: "Account Receivable",
  ACCOUNT_PAYABLE: "Account Payable",
  CASH_BANK_BOOK: "Cash/Bank Book",
  CUSTOMER_LEDGER: "Customer Ledger",
  CAPITAL_LEDGER: "Capital Ledger",
  CUSTOMER_OUTSTANDING_REPORT: "Customer Outstanding Report",
  VENDOR_OUTSTANDING_REPORT: "Vendor Outstanding Report",
  PURCHASE_ENQUIRY_REPORT: "Purchase Enquiry Report",
  PRODUCT_VARIANT: "Product Variant",
  EMAIL_HISTORY: "Email History",
  LOGIN_HISTORY: "Login History",
  PURCHASE_RETURN: "Purchase Return",
  SALES_RETURN: "Sales Return",
  PRODUCT_GST_REVISED: "Product GST Revised",
  PRODUCT_PRICE_CHANGE: "Product Price Change",
  CONFIRM_PRICE_REPORT: "Price History",
  SUPPORT_TICKET: "Support Ticket",
  FINANCIAL_YEAR: "Financial Year",
  DEBIT_CREDIT_NOTE: "Debit / Credit Note",
  MSL: "Minimum Stock Limit",
  CHARGE_MASTER: "Charge Master",
  CUSTOMER_CATEGORY: "Customer Category",
  SCHEDULER: "Manage Scheduler",
  MAIN_HEADER: "Main Header",
}


const permissionsMaster =
{
  "modules": [
    {
      code: 6500,
      name: permissionModule.DASHBOARD,
      permissions: {
        [permissionActions.PURCHASE]: 6505,
        [permissionActions.SALES]: 6506,
        [permissionActions.STOCK_IN]: 6507,
        [permissionActions.STOCK_OUT]: 6508,
        [permissionActions.LOW_STOCK_COUNT]: 6509,
        [permissionActions.ZERO_STOCK_COUNT]: 6510,
        [permissionActions.CASH_BANK]: 6511,
        [permissionActions.TOP_FIVE_SALE]: 6512,
        [permissionActions.TOP_FIVE_PURCHASE]: 6513,
        [permissionActions.STOCK_ALERT]: 6514,
        [permissionActions.REMINDER]: 6515,
        [permissionActions.PRICE_WARNING]: 6516,
      }
    },
    {
      code: 1000,
      name: permissionModule.STOCK,
      permissions: {
        [permissionActions.VIEW]: 1001,
        // "add": 1002,
        // "edit": 1003,
        // "delete": 1004
        [permissionActions.PRINT]: 1005,
        [permissionActions.BIN_CARD]: 1006,
        [permissionActions.SET_LOCATION]: 1007,
      }
    },
    {
      code: 6600,
      name: permissionModule.LOCATION_STOCK,
      permissions: {
        [permissionActions.VIEW]: 6601,
      }
    },
    {
      code: 1100,
      name: permissionModule.PAYMENT_RECEIPT,
      permissions: {
        [permissionActions.VIEW]: 1101,
        [permissionActions.ADD]: 1102,
        [permissionActions.EDIT]: 1103,
        [permissionActions.DELETE]: 1104,
        [permissionActions.PAY]: 1105,
      }
    },
    {
      code: 1200,
      name: permissionModule.PURCHASE_ENQUIRY,
      permissions: {
        [permissionActions.VIEW]: 1201,
        [permissionActions.ADD]: 1202,
        [permissionActions.EDIT]: 1203,
        [permissionActions.DELETE]: 1204,
        [permissionActions.CONVERT_TO_PO]: 1205,
        [permissionActions.EXPORT]: 1206,
      }
    },
    {
      code: 1300,
      name: permissionModule.DIRECT_PURCHASE,
      permissions: {
        // [permissionActions.VIEW]: 1301,
        [permissionActions.ADD]: 1302,
        // [permissionActions.EDIT]: 1303,
        // [permissionActions.DELETE]: 1304
      }
    },
    {
      code: 1400,
      name: permissionModule.PURCHASE,
      permissions: {
        [permissionActions.VIEW]: 1401,
        [permissionActions.ADD]: 1402,
        [permissionActions.EDIT]: 1403,
        [permissionActions.DELETE]: 1404,
        [permissionActions.APPROVE]: 1405,
        [permissionActions.PAY]: 1406,
        [permissionActions.SENT]: 1407,
        [permissionActions.NOTAPPROVE]: 1408,
        [permissionActions.PRINT]: 1409,
        [permissionActions.REMINDER]: 1410,
      }
    },
    {
      code: 1500,
      name: permissionModule.GRN,
      permissions: {
        [permissionActions.VIEW]: 1501,
        [permissionActions.ADD]: 1502,
        [permissionActions.EDIT]: 1503,
        [permissionActions.DELETE]: 1504,
        [permissionActions.CHECK_IN]: 1505,
        [permissionActions.APPROVE]: 1506,
        [permissionActions.NOTAPPROVE]: 1507,
        [permissionActions.PRINT]: 1508,
        [permissionActions.PAY]: 1509,
      }
    },
    {
      // Direct Sale drafts (same codes as web): View = list, menu, activity; Add = Save Draft; Edit = open and Submit a draft
      code: 8300,
      name: permissionModule.DIRECT_SALE_DRAFT,
      permissions: {
        [permissionActions.VIEW]: 8301,
        [permissionActions.ADD]: 8302,
        [permissionActions.EDIT]: 8303,
        [permissionActions.FINALIZE]: 8305,
        [permissionActions.CANCEL]: 8306,
        [permissionActions.HISTORY]: 8307,
        // Cart -> Direct Sale Draft (cart list / cart page button)
        [permissionActions.CONVERT_FROM_CART]: 8308
      }
    },
    {
      code: 8400,
      name: permissionModule.SERIAL_CODES,
      permissions: {
        [permissionActions.VIEW]: 8401
      }
    },
    {
      code: 1600,
      name: permissionModule.DIRECT_SALES,
      permissions: {
        // [permissionActions.VIEW]: 1601,
        [permissionActions.ADD]: 1602,
        // [permissionActions.EDIT]: 1603,
        // [permissionActions.DELETE]: 1604
      }
    },
    {
      code: 7200,
      name: permissionModule.GLOBAL_SALES,
      permissions: {
        // [permissionActions.VIEW]: 7201,
        [permissionActions.ADD]: 7202,
        // [permissionActions.EDIT]: 7203,
        // [permissionActions.DELETE]: 7204,
      }
    },
    {
      code: 1700,
      name: permissionModule.SALES,
      permissions: {
        [permissionActions.VIEW]: 1701,
        [permissionActions.ADD]: 1702,
        [permissionActions.EDIT]: 1703,
        [permissionActions.DELETE]: 1704,
        [permissionActions.PRINT]: 1705,
        [permissionActions.E_INVOICE]: 1706,
        [permissionActions.FINALIZE]: 1707,
        [permissionActions.PAY]: 1708,
        [permissionActions.REMINDER]: 1709,
        [permissionActions.ADD_SO_CHARGE]: 1710,
        [permissionActions.CREATE_CHARGE_TYPE]: 1711,
        [permissionActions.TALLY_SYNC]: 1712,
      }
    },
    {
      code: 1800,
      name: permissionModule.DELIVERY_CHALLAN,
      permissions: {
        [permissionActions.VIEW]: 1801,
        [permissionActions.ADD]: 1802,
        [permissionActions.EDIT]: 1803,
        [permissionActions.DELETE]: 1804,
        //# [permissionActions.SUBMIT]: 1805,
        [permissionActions.COMPLETE]: 1806,
        [permissionActions.PRINT]: 1807,
      }
    },
    {
      code: 1900,
      name: permissionModule.SALES_ENQUIRY,
      permissions: {
        [permissionActions.VIEW]: 1901,
        [permissionActions.ADD]: 1902,
        [permissionActions.EDIT]: 1903,
        [permissionActions.DELETE]: 1904,
        // [permissionActions.APPROVE]: 1905,
        [permissionActions.CONVERT_TO_SO]: 1905,
        [permissionActions.EXPORT]: 1906,
        [permissionActions.PRINT]: 1907,
        [permissionActions.REMINDER]: 1908,
      }
    },
    {
      code: 2000,
      name: permissionModule.CART,
      permissions: {
        [permissionActions.VIEW]: 2001,
        [permissionActions.ADD]: 2002,
        [permissionActions.EDIT]: 2003,
        [permissionActions.DELETE]: 2004,
        [permissionActions.CONVERT_TO_SO]: 2005,
        [permissionActions.CANCEL]: 2006,
        [permissionActions.ATTACH_DETACH]: 2007,
      }
    },
    {
      code: 2100,
      name: permissionModule.TRANSFER,
      permissions: {
        [permissionActions.VIEW]: 2101,
        [permissionActions.ADD]: 2102,
        [permissionActions.EDIT]: 2103,
        [permissionActions.DELETE]: 2104,
        [permissionActions.FINALIZE]: 2105,
        [permissionActions.RECEIVE]: 2106,
      }
    },
    {
      code: 2200,
      name: permissionModule.INWARD,
      permissions: {
        [permissionActions.VIEW]: 2201,
        // "add": 2202,
        // "edit": 2203,
        // "delete": 2204
        [permissionActions.EXPORT]: 2205
      }
    },
    {
      code: 2300,
      name: permissionModule.SALES_REPORT,
      permissions: {
        [permissionActions.VIEW]: 2301,
        // "add": 2302,
        // "edit": 2303,
        // "delete": 2304
        [permissionActions.EXPORT]: 2305
      }
    },
    {
      code: 2400,
      name: permissionModule.SALES_ENQUIRY_REPORT,
      permissions: {
        [permissionActions.VIEW]: 2401,
        // "add": 2402,
        // "edit": 2403,
        // "delete": 2404,
        [permissionActions.EXPORT]: 2405
      }
    },
    {
      code: 2500,
      name: permissionModule.RECEIVABLE_GST,
      permissions: {
        [permissionActions.VIEW]: 2501,
        // "add": 2502,
        // "edit": 2503,
        // "delete": 2504
        [permissionActions.EXPORT]: 2505
      }
    },
    {
      code: 2600,
      name: permissionModule.PAYABLE_GST,
      permissions: {
        [permissionActions.VIEW]: 2601,
        // "add": 2602,
        // "edit": 2603,
        // "delete": 2604
        [permissionActions.EXPORT]: 2605
      }
    },
    {
      code: 2700,
      name: permissionModule.PENDING_DELIVERY,
      permissions: {
        [permissionActions.VIEW]: 2701,
        // "add": 2702,
        // "edit": 2703,
        // "delete": 2704
        [permissionActions.EXPORT]: 2705
      }
    },
    {
      code: 2800,
      name: permissionModule.PENDING_GRN,
      permissions: {
        [permissionActions.VIEW]: 2801,
        // "add": 2802,
        // "edit": 2803,
        // "delete": 2804
        [permissionActions.EXPORT]: 2805
      }
    },
    {
      code: 2900,
      name: permissionModule.ITEM_WISE_PO_REPORT,
      permissions: {
        [permissionActions.VIEW]: 2901,
        // "add": 2902,
        // "edit": 2903,
        // "delete": 2904,
        [permissionActions.EXPORT]: 2905
      }
    },
    {
      code: 3000,
      name: permissionModule.ITEM_WISE_SO_REPORT,
      permissions: {
        [permissionActions.VIEW]: 3001,
        // "add": 3002,
        // "edit": 3003,
        // "delete": 3004
        [permissionActions.EXPORT]: 3005
      }
    },
    {
      code: 3100,
      name: permissionModule.USERS,
      permissions: {
        [permissionActions.VIEW]: 3101,
        [permissionActions.ADD]: 3102,
        [permissionActions.EDIT]: 3103,
        [permissionActions.DELETE]: 3104,
        [permissionActions.ACTIVE]: 3105,
        [permissionActions.LOCK]: 3106,
        [permissionActions.SETTINGS]: 3107
      }
    },
    {
      code: 3200,
      name: permissionModule.CUSTOMERS,
      permissions: {
        [permissionActions.VIEW]: 3201,
        [permissionActions.ADD]: 3202,
        [permissionActions.EDIT]: 3203,
        [permissionActions.DELETE]: 3204,
        [permissionActions.ACTIVE]: 3205,
        [permissionActions.IMPORT]: 3206,
        [permissionActions.ADD_ADDRESS]: 3207,
        [permissionActions.VIEW_ADDRESS]: 3208,
        [permissionActions.EDIT_ADDRESS]: 3209,
        [permissionActions.DELETE_ADDRESS]: 3210,
        [permissionActions.APPROVE_CUSTOMER]: 3211,
      }
    },
    {
      code: 3300,
      name: permissionModule.VENDORS,
      permissions: {
        [permissionActions.VIEW]: 3301,
        [permissionActions.ADD]: 3302,
        [permissionActions.EDIT]: 3303,
        [permissionActions.DELETE]: 3304,
        [permissionActions.ACTIVE]: 3305,
        [permissionActions.IMPORT]: 3306,
        [permissionActions.ADD_ADDRESS]: 3307,
        [permissionActions.VIEW_ADDRESS]: 3308,
        [permissionActions.EDIT_ADDRESS]: 3309,
        [permissionActions.DELETE_ADDRESS]: 3310,
        [permissionActions.APPROVE_VENDOR]: 3310,
      }
    },
    {
      code: 3400,
      name: permissionModule.PRODUCT_CATEGORY,
      permissions: {
        [permissionActions.VIEW]: 3401,
        [permissionActions.ADD]: 3402,
        [permissionActions.EDIT]: 3403,
        [permissionActions.DELETE]: 3404,
        [permissionActions.ACTIVE]: 3405,
        [permissionActions.IMPORT]: 3406
      }
    },
    {
      code: 3500,
      name: permissionModule.PRODUCTS,
      permissions: {
        [permissionActions.VIEW]: 3501,
        [permissionActions.ADD]: 3502,
        [permissionActions.EDIT]: 3503,
        [permissionActions.DELETE]: 3504,
        [permissionActions.ACTIVE]: 3505,
        [permissionActions.IMPORT]: 3506,
        [permissionActions.PRINT]: 3507,
        [permissionActions.ADD_VARIANT]: 3508,
        [permissionActions.EDIT_VARIANT]: 3509,
        [permissionActions.DELETE_VARIANT]: 3510
      }
    },
    {
      code: 3600,
      name: permissionModule.COMPANIES,
      permissions: {
        [permissionActions.VIEW]: 3601,
        [permissionActions.ADD]: 3602,
        [permissionActions.EDIT]: 3603,
        [permissionActions.DELETE]: 3604,
        [permissionActions.ACTIVE]: 3605,
        // [permissionActions.SETTINGS]: 3606,
        [permissionActions.STATUS]: 3607,
        [permissionActions.TEMPLATES]: 3608,
        [permissionActions.BANK_DETAILS]: 3609,
        [permissionActions.ACCOUNT_SETTINGS]: 3610,
        [permissionActions.DYNAMIC_NO]: 3611,
        [permissionActions.MESSAGE_SETTINGS]: 3612,
        [permissionActions.EMAIL_SETTINGS]: 3613,
        [permissionActions.VALIDATION_SETTINGS]: 3614,
        [permissionActions.FINANCIAL_YEAR]: 3615,
      }
    },
    {
      code: 3700,
      name: permissionModule.STORES,
      permissions: {
        [permissionActions.VIEW]: 3701,
        [permissionActions.ADD]: 3702,
        [permissionActions.EDIT]: 3703,
        [permissionActions.DELETE]: 3704,
        [permissionActions.ACTIVE]: 3705,
        [permissionActions.ADD_ADDRESS]: 3706,
        [permissionActions.VIEW_ADDRESS]: 3707,
        [permissionActions.EDIT_ADDRESS]: 3708,
        [permissionActions.DELETE_ADDRESS]: 3709
      }
    },
    {
      code: 3800,
      name: permissionModule.UOM,
      permissions: {
        [permissionActions.VIEW]: 3801,
        [permissionActions.ADD]: 3802,
        [permissionActions.EDIT]: 3803,
        [permissionActions.DELETE]: 3804,
        [permissionActions.ACTIVE]: 3805
      }
    },
    {
      code: 3900,
      name: permissionModule.BIN_LOCATIONS,
      permissions: {
        [permissionActions.VIEW]: 3901,
        [permissionActions.ADD]: 3902,
        [permissionActions.EDIT]: 3903,
        [permissionActions.DELETE]: 3904,
        [permissionActions.IMPORT]: 3905
      }
    },
    {
      code: 4000,
      name: permissionModule.CART_TOKEN,
      permissions: {
        [permissionActions.VIEW]: 4001,
        [permissionActions.ADD]: 4002,
        [permissionActions.EDIT]: 4003,
        [permissionActions.DELETE]: 4004,
        [permissionActions.ACTIVE]: 4005,
        [permissionActions.PRINT]: 4006
      }
    },
    {
      code: 4100,
      name: permissionModule.ROLES,
      permissions: {
        [permissionActions.VIEW]: 4101,
        [permissionActions.ADD]: 4102,
        [permissionActions.EDIT]: 4103,
        [permissionActions.DELETE]: 4104
      }
    },
    {
      code: 4200,
      name: permissionModule.TEARMS_CONDITION,
      permissions: {
        [permissionActions.VIEW]: 4201,
        [permissionActions.ADD]: 4202,
        [permissionActions.EDIT]: 4203,
        [permissionActions.DELETE]: 4204
      }
    },
    {
      code: 4300,
      name: permissionModule.PERMISSION_TEMPLATE,
      permissions: {
        [permissionActions.VIEW]: 4301,
        [permissionActions.ADD]: 4302,
        [permissionActions.EDIT]: 4303,
        [permissionActions.DELETE]: 4304,
        [permissionActions.ACTIVE]: 4305
      }
    },
    {
      code: 4400,
      name: permissionModule.CHART_OF_ACCOUNTS,
      permissions: {
        [permissionActions.VIEW]: 4401,
        [permissionActions.ADD]: 4402,
        [permissionActions.EDIT]: 4403,
        [permissionActions.DELETE]: 4404,
        [permissionActions.UPLOAD]: 4405
      }
    },
    {
      code: 4500,
      name: permissionModule.TDS,
      permissions: {
        [permissionActions.VIEW]: 4501,
        [permissionActions.ADD]: 4502,
        [permissionActions.EDIT]: 4503,
        [permissionActions.DELETE]: 4504
      }
    },
    {
      code: 4600,
      name: permissionModule.JOURNAL_VOUCHER,
      permissions: {
        [permissionActions.VIEW]: 4601,
        [permissionActions.ADD]: 4602,
        [permissionActions.EDIT]: 4603,
        [permissionActions.DELETE]: 4604,
        [permissionActions.POSTED]: 4605,
        [permissionActions.CANCEL]: 4606,
        [permissionActions.AMEND]: 4607
      }
    },
    {
      code: 4700,
      name: permissionModule.GENERAL_LEDGER,
      permissions: {
        [permissionActions.VIEW]: 4701,
        // "add": 4702,
        // "edit": 4703,
        // "delete": 4704
        [permissionActions.EXPORT]: 4705
      }
    },
    {
      code: 4800,
      name: permissionModule.TRIAL_BALANCE,
      permissions: {
        [permissionActions.VIEW]: 4801,
        // "add": 4802,
        // "edit": 4803,
        // "delete": 4804,
        [permissionActions.EXPORT]: 4805
      }
    },
    {
      code: 4900,
      name: permissionModule.BALANCE_SHEET,
      permissions: {
        [permissionActions.VIEW]: 4901,
        // "add": 4902,
        // "edit": 4903,
        // "delete": 4904
        [permissionActions.EXPORT]: 4905
      }
    },
    {
      code: 5000,
      name: permissionModule.PROFIT_AND_LOSS,
      permissions: {
        [permissionActions.VIEW]: 5001,
        // "add": 5002,
        // "edit": 5003,
        // "delete": 5004
        [permissionActions.EXPORT]: 5005
      }
    },
    {
      code: 5100,
      name: permissionModule.ACCOUNT_RECEIVABLE,
      permissions: {
        [permissionActions.VIEW]: 5101,
        // "add": 5102,
        // "edit": 5103,
        // "delete": 5104
        [permissionActions.EXPORT]: 5105
      }
    },
    {
      code: 5200,
      name: permissionModule.ACCOUNT_PAYABLE,
      permissions: {
        [permissionActions.VIEW]: 5201,
        // "add": 5202,
        // "edit": 5203,
        // "delete": 5204
        [permissionActions.EXPORT]: 5205
      }
    },
    {
      code: 5300,
      name: permissionModule.CASH_BANK_BOOK,
      permissions: {
        [permissionActions.VIEW]: 5301,
        // [permissionActions.ADD]: 5302,
        // [permissionActions.EDIT]: 5303,
        // [permissionActions.DELETE]: 5304,
        [permissionActions.EXPORT]: 5305
      }
    },
    {
      code: 5400,
      name: permissionModule.CUSTOMER_LEDGER,
      permissions: {
        [permissionActions.VIEW]: 5401,
        // "add": 5402,
        // "edit": 5403,
        // "delete": 5404
        [permissionActions.EXPORT]: 5405
      }
    },
    {
      code: 5500,
      name: permissionModule.CAPITAL_LEDGER,
      permissions: {
        [permissionActions.VIEW]: 5501,
        // "add": 5502,
        // "edit": 5503,
        // "delete": 5504
        [permissionActions.EXPORT]: 5505
      }
    },
    {
      code: 5600,
      name: permissionModule.CUSTOMER_OUTSTANDING_REPORT,
      permissions: {
        [permissionActions.VIEW]: 5601,
        // "add": 5602,
        // "edit": 5603,
        // "delete": 5604
        [permissionActions.EXPORT]: 5605,
        [permissionActions.SUMMARY_VIEW]: 5606
      }
    },
    {
      code: 5700,
      name: permissionModule.VENDOR_OUTSTANDING_REPORT,
      permissions: {
        [permissionActions.VIEW]: 5701,
        // "add": 5702,
        // "edit": 5703,
        // "delete": 5704
        [permissionActions.EXPORT]: 5705,
        [permissionActions.SUMMARY_VIEW]: 5706
      }
    },
    {
      code: 5800,
      name: permissionModule.PURCHASE_ENQUIRY_REPORT,
      permissions: {
        [permissionActions.VIEW]: 5801,
        // "add": 5802,
        // "edit": 5803,
        // "delete": 5804
        [permissionActions.EXPORT]: 5805
      }
    },
    {
      code: 6000,
      name: permissionModule.EMAIL_HISTORY,
      permissions: {
        [permissionActions.VIEW]: 6001,
        // "add": 6002,
        // "edit": 6003,
        // "delete": 6004
      }
    },
    {
      code: 6100,
      name: permissionModule.LOGIN_HISTORY,
      permissions: {
        [permissionActions.VIEW]: 6101,
        // "add": 6102,
        // "edit": 6103,
        // "delete": 6104
      }
    },
    {
      code: 6200,
      name: permissionModule.STOCK_COUNTING,
      permissions: {
        [permissionActions.VIEW]: 6201,
        [permissionActions.ADD]: 6202,
        [permissionActions.EDIT]: 6203,
        [permissionActions.DELETE]: 6204,
        [permissionActions.VERIFY]: 6205,
      }
    },
    {
      code: 5900,
      name: permissionModule.PURCHASE_RETURN,
      permissions: {
        [permissionActions.VIEW]: 5901,
        [permissionActions.ADD]: 5902,
        [permissionActions.EDIT]: 5903,
        [permissionActions.DELETE]: 5904,
        [permissionActions.APPROVE]: 5905,
        [permissionActions.NOTAPPROVE]: 5906,
        [permissionActions.PRINT]: 5907,
      }
    },
    {
      code: 6300,
      name: permissionModule.SALES_RETURN,
      permissions: {
        [permissionActions.VIEW]: 6301,
        [permissionActions.ADD]: 6302,
        [permissionActions.EDIT]: 6303,
        [permissionActions.DELETE]: 6304,
        [permissionActions.APPROVE]: 6305,
        [permissionActions.NOTAPPROVE]: 6306,
        [permissionActions.PRINT]: 6307,
      }
    },
    {
      code: 6400,
      name: permissionModule.CUSTOMER_REPORT,
      permissions: {
        [permissionActions.VIEW]: 6401,
      }
    },
    {
      code: 6450,
      name: permissionModule.SALESPERSON_REPORT,
      permissions: {
        [permissionActions.VIEW]: 6451,
        [permissionActions.EXPORT]: 6455
      }
    },
    {
      code: 6700,
      name: permissionModule.PRODUCT_GST_REVISED,
      permissions: {
        [permissionActions.VIEW]: 6701,
        [permissionActions.ADD]: 6702,
        [permissionActions.EDIT]: 6703,
        [permissionActions.DELETE]: 6704
      }
    },
    {
      code: 8200,
      name: permissionModule.PRODUCT_PRICE_CHANGE,
      permissions: {
        [permissionActions.VIEW]: 8201,
        [permissionActions.EDIT]: 8203
      }
    },
    {
      code: 6800,
      name: permissionModule.CONFIRM_PRICE_REPORT,
      permissions: {
        [permissionActions.VIEW]: 6801,
        [permissionActions.EXPORT]: 6805
      }
    },
    {
      code: 6900,
      name: permissionModule.SUPPORT_TICKET,
      permissions: {
        [permissionActions.VIEW]: 6901,
        [permissionActions.EDIT]: 6902,
        [permissionActions.DELETE]: 6903,
        [permissionActions.ADD]: 6904,
      }
    },
    {
      code: 7000,
      name: permissionModule.FINANCIAL_YEAR,
      permissions: {
        [permissionActions.VIEW]: 7001,
        [permissionActions.ADD]: 7002,
        [permissionActions.EDIT]: 7003,
        [permissionActions.DELETE]: 7004,
        [permissionActions.ACTIVE]: 7005,
        [permissionActions.CLOSE]: 7006,
      }
    },
    {
      code: 7100,
      name: permissionModule.DEBIT_CREDIT_NOTE,
      permissions: {
        [permissionActions.VIEW]: 7101,
        [permissionActions.ADD]: 7102,
        [permissionActions.EDIT]: 7103,
        [permissionActions.DELETE]: 7104,
        [permissionActions.APPROVE]: 7105,
        [permissionActions.NOTAPPROVE]: 7106,
      }
    },
    {
      code: 7400,
      name: permissionModule.CHARGE_MASTER,
      permissions: {
        [permissionActions.VIEW]: 7401,
        [permissionActions.ADD]: 7402,
        [permissionActions.EDIT]: 7403,
        [permissionActions.DELETE]: 7404,
      }
    },
    {
      code: 7900,
      name: permissionModule.CUSTOMER_CATEGORY,
      permissions: {
        [permissionActions.VIEW]: 7901,
        [permissionActions.ADD]: 7902,
        [permissionActions.EDIT]: 7903,
        [permissionActions.DELETE]: 7904,
      }
    },
    {
      code: 7500,
      name: permissionModule.MSL,
      permissions: {
        [permissionActions.VIEW]: 7501,
        [permissionActions.ADD]: 7502,
        [permissionActions.EDIT]: 7503,
        [permissionActions.DELETE]: 7504,
        [permissionActions.APPROVE]: 7505,
      }
    },
    {
      code: 7600,
      name: permissionModule.SCHEDULER,
      permissions: {
        [permissionActions.VIEW]: 7601,
        [permissionActions.EDIT]: 7602,
        [permissionActions.SUBMIT]: 7603,
        [permissionActions.HISTORY]: 7604,
      }
    },
    {
      code: 7800,
      name: permissionModule.MAIN_HEADER,
      permissions: {
        [permissionActions.VIEW]: 7801,
        [permissionActions.CALCULATOR]: 7802,
        [permissionActions.NOTIFICATION]: 7803,
        [permissionActions.UPI_QR]: 7804,
        [permissionActions.LANGUAGE]: 7805,
        [permissionActions.PROFILE]: 7806,
        [permissionActions.CHANGE_COMPANY]: 7807,
        [permissionActions.SHORTCUTS]: 7808,
        [permissionActions.ADD_REMINDER]: 7809,
        [permissionActions.ACTIVE_SESSIONS]: 7810,
        [permissionActions.THEME_SETTINGS]: 7811,
        [permissionActions.EXPORT_SALES_DATA]: 7812,
      }
    },
    {
      code: 8000,
      name: permissionModule.ITEM_WISE_PROFIT_REPORT,
      permissions: {
        [permissionActions.VIEW]: 8001,
        [permissionActions.EXPORT]: 8005,
      }
    },
    {
      // View = user receives follow-up popups (FOLLOW_UP_POPUP scheduler job, same code as web)
      code: 8100,
      name: permissionModule.FOLLOW_UP_POPUP,
      permissions: {
        [permissionActions.VIEW]: 8101,
      }
    },
    {
      code: 8500,
      name: permissionModule.PROJECTS,
      permissions: {
        [permissionActions.VIEW]: 8501,
        [permissionActions.ADD]: 8502,
        [permissionActions.EDIT]: 8503,
        [permissionActions.DELETE]: 8504,
        [permissionActions.APPROVE]: 8505,
        [permissionActions.NOTAPPROVE]: 8506
      }
    },
    {
      code: 8600,
      name: permissionModule.PROJECT_QUOTATIONS,
      permissions: {
        [permissionActions.VIEW]: 8601,
        [permissionActions.ADD]: 8602,
        [permissionActions.EDIT]: 8603,
        [permissionActions.DELETE]: 8604,
        [permissionActions.APPROVE]: 8605,
        [permissionActions.NOTAPPROVE]: 8606,
        [permissionActions.SENT]: 8607
      }
    },
    {
      code: 8700,
      name: permissionModule.PROJECT_BOM,
      permissions: {
        [permissionActions.VIEW]: 8701,
        [permissionActions.ADD]: 8702,
        [permissionActions.EDIT]: 8703,
        [permissionActions.DELETE]: 8704,
        [permissionActions.FINALIZE]: 8705,
        [permissionActions.APPROVE]: 8706
      }
    },
    {
      code: 8800,
      name: permissionModule.BOM_TEMPLATES,
      permissions: {
        [permissionActions.VIEW]: 8801,
        [permissionActions.ADD]: 8802,
        [permissionActions.EDIT]: 8803,
        [permissionActions.DELETE]: 8804
      }
    },
    {
      code: 8900,
      name: permissionModule.PRODUCTION,
      permissions: {
        [permissionActions.VIEW]: 8901,
        [permissionActions.ADD]: 8902,
        [permissionActions.EDIT]: 8903,
        [permissionActions.DELETE]: 8904,
        [permissionActions.APPROVE]: 8905
      }
    }

  ]
};

export const getAllPermissionCodes = (): string[] => {
  const codes: string[] = [];
  if (permissionsMaster && permissionsMaster.modules) {
    permissionsMaster.modules.forEach((m: any) => {
      if (m?.permissions) {
        Object.values(m.permissions).forEach((code: any) => {
          if (code) codes.push(String(code));
        });
      }
    });
  }
  return codes;
};

export default permissionsMaster;