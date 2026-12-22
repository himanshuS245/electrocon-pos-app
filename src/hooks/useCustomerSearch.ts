import { useState, useCallback, useRef, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '../store';

/**
 * Custom hook for customer search functionality for mobile
 * Handles debouncing, API calls, and state management
 */
export const useCustomerSearch = ({
  searchType = 'name',
  debounceDelay = 300,
  searchByNameAction,
  searchByPhoneAction,
  onError,
  onSuccess
}: {
  searchType?: 'name' | 'phone';
  debounceDelay?: number;
  searchByNameAction?: any;
  searchByPhoneAction?: any;
  onError?: (error: any) => void;
  onSuccess?: (data: any[]) => void;
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);
  const debounceTimerRef = useRef<any>(null);

  /**
   * Handle search with debouncing
   */
  const handleSearch = useCallback(async (query: string) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    setError(null);

    // Empty query - clear suggestions
    if (!query || query.length < 3) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    // Start debounce timer
    debounceTimerRef.current = setTimeout(async () => {
      setLoading(true);

      try {
        let result: any;

        // Dispatch appropriate action based on search type
        if (searchType === 'name' && searchByNameAction) {
          result = await dispatch(searchByNameAction(query));
        } else if (searchType === 'phone' && searchByPhoneAction) {
          result = await dispatch(searchByPhoneAction(query));
        } else {
          throw new Error(`No search action provided for searchType: ${searchType}`);
        }

        // Extract data from result
        const data = result?.payload?.data || result?.payload || [];

        setSuggestions(data);

        // Call success callback if provided
        if (onSuccess) {
          onSuccess(data);
        }
      } catch (err) {
        console.error('Customer search error:', err);
        setError(err);
        setSuggestions([]);

        // Call error callback if provided
        if (onError) {
          onError(err);
        }
      } finally {
        setLoading(false);
      }
    }, debounceDelay);
  }, [
    searchType,
    debounceDelay,
    searchByNameAction,
    searchByPhoneAction,
    dispatch,
    onError,
    onSuccess
  ]);

  /**
   * Clear search results
   */
  const clearSearch = useCallback(() => {
    setSuggestions([]);
    setError(null);
    setLoading(false);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
  }, []);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  return {
    suggestions,
    loading,
    error,
    handleSearch,
    clearSearch
  };
};

/**
 * Utility: Phone number validator
 * Returns handler for keypress events that only allows digits
 */
export const phoneValidator = (text: string) => {
  return text.replace(/[^0-9]/g, '');
};

export default useCustomerSearch;
