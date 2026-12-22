import React, { useState } from 'react';
import {
  View,
  Modal,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Pressable,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@theme';
import { CommonStyles } from '@/src/styles/common-styles';
import { useSelector } from 'react-redux';
import { currentScreenLangData } from '../store';

interface Option {
  label: string;
  value: any;
}

interface CustomDropdownProps {
  label?: string;
  placeholder?: string;
  options?: Option[] | any[];
  data?: Option[] | any[];
  value?: any;
  selectedValue?: any;
  onSelect?: (value: any) => void;
  onChange?: (value: any) => void;
  optionLabel?: string;
  optionValue?: string;
  labelField?: string;
  valueField?: string;
  labelKey?: string;
  valueKey?: string;
  containerStyle?: any;
  searchable?: boolean;
  onSearch?: (query: string) => void;
  loading?: boolean;
  disabled?: boolean;
  showClear?: boolean;
  error?: string;
  renderItem?: (item: Option) => React.ReactNode;
  clearValue?: any;
  dense?: boolean;
  style?: any;
}

const CustomDropdown: React.FC<CustomDropdownProps> = ({
  label,
  placeholder,
  options,
  data,
  value,
  selectedValue,
  onSelect,
  onChange,
  optionLabel,
  optionValue,
  labelField,
  valueField,
  labelKey,
  valueKey,
  containerStyle,
  searchable = false,
  onSearch,
  loading = false,
  disabled = false,
  showClear = false,
  renderItem,
  error = "",
  clearValue = null,
  dense = false,
  style,
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [searchText, setSearchText] = useState('');
  const c: any = useSelector(currentScreenLangData('common')) || {};
  const finalPlaceholder = placeholder || c?.select_an_option || 'Select an option';

  const actualValue = value !== undefined ? value : selectedValue;
  const rawOptions = options || data || [];
  const lblKey = optionLabel || labelField || labelKey;
  const valKey = optionValue || valueField || valueKey;

  const normalizedOptions: Option[] = (rawOptions || []).map((opt: any) => {
    const optLabel = lblKey ? String(opt?.[lblKey] ?? '') : (opt?.label !== undefined ? String(opt.label) : String(opt?.name || opt?.title || opt));
    const optValue = valKey ? opt?.[valKey] : (opt?.value !== undefined ? opt?.value : opt?.id || opt);
    return typeof opt === 'object' && opt !== null ? { ...opt, label: optLabel, value: optValue } : { label: optLabel, value: optValue };
  });

  const selectedOption = normalizedOptions.find((opt) => {
    if (typeof opt.value === 'object' && opt.value !== null && typeof actualValue === 'object' && actualValue !== null) {
      const idKey = optionValue || 'customer_id' || 'vendor_id' || 'id'; // Simplified check
      // For objects, try to compare by ID if possible
      const optId = opt.value.customer_id || opt.value.vendor_id || opt.value.id || opt.value.po_id || opt.value.so_id;
      const valId = actualValue.customer_id || actualValue.vendor_id || actualValue.id || actualValue.po_id || actualValue.so_id;
      if (optId !== undefined && valId !== undefined) return optId === valId;
    }
    if (actualValue === null || actualValue === undefined || actualValue === '') return false;
    return opt.value === actualValue || String(opt.value) === String(actualValue);
  });

  const handleSelect = (val: any) => {
    onSelect?.(val);
    onChange?.(val);
    setSearchText('');
    if (onSearch) {
      onSearch('');
    }
    setModalVisible(false);
  };

  const handleClear = () => {
    onSelect?.(clearValue);
    onChange?.(clearValue);
    if (onSearch) {
      onSearch('');
    }
  };

  const handleClose = () => {
    setSearchText('');
    if (onSearch) {
      onSearch('');
    }
    setModalVisible(false);
  };

  const filteredOptions = searchable && !onSearch
    ? normalizedOptions?.filter((opt) => opt?.label?.toLowerCase()?.includes(searchText?.toLowerCase()))
    : normalizedOptions;

  const handleSearchChange = (text: string) => {
    setSearchText(text);
    if (onSearch) {
      onSearch(text);
    }
  };

  return (
    <View style={[styles.container, dense && { marginVertical: 0 }, containerStyle]}>
      {label && <Text style={[styles.label, dense && { fontSize: 11, marginBottom: 2 }]}>{label}</Text>}
      <TouchableOpacity
        style={[
          styles.dropdownButton,
          disabled && styles.disabledButton,
          dense && { height: 38, paddingHorizontal: 10, borderRadius: 10, borderColor: '#E2E8F0' },
          style
        ]}
        onPress={() => !disabled && setModalVisible(true)}
        disabled={disabled}
      >
        <Text
          style={[
            styles.selectedText,
            !selectedOption && styles.placeholder,
            dense && { fontSize: 13 }
          ]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {selectedOption ? selectedOption.label : finalPlaceholder}
        </Text>
        <View style={styles.iconContainer}>
          {showClear && value && (
            <TouchableOpacity onPress={handleClear} style={styles.clearButton}>
              <MaterialCommunityIcons name="close-circle" size={dense ? 18 : 20} color="#9CA3AF" />
            </TouchableOpacity>
          )}
          <MaterialCommunityIcons
            name="chevron-down"
            size={dense ? 18 : 20}
            color={theme.colors.secondary}
          />
        </View>
      </TouchableOpacity>
      {error && <Text style={styles.errorText}>{error}</Text>}

      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={handleClose}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={handleClose}
        >
          <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{label || finalPlaceholder}</Text>
              <TouchableOpacity onPress={handleClose}>
                <MaterialCommunityIcons name="close" size={24} color={theme.colors.onSurface} />
              </TouchableOpacity>
            </View>

            {searchable && (
              <View style={styles.searchContainer}>
                <MaterialCommunityIcons name="magnify" size={20} color="#9CA3AF" />
                <TextInput
                  style={styles.searchInput}
                  placeholder={c.search}
                  placeholderTextColor="#9CA3AF"
                  value={searchText}
                  onChangeText={handleSearchChange}
                />
                {loading && <ActivityIndicator size="small" color={theme.colors.primary} style={{ marginLeft: 8 }} />}
              </View>
            )}

            <FlatList
              data={filteredOptions}
              keyboardShouldPersistTaps="handled"
              keyExtractor={(item, index) => {
                const baseKey = (typeof item.value === 'object' && item.value !== null)
                  ? (item.value.po_id || item.value.so_id || item.value.customer_id || item.value.vendor_id || item.value.id || item.value.notification_id || index).toString()
                  : (item.value?.toString() ?? `dropdown-item-${index}`);
                return `${baseKey}-${index}`;
              }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.optionItem,
                    item.value === value && styles.selectedOptionItem,
                  ]}
                  onPress={() => handleSelect(item.value)}
                >
                  {renderItem ? (
                    renderItem(item)
                  ) : (
                    <Text
                      style={[
                        styles.optionText,
                        item.value === value && styles.selectedOptionText,
                      ]}
                    >
                      {item.label}
                    </Text>
                  )}
                  {item.value === value && (
                    <MaterialCommunityIcons name="check" size={20} color={theme.colors.primary} />
                  )}
                </TouchableOpacity>
              )}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: theme.spacing.s,
  },
  label: {
    fontSize: 12,
    color: theme.colors.secondary,
    marginBottom: 2,
    fontWeight: '600',
  },
  dropdownButton: {
    ...CommonStyles.rowSpaceBetween,
    paddingVertical: 0,
    paddingHorizontal: 12,
    backgroundColor: theme.colors.background,
    borderRadius: theme.roundness,
    borderWidth: 1,
    borderColor: theme.colors.outline,
    height: 48,
  },
  disabledButton: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
    opacity: 0.8,
  },
  selectedText: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.onSurface,
  },
  placeholder: {
    color: '#9E9E9E',
  },
  iconContainer: {
    ...CommonStyles.rowAlignCenter,
  },
  clearButton: {
    marginRight: 8,
  },
  modalOverlay: {
    ...CommonStyles.modalOverlay,
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    maxHeight: '60%',
    backgroundColor: theme.colors.background,
    borderRadius: theme.roundness,
    padding: theme.spacing.m,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  modalHeader: {
    ...CommonStyles.rowSpaceBetween,
    marginBottom: theme.spacing.s,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.outline,
    paddingBottom: theme.spacing.s,
  },
  searchContainer: {
    ...CommonStyles.rowAlignCenter,
    backgroundColor: theme.colors.surface,
    borderRadius: 8,
    paddingHorizontal: theme.spacing.m,
    marginBottom: theme.spacing.m,
    borderWidth: 1,
    borderColor: theme.colors.outline,
  },
  searchInput: {
    flex: 1,
    height: 40,
    marginLeft: 8,
    color: theme.colors.onSurface,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  optionItem: {
    ...CommonStyles.rowSpaceBetween,
    paddingVertical: theme.spacing.m,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surface,
  },
  selectedOptionItem: {
    backgroundColor: 'rgba(27, 160, 155, 0.05)',
  },
  optionText: {
    fontSize: 16,
    color: theme.colors.onSurface,
  },
  selectedOptionText: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  errorText: {
    color: theme.colors.error,
    fontSize: 12,
    marginTop: 4,
  },
});

export default CustomDropdown;
