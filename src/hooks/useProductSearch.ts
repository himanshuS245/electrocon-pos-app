import { useState, useCallback, useRef, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { AppDispatch, getVariantAllowUOM } from '../store';
import { fetchItemDataBySKU } from '../screens/salesOrder/salesOrderSlice';
import { searchAllProducts } from '../screens/product/productSlice';
import Toast from 'react-native-toast-message';

interface UseProductSearchProps {
  storeId: string | number | null;
  onSelect: (item: any) => void;
  debounceDelay?: number;
}

export const useProductSearch = ({
  storeId,
  onSelect,
  debounceDelay = 300,
}: UseProductSearchProps) => {
  const dispatch = useDispatch<AppDispatch>();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [variantOptions, setVariantOptions] = useState<any[]>([]);
  const [showVariantSheet, setShowVariantSheet] = useState(false);
  const [cameraVisible, setCameraVisible] = useState(false);

  const debounceTimerRef = useRef<any>(null);
  const inputRef = useRef<any>(null);

  const clearSearch = useCallback(() => {
    setQuery('');
    setSuggestions([]);
    setShowSuggestions(false);
    setLoading(false);
  }, []);

  const handleSelectProduct = useCallback(async (item: any) => {
    try {
      setLoading(true);
      const res = await dispatch(getVariantAllowUOM(item.variant_id) as any);
      const allowUoms = getVariantAllowUOM.fulfilled.match(res) ? res.payload?.data : [];

      onSelect({ ...item, allowUoms: allowUoms || [] });

      clearSearch();
      setShowVariantSheet(false);

      // Auto-focus back to input for POS speed
      setTimeout(() => inputRef.current?.focus(), 100);
    } catch (error) {
      console.error('Error selecting product:', error);
      Toast.show({ type: 'error', text1: 'Failed to fetch UOM data' });
    } finally {
      setLoading(false);
    }
  }, [dispatch, onSelect, clearSearch]);

  const handleSearch = useCallback((text: string) => {
    setQuery(text);
  }, []);

  const handleSKUScan = useCallback(async (sku?: string) => {
    const scanValue = sku || query;
    if (!scanValue.trim()) return;

    setLoading(true);
    try {
      // 1. Try SKU Search
      const skuRes = await dispatch(fetchItemDataBySKU(scanValue.trim()) as any);
      let results = fetchItemDataBySKU.fulfilled.match(skuRes) ? (skuRes.payload?.data || []) : [];

      // 2. If no SKU results, try Name Search
      if (results.length === 0) {
        const nameRes = await dispatch(searchAllProducts({ search: scanValue.trim(), storeId }) as any);
        results = searchAllProducts.fulfilled.match(nameRes) ? (nameRes.payload?.data || []) : [];
      }

      if (results.length === 0) {
        Toast.show({ type: 'error', text1: 'Product not found' });
      } else if (results.length === 1) {
        await handleSelectProduct(results[0]);
      } else {
        // Multiple results - show bottom sheet
        setVariantOptions(results);
        setShowVariantSheet(true);
      }
    } finally {
      setLoading(false);
      if (!sku) setQuery('');
    }
  }, [dispatch, query, storeId, handleSelectProduct]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  return {
    query,
    setQuery,
    loading,
    variantOptions,
    showVariantSheet,
    setShowVariantSheet,
    cameraVisible,
    setCameraVisible,
    inputRef,
    handleSearch,
    handleSKUScan,
    handleSelectProduct,
    clearSearch,
  };
};

export default useProductSearch;
