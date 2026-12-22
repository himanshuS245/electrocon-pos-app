import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch } from '@store';
import {
  isNegativeStockAllowed,
  GetValidationSettings,
  selectValidationSettings,
} from '../screens/company/companySlice';
import { selectUser } from '../screens/auth/authSlice';

/**
 * Hook that returns true if the current company allows negative stock.
 * Auto-fetches validation settings from the API if not already in Redux state.
 */
export const useAllowNegativeStock = (): boolean => {
  const dispatch = useDispatch<AppDispatch>();
  const isAllowedFromSelector = useSelector(isNegativeStockAllowed);
  const settings = useSelector(selectValidationSettings);
  const user = useSelector(selectUser);
  const companyId = user?.default_company_id;

  useEffect(() => {
    if ((settings === undefined || settings === null) && companyId) {
      dispatch(GetValidationSettings(companyId));
    }
  }, [dispatch, settings, companyId]);

  // Normalise: handle both flat and nested structure variants
  const companySettings = settings?.company || settings?.data?.company;
  const isAllowed =
    companySettings?.allow_negative_stock !== undefined
      ? Boolean(
          companySettings.allow_negative_stock === 1 ||
          companySettings.allow_negative_stock === true
        )
      : Boolean(isAllowedFromSelector);

  return isAllowed;
};

export default useAllowNegativeStock;
