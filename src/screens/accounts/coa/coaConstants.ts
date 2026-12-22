export const accountRootType = ['Assets', 'Liabilities', 'Equity', 'Income', 'Expenses'];

export const accountType = [
    "Accumulated Depreciation",
    "Asset Received But Not Billed",
    "Bank",
    "Cash",
    "Chargeable",
    "Capital Work in Progress",
    "Cost of Goods Sold",
    "Current Asset",
    "Current Liability",
    "Depreciation",
    "Direct Expense",
    "Direct Income",
    "Equity",
    "Expense Account",
    "Expenses Included In Asset Valuation",
    "Expenses Included In Valuation",
    "Fixed Asset",
    "Income Account",
    "Indirect Expense",
    "Indirect Income",
    "Liability",
    "Payable",
    "Receivable",
    "Round Off",
    "Round Off for Opening",
    "Stock",
    "Stock Adjustment",
    "Stock Received But Not Billed",
    "Service Received But Not Billed",
    "Tax",
    "Temporary"
];

export const getAccountTypesByRootType = (rootType: string) => {
    const mapping: Record<string, string[]> = {
        Assets: [
            "Accumulated Depreciation",
            "Asset Received But Not Billed",
            "Bank",
            "Cash",
            "Capital Work in Progress",
            "Current Asset",
            "Fixed Asset",
            "Receivable",
            "Stock",
            "Stock Received But Not Billed"
        ],
        Liabilities: [
            "Current Liability",
            "Liability",
            "Payable",
            "Service Received But Not Billed",
            "Tax"
        ],
        Equity: [
            "Equity",
            "Temporary"
        ],
        Income: [
            "Direct Income",
            "Income Account",
            "Indirect Income"
        ],
        Expenses: [
            "Chargeable",
            "Cost of Goods Sold",
            "Depreciation",
            "Direct Expense",
            "Expense Account",
            "Expenses Included In Asset Valuation",
            "Expenses Included In Valuation",
            "Indirect Expense",
            "Stock Adjustment",
            "Round Off",
            "Round Off for Opening"
        ]
    };
    return mapping[rootType] || [];
};
