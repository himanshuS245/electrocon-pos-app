import { Utils } from '@/src/services';

interface ReceiptPartyDetailsProps {
  partyData: any;
  headerData: {
    moduleType?: string;
    templateType?: 'standard' | 'tally' | 'proforma';
  };
  translationKeys?: any;
}

/**
 * HTML String Generator for Party Details (Bill To / Ship To)
 * Matches ReceiptPartyDetails.tsx logic and layout parity
 */
export const generateReceiptPartyDetails = ({
  partyData,
  headerData,
  translationKeys = {},
}: ReceiptPartyDetailsProps): string => {
  const { moduleType, templateType = 'standard' } = headerData;
  const isStandard = templateType === 'standard';
  const isTally = templateType === 'tally';
  const isProforma = templateType === 'proforma';

  if (!partyData) return '';

  const {
    billToName,
    billToLine1,
    billToLine2,
    billToCity,
    billToState,
    billToZipcode,
    billToPhone,
    billToGstin,
    shipToName,
    shipToLine1,
    shipToLine2,
    shipToCity,
    shipToState,
    shipToZipcode,
    shipToPhone,
    shipToGstin
  } = partyData;

  // Standard Template
  if (isStandard) {
    return `
      <div class="grid-gap">
        <div class="bill-to-section">
          <div class="bill-to-details">
            <h3 class="bill-to-section-h3">${translationKeys.bill_to || 'Bill To'}:</h3>
            <h4 class="bill-to-section-h4">${billToName || ''}</h4>
            <p class="bill-to-details-p">
              ${Utils.formatAddress(billToLine1, billToLine2, billToCity, billToState, billToZipcode)}
            </p>
            <p class="bill-to-details-p">
              <span class="bold">${translationKeys.phone || 'Phone'}: </span>
              ${billToPhone || "N/A"}
            </p>
            <p class="bill-to-details-p">
              <span class="bold">${translationKeys.gstin || 'GSTIN'}: </span>
              ${billToGstin || "N/A"}
            </p>
          </div>
        </div>

        <div class="bill-to-section">
          <div class="bill-to-details">
            <h3 class="bill-to-section-h3">${translationKeys.ship_to || 'Ship To'}:</h3>
            <h4 class="bill-to-section-h4">${shipToName || ''}</h4>
            <p class="bill-to-details-p">
              ${Utils.formatAddress(shipToLine1, shipToLine2, shipToCity, shipToState, shipToZipcode)}
            </p>
            <p class="bill-to-details-p">
              <span class="bold">${translationKeys.phone || 'Phone'}: </span>
              ${shipToPhone || "N/A"}
            </p>
            <p class="bill-to-details-p">
              <span class="bold">${translationKeys.gstin || 'GSTIN'}: </span>
              ${shipToGstin || "N/A"}
            </p>
          </div>
        </div>
      </div>
    `;
  }

  // Tally Template
  if (isTally) {
    let partyHeader = translationKeys.party_details || 'PARTY DETAILS';
    switch (moduleType) {
      case 'PO':
      case 'GRN':
      case 'PR':
        partyHeader = translationKeys.vendor_details || 'VENDOR DETAILS';
        break;
      case 'SO':
      case 'DC':
      case 'INQ':
      case 'SR':
        partyHeader = translationKeys.customer_details || 'CUSTOMER DETAILS';
        break;
      default:
        partyHeader = translationKeys.party_details || 'PARTY DETAILS';
    }

    return `
      <div style="border: 1px solid #000; padding: 8px; margin-bottom: 12px;">
        <div style="font-weight: bold; font-size: 16px; border-bottom: 1px solid #000; padding-bottom: 4px; margin-bottom: 6px;">
          ${partyHeader}
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 12px;">
          <div style="flex: 1;">
            <div><span class="bold">${translationKeys.name_label || 'Name'}:</span> ${billToName || ''}</div>
            <div><span class="bold">${translationKeys.address || 'Address'}:</span> ${Utils.formatAddress(billToLine1, billToLine2, billToCity, billToState, billToZipcode)}</div>
            <div><span class="bold">${translationKeys.phone || 'Phone'}:</span> ${billToPhone || "N/A"}</div>
          </div>
          <div style="text-align: right; min-width: 150px;">
            <div><span class="bold">${translationKeys.gstin || 'GSTIN'}:</span> ${billToGstin || "N/A"}</div>
            <div><span class="bold">${translationKeys.state || 'State'}:</span> ${billToState || ''}</div>
          </div>
        </div>
      </div>
    `;
  }

  // Proforma Template
  if (isProforma) {
    let partyLabel = translationKeys.customer_details || 'Customer Details';
    switch (moduleType) {
      case 'PO':
      case 'GRN':
      case 'PR':
        partyLabel = translationKeys.vendor_details || 'Vendor Details';
        break;
      default:
        partyLabel = translationKeys.customer_details || 'Customer Details';
    }

    return `
      <div style="display: flex; justify-content: space-between; margin-bottom: 24px; gap: 20px;">
        <div style="flex: 1;">
          <div style="font-size: 16px; font-weight: bold; margin-bottom: 8px;">${partyLabel}:</div>
          <div style="color: #475569; font-size: 14px; line-height: 1.5;">
            <div><span class="bold" style="color: #000;">${translationKeys.name_label || 'Name'}:</span> ${billToName || ''}</div>
            <div><span class="bold" style="color: #000;">${translationKeys.address || 'Address'}:</span> ${Utils.formatAddress(billToLine1, billToLine2, billToCity, billToState, billToZipcode)}</div>
            <div><span class="bold" style="color: #000;">${translationKeys.phone || 'Phone'}:</span> ${billToPhone || "N/A"}</div>
            <div><span class="bold" style="color: #000;">${translationKeys.gstin || 'GSTIN'}:</span> ${billToGstin || "N/A"}</div>
          </div>
        </div>
        <div style="flex: 1;">
          <div style="font-size: 16px; font-weight: bold; margin-bottom: 8px;">${translationKeys.delivery_details || 'Delivery Details'}:</div>
          <div style="color: #475569; font-size: 14px; line-height: 1.5;">
            <div><span class="bold" style="color: #000;">${translationKeys.ship_to || 'Ship To'}:</span> ${shipToName || ''}</div>
            <div><span class="bold" style="color: #000;">${translationKeys.address || 'Address'}:</span> ${Utils.formatAddress(shipToLine1, shipToLine2, shipToCity, shipToState, shipToZipcode)}</div>
            <div><span class="bold" style="color: #000;">${translationKeys.phone || 'Phone'}:</span> ${shipToPhone || "N/A"}</div>
            <div><span class="bold" style="color: #000;">${translationKeys.gstin || 'GSTIN'}:</span> ${shipToGstin || "N/A"}</div>
          </div>
        </div>
      </div>
    `;
  }

  return '';
};
