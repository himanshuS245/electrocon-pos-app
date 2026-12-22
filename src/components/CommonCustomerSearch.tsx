import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, FlatList, Pressable, ListRenderItem, Keyboard, ActivityIndicator } from 'react-native';
import { TextInput, Divider } from 'react-native-paper';
import { useCustomerSearch } from '../hooks/useCustomerSearch';
import { AppText as Text } from './AppText';
import { theme } from '@theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { inventoryStyles as commonStyles } from '@styles/inventory-styles';
import { useSelector } from 'react-redux';
import { currentScreenLangData } from '@/src/store';
import CustomDropdown from './CustomDropdown';
import BottomModal from './BottomModal';

const MIN_SEARCH_LENGTH = 3;

interface CommonCustomerSearchProps {
  mode?: 'autocomplete' | 'dropdown';
  value: any;
  onSelect?: (value: any) => void;
  onChange?: (value: any) => void;
  placeholder?: string;
  disabled?: boolean;
  label?: string;
  searchType?: 'name' | 'phone';
  searchByNameAction?: any;
  searchByPhoneAction?: any;
  template?: 'name' | 'phone' | 'nameWithPhone' | 'compact' | 'detailed';
  debounceDelay?: number;
  error?: string;
  list?: any[]; // For dropdown mode
  optionLabel?: string;
  optionValue?: string;
  maxLength?: number;
  t?: any;
  dense?: boolean;
}
 
const CUSTOMER_TEMPLATES = {
  name: (item: any) => (
    <Text style={styles.nameText}>{item.customer_name}</Text>
  ),
  phone: (item: any) => (
    <Text style={styles.phoneText}>{item.phone_no || ''}</Text>
  ),
  nameWithPhone: (item: any) => (
    <View style={styles.templateContainer}>
      <Text style={styles.nameText}>{item.customer_name}</Text>
      <Text style={styles.subText}>{item.phone_no || ''}</Text>
    </View>
  ),
  compact: (item: any) => (
    <Text style={styles.nameText}>
      {item.customer_name}
      {item.phone_no ? ` (${item.phone_no})` : ''}
    </Text>
  ),
  detailed: (item: any) => (
    <View style={styles.templateContainer}>
      <Text style={styles.nameText}>{item.customer_name}</Text>
      <Text style={styles.subText}>{item.phone_no || ''}</Text>
      {item.email && <Text style={styles.smallText}>{item.email}</Text>}
    </View>
  ),
};
 
const CommonCustomerSearch: React.FC<CommonCustomerSearchProps> = (props) => {
  const {
    mode = 'autocomplete',
    value,
    onSelect,
    onChange,
    placeholder = 'Search customer...',
    disabled = false,
    label,
    searchType = 'name',
    searchByNameAction,
    searchByPhoneAction,
    template = 'nameWithPhone',
    debounceDelay = 500,
    error,
    list = [],
    optionLabel = 'customer_name',
    optionValue,
    maxLength,
    t,
    dense = false,
  } = props;
 
  const [inputValue, setInputValue] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const isSelectedRef = useRef(false);
 
  const { suggestions, loading, handleSearch, clearSearch } = useCustomerSearch({
    searchType,
    debounceDelay,
    searchByNameAction,
    searchByPhoneAction,
  });
 
  // Keep input in sync with value prop
  useEffect(() => {
    if (typeof value === 'string') {
      setInputValue(value);
    } else if (value && typeof value === 'object') {
      const displayVal = value.customer_name || value.phone_no || '';
      setInputValue(displayVal);
    } else if (!value) {
      setInputValue('');
    }
  }, [value]);
 
  // Handle modal visibility based on search results
  useEffect(() => {
    if (mode === 'autocomplete') {
      if (inputValue.length >= MIN_SEARCH_LENGTH && (suggestions.length > 0 || loading) && !isSelectedRef.current) {
        setModalVisible(true);
      } else if (inputValue.length < MIN_SEARCH_LENGTH || isSelectedRef.current) {
        setModalVisible(false);
      }
    }
  }, [suggestions.length, loading, inputValue, mode]);
 
  if (mode === 'dropdown') {
    return (
      <CustomDropdown
        label={label}
        placeholder={placeholder}
        options={list}
        value={value}
        onSelect={(val) => {
          onSelect?.(val);
          onChange?.(val);
        }}
        searchable={true}
        loading={loading}
        disabled={disabled}
        error={error}
        optionLabel={optionLabel}
        optionValue={optionValue}
        dense={dense}
      />
    );
  }
 
  const handleInputChange = (text: string) => {
    setInputValue(text);
    onChange?.(text);
    isSelectedRef.current = false;
 
    if (text.length >= MIN_SEARCH_LENGTH) {
      handleSearch(text);
    } else {
      clearSearch();
    }
  };
 
  const handleSelect = useCallback((item: any) => {
    isSelectedRef.current = true;
    const displayVal = item.customer_name || item.phone_no || '';
    setInputValue(displayVal);
    onSelect?.(item);
    setModalVisible(false);
    clearSearch();
    Keyboard.dismiss();
  }, [onSelect, clearSearch]);
 
  const handleClear = () => {
    setInputValue('');
    onChange?.('');
    onSelect?.(null);
    clearSearch();
    isSelectedRef.current = false;
    setModalVisible(false);
  };
 
  const renderItem: ListRenderItem<any> = useCallback(({ item, index }) => (
    <View>
      <Pressable
        style={({ pressed }) => [
          styles.optionItem,
          pressed && { backgroundColor: '#F1F5F9' }
        ]}
        onPress={() => handleSelect(item)}
      >
        {CUSTOMER_TEMPLATES[template] ? CUSTOMER_TEMPLATES[template](item) : CUSTOMER_TEMPLATES.name(item)}
      </Pressable>
      {index < suggestions.length - 1 && <Divider style={styles.divider} />}
    </View>
  ), [template, suggestions.length, handleSelect]);
 
  const keyExtractor = useCallback((item: any, index: number) =>
    item.customer_id?.toString() || index.toString(), []);
 
  const ListEmptyComponent = useMemo(() => {
    if (loading) return null;
    return (
      <View style={styles.emptyContainer}>
        <MaterialCommunityIcons name="account-search-outline" size={32} color="#94A3B8" />
        <Text style={styles.emptyText}>{t?.no_customer_found || 'No customers found'}</Text>
      </View>
    );
  }, [loading, t]);
 
  const ListHeaderComponent = useMemo(() => {
    if (!loading) return null;
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color={theme.colors.primary} />
        <Text style={styles.loadingText}>{t?.searching || 'Searching...'}</Text>
      </View>
    );
  }, [loading, t]);
 
  const commonLang = useSelector(currentScreenLangData('common')) || {} as any;
  const salesLang = useSelector(currentScreenLangData('sales')) || {} as any;
  const selectCustomerTitle = t?.select_customer || salesLang?.select_customer || commonLang?.select_customer || 'Select Customer';

  return (
    <View style={styles.container}>
      <TextInput
        label={label}
        value={inputValue}
        onChangeText={handleInputChange}
        placeholder={placeholder}
        disabled={disabled}
        mode="outlined"
        error={!!error}
        maxLength={maxLength}
        dense={dense}
        style={dense ? [commonStyles.input, { height: 38, marginBottom: 4 }] : commonStyles.input}
        outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
        right={
          loading ? (
            <TextInput.Icon icon={() => <ActivityIndicator size="small" color={theme.colors.primary} />} />
          ) : inputValue.length > 0 ? (
            <TextInput.Icon
              icon="close-circle"
              onPress={handleClear}
            />
          ) : null
        }
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <BottomModal
        visible={modalVisible}
        onHide={() => setModalVisible(false)}
        title={selectCustomerTitle}
        showFooter={false}
      >
        <FlatList
          data={suggestions}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          style={styles.flatList}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          scrollEnabled={false}
          ListEmptyComponent={ListEmptyComponent}
          ListHeaderComponent={ListHeaderComponent}
        />
      </BottomModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    position: 'relative',
  },
  templateContainer: {
    paddingVertical: 2,
  },
  nameText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  phoneText: {
    fontSize: 14,
    color: '#475569',
  },
  subText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  smallText: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  flatList: {
    maxHeight: 400,
  },
  listContent: {
    paddingVertical: 4,
  },
  optionItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  divider: {
    backgroundColor: '#F1F5F9',
    height: 1,
  },
  emptyContainer: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 15,
    color: '#94A3B8',
    marginTop: 8,
    fontWeight: '500',
  },
  loadingContainer: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: theme.colors.primary,
    fontWeight: '500',
  },
  errorText: {
    color: theme.colors.error,
    fontSize: 12,
    marginTop: 4,
    marginBottom: 8,
    marginLeft: 4,
  },
});

export default CommonCustomerSearch;
