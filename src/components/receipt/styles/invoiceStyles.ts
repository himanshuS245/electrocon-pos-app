import { StyleSheet, Platform } from 'react-native';

export const invoiceStyles = StyleSheet.create({
  // .invoice-container
  container: {
    minWidth: '100%',
    marginHorizontal: 'auto',
    padding: 20,
    // font-family is handled per AppText component
    minHeight: '100%',
  },

  // .invoice-card
  card: {
    backgroundColor: 'white',
    borderRadius: 8,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.1)',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 6,
      },
      android: {
        elevation: 6,
      },
    }),
  },

  // .invoice-header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },

  // .company-logo
  companyLogo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },

  // .logo-circle
  logoCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2196F3', // Simplified gradient to solid for consistency
    alignItems: 'center',
    justifyContent: 'center',
  },

  // .company-name
  companyName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1976D2',
  },

  // .invoice-title
  invoiceTitle: {
    alignItems: 'flex-end',
  },
  invoiceTitleH2: {
    margin: 0,
    color: '#666',
    fontSize: 24,
    fontWeight: '600',
  },
  invoiceTitleP: {
    marginTop: 8,
    color: '#888',
    fontSize: 14,
  },

  // .company-info-header
  companyInfoHeader: {
    flex: 1,
  },
  companyInfoHeaderH3: {
    marginBottom: 15,
    color: '#333',
    fontSize: 20,
    fontWeight: '600',
  },
  companyInfoHeaderH4: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  companyInfoHeaderP: {
    marginVertical: 2,
    color: '#666',
    fontSize: 14,
    lineHeight: 21,
  },

  // .company-details
  companyDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  companyInfo: {
    flex: 1,
  },
  companyInfoH3: {
    marginBottom: 15,
    color: '#333',
    fontSize: 20,
    fontWeight: '600',
  },
  companyInfoH4: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  companyInfoP: {
    marginVertical: 5,
    color: '#666',
    fontSize: 14,
    lineHeight: 21,
  },

  // .invoice-meta
  invoiceMeta: {
    alignItems: 'flex-end',
    minWidth: 250,
  },
  metaItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    width: '100%',
  },
  metaLabel: {
    color: '#666',
    fontWeight: '500',
  },
  metaValue: {
    color: '#333',
    fontWeight: '600',
  },

  // .grid-gap
  gridGap: {
    flexDirection: 'row',
    gap: 20, // Replaces grid columns
  },

  // .bill-to-section
  billToSection: {
    marginBottom: 30,
  },
  billToSectionH4: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  billToSectionH3: {
    marginBottom: 15,
    color: '#333',
    fontSize: 20,
    fontWeight: '600',
  },
  billToDetailsP: {
    marginVertical: 5,
    color: '#666',
    fontSize: 14,
    lineHeight: 21,
  },

  // .items-section
  itemsSection: {
    marginBottom: 30,
  },
  tableHeader: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderBottomWidth: 2,
    borderBottomColor: '#dee2e6',
    flexDirection: 'row',
  },
  tableHeaderCell: {
    color: '#333',
    fontWeight: '600',
    fontSize: 14,
  },
  tableRow: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#dee2e6',
    flexDirection: 'row',
    alignItems: 'center',
  },
  tableCell: {
    fontSize: 12,
    color: '#333',
  },

  // .bottom-section
  bottomSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 40,
    marginBottom: 30,
  },
  leftSection: {
    flex: 1,
    gap: 30,
  },
  bankDetailsH4: {
    marginBottom: 15,
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  bankDetailsP: {
    marginVertical: 5,
    color: '#666',
    fontSize: 14,
  },
  qrSectionH4: {
    marginBottom: 15,
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  qrPlaceholder: {
    width: 120,
    height: 120,
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8f9fa',
  },
  qrPlaceholderText: {
    color: '#666',
  },

  // .right-section & .calculations
  rightSection: {
    minWidth: 200,
    flex: 1,
  },
  calculations: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    overflow: 'hidden',
  },
  calcRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  calcRowTotal: {
    backgroundColor: '#f8f9fa',
  },
  calcLabel: {
    fontSize: 14,
    color: '#666',
  },
  calcValue: {
    color: '#333',
    fontWeight: '500',
  },
  calcValueTotal: {
    fontWeight: '600',
    color: '#333',
  },

  // .notes-section
  notesSection: {
    marginBottom: 30,
  },
  amountWords: {
    marginBottom: 20,
    padding: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: 6,
  },
  amountWordsText: {
    fontSize: 14,
    color: '#333',
  },
  notesH4: {
    marginVertical: 10,
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  notesP: {
    marginVertical: 10,
    color: '#666',
    fontSize: 14,
  },
  notesListItem: {
    marginVertical: 5,
    color: '#666',
    fontSize: 13,
    lineHeight: 19.5,
    paddingLeft: 20,
  },

  // .signature-section
  signatureSection: {
    marginTop: 40,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  signatureLine: {
    paddingTop: 40,
    borderTopWidth: 1,
    borderTopColor: '#333',
    width: 200,
    marginTop: 20,
  },
  signatureText: {
    fontSize: 14,
    color: '#666',
  },

  // .e-invoice-ewb
  eInvoiceEwb: {
    flexDirection: 'row',
    gap: 20,
    marginVertical: 18,
    marginBottom: 28,
  },
  panel: {
    flex: 1,
    backgroundColor: '#fafafa',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 8,
    padding: 14,
    paddingHorizontal: 16,
    ...Platform.select({
      ios: {
        shadowColor: 'rgba(0, 0, 0, 0.03)',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 1,
        shadowRadius: 2,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  panelH4: {
    marginBottom: 10,
    fontSize: 15,
    color: '#333',
    fontWeight: '600',
  },
  rowItem: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'baseline',
    paddingVertical: 6,
  },
  rowItemLabel: {
    color: '#666',
    minWidth: 120,
    fontSize: 13,
  },
  rowItemValue: {
    color: '#222',
    fontWeight: '600',
    fontSize: 13,
    flexShrink: 1,
  },

  // .ewb-receipt specific
  ewbReceipt: {
    // Container-like styles if needed
  },
  partAColumns: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  partARows: {
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#ddd',
  },
  partARowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 8,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    alignItems: 'flex-start',
    gap: 12,
  },
  partALabel: {
    color: '#333',
    fontSize: 13,
    width: 220,
  },
  partAValue: {
    color: '#111',
    fontWeight: '700',
    fontSize: 13,
    textAlign: 'left',
    flex: 1,
  },
  partBTable: {
    width: '100%',
    marginTop: 8,
  },
  partBTableHeader: {
    padding: 6,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  partBTableBodyCell: {
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },

  // UTILITY & MISSING TEMPLATE STYLES
  section: {
    marginBottom: 30,
  },
  bold: {
    fontWeight: 'bold',
    color: '#333',
  },
  tallyStoreName: {
    textAlign: 'center',
    fontSize: 22,
    fontWeight: 'bold',
    borderBottomWidth: 2,
    borderBottomColor: '#000',
    paddingBottom: 8,
    marginBottom: 12,
  },
  tallyMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#000',
  },
  proformaStoreName: {
    textAlign: 'center',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#000',
  },
  proformaMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  proformaBadge: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: '#c3c3c3',
    borderRadius: 8,
    marginBottom: 8,
    alignItems: 'flex-end',
  },
  badgeLabel: {
    fontSize: 14,
    opacity: 0.9,
    color: '#000',
  },
  badgeValue: {
    fontSize: 20,
    fontWeight: '500',
    color: '#000',
  },
});
