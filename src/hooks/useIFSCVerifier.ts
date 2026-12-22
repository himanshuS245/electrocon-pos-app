import { useRef, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

export const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

const useIFSCVerifier = () => {
  const [ifscValidating, setIfscValidating] = useState(false);
  const [ifscVerified, setIfscVerified] = useState(false);
  const [ifscChecked, setIfscChecked] = useState(false);
  const [bankData, setBankData] = useState<any>(null);
  const ifscTimeoutRef = useRef<any>(null);

  const validateIFSC = useCallback((ifsc: string) => {
    if (!ifsc || ifsc.length !== 11) return false;
    return IFSC_REGEX.test(ifsc);
  }, []);

  const verifyIFSC = useCallback((ifsc: string, onError?: (msg: string) => void) => {
    if (ifscTimeoutRef.current) clearTimeout(ifscTimeoutRef.current);

    setIfscVerified(false);
    setIfscChecked(false);
    setBankData(null);

    if (!validateIFSC(ifsc)) return;

    ifscTimeoutRef.current = setTimeout(async () => {
      setIfscValidating(true);

      try {
        const response = await axios.get(`https://ifsc.razorpay.com/${ifsc}`);

        if (response.status === 200) {
          setIfscVerified(true);
          setIfscChecked(true);
          setBankData(response.data);
        } else {
          setIfscVerified(false);
          setIfscChecked(true);
          onError?.('IFSC verification failed');
        }
      } catch (err) {
        setIfscVerified(false);
        setIfscChecked(true);
        onError?.('IFSC verification failed');
      } finally {
        setIfscValidating(false);
      }
    }, 800);
  }, [validateIFSC]);

  useEffect(() => {
    return () => {
      if (ifscTimeoutRef.current) clearTimeout(ifscTimeoutRef.current);
    };
  }, []);

  const resetVerification = useCallback(() => {
    if (ifscTimeoutRef.current) clearTimeout(ifscTimeoutRef.current);
    setIfscVerified(false);
    setIfscChecked(false);
    setBankData(null);
    setIfscValidating(false);
  }, []);

  return {
    ifscValidating,
    ifscVerified,
    ifscChecked,
    bankData,
    verifyIFSC,
    validateIFSC,
    resetVerification,
    setIfscVerified,
    setIfscChecked,
  };
};

export default useIFSCVerifier;
