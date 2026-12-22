export const commonStyles = `
  :root {
    --receipt-bg-color: #f8f9fa;
  }

  /* Global Resets */
  body, html {
    margin: 0;
    padding: 0;
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    background-color: white;
    color: #333;
    font-size: 12px;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  /* .invoice-container */
  .invoice-container {
    width: 100%;
    margin: 0 auto;
    padding: 4px;
    box-sizing: border-box;
    min-height: auto;
  }

  /* .invoice-card */
  .invoice-card {
    background: white;
    border: 1px solid #eee;
    border-radius: 4px;
    overflow: hidden;
  }

  .p-card-body {
    padding: 6px 10px;
  }

  /* .invoice-header */
  .invoice-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 4px;
  }

  /* .company-logo */
  .company-logo {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  /* .logo-circle */
  .logo-circle {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: linear-gradient(45deg, #2196F3, #64B5F6);
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
  }

  /* .company-name */
  .company-name {
    font-size: 18px;
    font-weight: bold;
    color: #1976D2;
  }

  /* .invoice-title */
  .invoice-title {
    text-align: right;
  }

  .invoice-title h2 {
    margin: 0;
    color: #666;
    font-size: 18px;
    font-weight: 600;
  }

  .invoice-title p {
    margin: 1px 0 0 0;
    color: #888;
    font-size: 11px;
  }

  /* .company-info-header */
  .company-info-header {
    flex: 1;
  }

  .company-info-header h3 {
    margin: 0 0 2px 0;
    color: #333;
    font-size: 15px;
    font-weight: 600;
  }

  .company-info-header h4 {
    margin: 0 0 1px 0;
    color: #333;
    font-size: 12px;
    font-weight: 600;
  }

  .company-info-header p {
    margin: 0.5px 0;
    color: #666;
    font-size: 11px;
    line-height: 1.25;
  }

  /* .company-details */
  .company-details {
    display: flex;
    justify-content: space-between;
    margin-bottom: 4px;
  }

  /* .company-info */
  .company-info {
    flex: 1;
  }

  .company-info h3 {
    margin: 0 0 2px 0;
    color: #333;
    font-size: 15px;
    font-weight: 600;
  }

  .company-info h4 {
    margin: 0 0 1px 0;
    color: #333;
    font-size: 12px;
    font-weight: 600;
  }

  .company-info p {
    margin: 0.5px 0;
    color: #666;
    font-size: 11px;
    line-height: 1.25;
  }

  /* .invoice-meta */
  .invoice-meta {
    text-align: right;
    min-width: 180px;
  }

  .invoice-meta .meta-item {
    display: flex;
    justify-content: space-between;
    margin-bottom: 1px;
    padding: 2px 0;
    border-bottom: 1px solid #eee;
  }

  .invoice-meta .meta-item .label {
    color: #666;
    font-weight: 501;
    font-size: 11px;
  }

  .invoice-meta .meta-item .value {
    color: #333;
    font-weight: 600;
    font-size: 11px;
  }

  /* .grid-gap */
  .grid-gap {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  /* .bill-to-section */
  .bill-to-section {
    margin-bottom: 4px;
  }

  .bill-to-section h4 {
    margin: 0 0 1px 0;
    color: #333;
    font-size: 12px;
    font-weight: 600;
  }

  .bill-to-section h3 {
    margin: 0 0 2px 0;
    color: #333;
    font-size: 14px;
    font-weight: 600;
  }

  .bill-to-details p {
    margin: 0.5px 0;
    color: #666;
    font-size: 11px;
    line-height: 1.25;
  }

  /* .items-section */
  .items-section {
    margin-bottom: 4px !important;
  }

  /* .invoice-table */
  .invoice-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 4px;
  }

  .invoice-table thead th {
    background-color: #f8f9fa !important;
    color: #333 !important;
    font-weight: 600 !important;
    padding: 4px 6px !important;
    border-bottom: 1.5px solid #dee2e6 !important;
    text-align: left;
    font-size: 11px;
  }

  .invoice-table tbody td {
    padding: 2px 6px !important;
    border-bottom: 1px solid #dee2e6 !important;
    vertical-align: middle !important;
    font-size: 10.5px;
  }

  .invoice-table tbody tr:nth-child(even) {
    background-color: var(--receipt-bg-color) !important;
  }

  /* .bottom-section */
  .bottom-section {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 4px;
    page-break-inside: avoid;
    break-inside: avoid;
  }

  .left-section {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .bank-details h4, .qr-section h4 {
    margin: 0 0 2px 0;
    color: #333;
    font-size: 12px;
    font-weight: 600;
  }

  .bank-details p {
    margin: 0.5px 0;
    color: #666;
    font-size: 10.5px;
  }

  .qr-placeholder {
    width: 90px;
    height: 90px;
    border: 1px solid #ddd;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: #f8f9fa;
    color: #666;
    font-size: 10.5px;
  }

  /* .right-section & .calculations */
  .right-section {
    min-width: 180px;
    flex: 1;
  }

  .calculations {
    border: 1px solid #ddd;
    border-radius: 4px;
    overflow: hidden;
  }

  .calc-row {
    display: flex;
    justify-content: space-between;
    padding: 3px 8px;
    border-bottom: 1px solid #eee;
  }

  .calc-row:last-child {
    border-bottom: none;
  }

  .calc-row.total-row {
    background-color: #f8f9fa;
    font-weight: 600;
    color: #333;
  }

  .calc-row span {
    font-size: 11px;
    color: #666;
  }

  .calc-row span:last-child {
    color: #333;
    font-weight: 501;
  }

  .calc-row.total-row span:last-child {
    font-weight: 600;
  }

  /* .notes-section */
  .notes-section {
    margin-top: 4px;
    margin-bottom: 4px;
    page-break-inside: avoid;
    break-inside: avoid;
  }

  .amount-words {
    margin-bottom: 4px;
    padding: 4px 8px;
    background-color: #f8f9fa;
    border-radius: 4px;
    font-size: 10.5px;
    color: #333;
  }

  .notes h4 {
    margin: 4px 0 1px 0;
    color: #333;
    font-size: 12px;
    font-weight: 600;
  }

  .notes p {
    margin: 1px 0;
    color: #666;
    font-size: 10.5px;
  }

  .notes ol {
    margin: 1px 0;
    padding-left: 14px;
  }

  .notes ol li {
    margin: 0.5px 0;
    color: #666;
    font-size: 10.5px;
    line-height: 1.25;
  }

  /* .signature-section */
  .signature-section {
    margin-top: 6px;
    padding-top: 4px;
    border-top: 1px solid #eee;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    page-break-inside: avoid;
    break-inside: avoid;
  }

  .signature-line {
    text-align: left;
    padding-top: 12px;
    border-top: 1px solid #333;
    width: 160px;
    margin-top: 4px;
  }

  .signature-line span {
    font-size: 11px;
    color: #333;
    font-weight: bold;
  }

  /* .e-invoice-ewb panels */
  .e-invoice-ewb {
    display: flex;
    gap: 8px;
    margin: 4px 0;
  }

  .panel {
    flex: 1;
    background: #fafafa;
    border: 1px solid #eee;
    border-radius: 4px;
    padding: 6px 8px;
    box-shadow: 0 1px 2px rgba(0,0,0,0.03);
  }

  .panel h4 {
    margin: 0 0 4px 0;
    font-size: 12px;
    color: #333;
    font-weight: 600;
  }

  .row-item {
    display: flex;
    gap: 4px;
    align-items: baseline;
    padding: 2px 0;
  }

  .row-item .label {
    color: #666;
    min-width: 100px;
    font-size: 10.5px;
  }

  .row-item .value {
    color: #222;
    font-weight: 600;
    font-size: 10.5px;
    word-break: break-all;
  }

  /* Utility Classes */
  .bold { font-weight: bold; }
  .text-right { text-align: right; }
  .text-center { text-align: center; }

  /* Print Styles */
  @media print {
    @page {
      size: A4 portrait;
      margin: 4mm 6mm;
    }
    body, html {
      margin: 0 !important;
      padding: 0 !important;
      background: white !important;
      color: #000 !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .invoice-container {
      padding: 0 !important;
      background: white;
      width: 100% !important;
      min-height: auto !important;
    }
    .invoice-card {
      box-shadow: none !important;
      border: none !important;
      border-radius: 0;
    }
    .p-card-body {
      padding: 0 !important;
    }
    .p-divider {
      margin: 2px 0 !important;
    }
    .invoice-table {
      table-layout: auto !important;
      width: 100% !important;
      margin-bottom: 4px !important;
    }
    .invoice-table thead th {
      padding: 3px 5px !important;
      font-size: 10.5px !important;
    }
    .invoice-table tbody td {
      padding: 2px 5px !important;
      font-size: 10px !important;
    }
    tr {
      page-break-inside: avoid;
    }
    .bottom-section, .notes-section, .signature-section, .signature-section-custom {
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
  }
`;
