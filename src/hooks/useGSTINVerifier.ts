import { useState, useCallback, useRef, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { AppDispatch, checkGSTAction } from '../store';
import { validateGSTINFormat } from '../constants/validations';

export interface CompanyGstinEntry {
  id?: string;
  company_id?: string;
  gstin: string;
  is_default: boolean;
}

/** Normalizes a company's GSTIN list with fallback to its legacy scalar gstin field. */
export const getCompanyGstins = (company: any): CompanyGstinEntry[] => {
  if (!company) return [];
  const rawList = Array.isArray(company.gstins) ? company.gstins : [];
  if (rawList.length > 0) {
    const normalized = rawList
      .map((item: any) => ({
        ...(item?.id ? { id: String(item.id) } : {}),
        ...(item?.company_id ? { company_id: String(item.company_id) } : {}),
        gstin: String(item?.gstin || '').trim().toUpperCase(),
        is_default: item?.is_default === 1 || item?.is_default === true,
      }))
      .filter((item: CompanyGstinEntry) => item.gstin.length > 0);
    if (normalized.length > 0 && !normalized.some((item: CompanyGstinEntry) => item.is_default)) {
      normalized[0].is_default = true;
    }
    return normalized;
  }
  const fallback = String(company.gstin || '').trim().toUpperCase();
  return fallback ? [{ gstin: fallback, is_default: true }] : [];
};

/** Returns a company's primary/default GSTIN string, or empty string when none exists. */
export const getDefaultCompanyGstin = (company: any): string => {
  const list = getCompanyGstins(company);
  return (list.find((item) => item.is_default) || list[0])?.gstin || '';
};

interface GSTINData {
  TradeName: string | null;
  AddrLoc: string;
  Status: string;
  LegalName: string;
  BlkStatus: string;
  TxpType: string;
  StateCode: number;
  Gstin: string;
  AddrPncd: number;
}

export const GSTIN_RELAXED = /^[0-9]{2}[A-Z0-9]{13}$/;

/**
 * Extracts the PAN number embedded in a GSTIN.
 * GSTIN structure: [2-digit state code][10-char PAN][entity][Z][check]
 * PAN = characters at positions 3–12 (substring index 2, 12).
 */
export const extractPanFromGstin = (gstin: string): string | null => {
  if (!gstin || gstin.length !== 15) return null;
  return gstin.substring(2, 12);
};

export const useGSTINVerifier = () => {
  const dispatch = useDispatch<AppDispatch>();
  const [gstinValidating, setGstinValidating] = useState(false);
  const [gstinVerified, setGstinVerified] = useState(false);
  const [gstinChecked, setGstinChecked] = useState(false);
  const [verifiedData, setVerifiedData] = useState<GSTINData | null>(null);
  const [extractedPan, setExtractedPan] = useState<string | null>(null);
  const timeoutRef = useRef<any>(null);

  const verifyGSTIN = useCallback(async (
    gstin: string,
    onVerified?: (pan: string) => void,
  ) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    setGstinVerified(false);
    setGstinChecked(false);
    setVerifiedData(null);
    setExtractedPan(null);

    // Basic validation before debouncing API call
    if (!gstin || gstin.length !== 15 || !validateGSTINFormat(gstin)) {
      return;
    }

    timeoutRef.current = setTimeout(async () => {
      setGstinValidating(true);
      try {
        const response: any = await dispatch(checkGSTAction({ searchGstin: gstin }));
        const data: any = response?.payload;

        if (data?.success && data?.data?.result === 1 && data?.data?.tag?.data) {
          setGstinVerified(true);
          setVerifiedData(data.data.tag.data);

          // Extract PAN from GSTIN and notify the caller
          const pan = extractPanFromGstin(gstin);
          if (pan) {
            setExtractedPan(pan);
            onVerified?.(pan);
          }
        } else {
          setGstinVerified(false);
        }
      } catch (error: any) {
        setGstinVerified(false);
      } finally {
        setGstinValidating(false);
        setGstinChecked(true);
      }
    }, 800);
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const resetVerification = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setGstinVerified(false);
    setGstinChecked(false);
    setVerifiedData(null);
    setGstinValidating(false);
    setExtractedPan(null);
  }, []);

  return {
    gstinValidating,
    gstinVerified,
    gstinChecked,
    verifiedData,
    extractedPan,
    verifyGSTIN,
    validateGSTIN: validateGSTINFormat,
    resetVerification,
    setGstinVerified,
    setGstinChecked,
  };
};

export default useGSTINVerifier;

