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
  ScrollView,
} from 'react-native';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@theme';
import { CommonStyles } from '@/src/styles/common-styles';
import { useSelector } from 'react-redux';
import { currentScreenLangData, userTheme } from '../store';

interface Option {
  label: string;
  value: any;
}

interface CustomMultiSelectProps {
  label?: string;
  placeholder?: string;
  options: any[];
  value: any[];
  onSelect: (value: any[]) => void;
  optionLabel?: string;
  optionValue?: string;
  containerStyle?: any;
  searchable?: boolean;
  onSearch?: (query: string) => void;
  loading?: boolean;
  disabled?: boolean;
  showClear?: boolean;
  error?: string;
  maxSelections?: number;
  dense?: boolean;
  style?: any;
}

const CustomMultiSelect: React.FC<CustomMultiSelectProps> = ({
  label,
  placeholder = 'Select options',
  options,
  value = [],
  onSelect,
  optionLabel,
  optionValue,
  containerStyle,
  searchable = false,
  onSearch,
  loading = false,
  disabled = false,
  showClear = false,
  error = "",
  maxSelections,
  dense = false,
  style,
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [searchText, setSearchText] = useState('');
  const selectedTheme = useSelector(userTheme);
  const normalizedOptions: Option[] = (options || []).map((opt: any) => ({
    label: optionLabel ? String(opt?.[optionLabel] ?? '') : opt?.label,
    value: optionValue ? opt?.[optionValue] : opt?.value,
  }));
  const c = useSelector(currentScreenLangData('common'))
  const selectedOptions = normalizedOptions.filter((opt) => value.includes(opt.value));

  const toggleSelect = (val: any) => {
    let newValue;
    if (value.includes(val)) {
      newValue = value.filter((v) => v !== val);
    } else {
      if (maxSelections && value.length >= maxSelections) return;
      newValue = [...value, val];
    }
    onSelect(newValue);
  };

  const handleClear = () => {
    onSelect([]);
  };

  const handleClose = () => {
    setSearchText('');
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
      {label && <Text style={[styles.label, dense && { fontSize: 11, marginBottom: 2, marginTop: 0 }]}>{label}</Text>}
      <TouchableOpacity
        style={[
          styles.dropdownButton,
          disabled && styles.disabledButton,
          dense && { height: 38, minHeight: 38, paddingHorizontal: 8, paddingVertical: 0 },
          style,
        ]}
        onPress={() => !disabled && setModalVisible(true)}
        disabled={disabled}
      >
        <View style={styles.selectedContent}>
          {selectedOptions.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
              {selectedOptions.map((opt, idx) => (
                <View key={idx} style={[styles.chip, { backgroundColor: selectedTheme.primary }]}>
                  <Text style={styles.chipText}>{opt.label}</Text>
                  <TouchableOpacity onPress={() => toggleSelect(opt.value)} style={styles.chipRemove}>
                    <MaterialCommunityIcons name="close" size={14} color="#fff" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.placeholder}>{placeholder}</Text>
          )}
        </View>
        <View style={styles.iconContainer}>
          {showClear && value.length > 0 && (
            <TouchableOpacity onPress={handleClear} style={styles.clearButton}>
              <MaterialCommunityIcons name="close-circle" size={20} color="#9CA3AF" />
            </TouchableOpacity>
          )}
          <MaterialCommunityIcons
            name="chevron-down"
            size={20}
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
        <Pressable style={styles.modalOverlay} onPress={handleClose}>
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{placeholder}</Text>
              <TouchableOpacity onPress={handleClose}>
                <MaterialCommunityIcons name="close" size={24} color={theme.colors.onSurface} />
              </TouchableOpacity>
            </View>

            {searchable && (
              <View style={styles.searchContainer}>
                <MaterialCommunityIcons name="magnify" size={20} color="#9CA3AF" />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search..."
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
              keyExtractor={(item, index) => `${item.value}-${index}`}
              renderItem={({ item }) => {
                const isSelected = value.includes(item.value);
                return (
                  <TouchableOpacity
                    style={[
                      styles.optionItem,
                      isSelected && styles.selectedOptionItem,
                    ]}
                    onPress={() => toggleSelect(item.value)}
                  >
                    <View style={styles.optionContent}>
                      <MaterialCommunityIcons
                        name={isSelected ? "checkbox-marked" : "checkbox-blank-outline"}
                        size={22}
                        color={isSelected ? selectedTheme.primary : theme.colors.outline}
                      />
                      <Text
                        style={[
                          styles.optionText,
                          isSelected && [styles.selectedOptionText, { color: selectedTheme.primary }],
                        ]}
                      >
                        {item.label}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              }}
            />

            <TouchableOpacity
              style={[styles.doneButton, { backgroundColor: selectedTheme.primary }]}
              onPress={handleClose}
            >
              <Text style={styles.doneButtonText}>{c.submit}</Text>
            </TouchableOpacity>
          </View>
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
    fontSize: 11,
    marginTop: 10,
    color: theme.colors.secondary,
    marginBottom: theme.spacing.xs,
    fontWeight: '600',
  },
  dropdownButton: {
    ...CommonStyles.rowSpaceBetween,
    padding: theme.spacing.m,
    backgroundColor: theme.colors.background,
    borderRadius: theme.roundness,
    borderWidth: 1,
    borderColor: theme.colors.outline,
    minHeight: 32,
    paddingVertical: 2, paddingHorizontal: 8
  },
  selectedContent: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chipScroll: {
    flex: 1,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 6,
    marginVertical: 2,
  },
  chipText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  chipRemove: {
    marginLeft: 4,
  },
  disabledButton: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
    opacity: 0.8,
  },
  placeholder: {
    color: '#9E9E9E',
    fontSize: 14,
  },
  iconContainer: {
    ...CommonStyles.rowAlignCenter,
    paddingLeft: 8,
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
    maxHeight: '70%',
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
    paddingVertical: theme.spacing.m,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surface,
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectedOptionItem: {
    backgroundColor: 'rgba(27, 160, 155, 0.05)',
  },
  optionText: {
    fontSize: 16,
    color: theme.colors.onSurface,
    marginLeft: 12,
  },
  selectedOptionText: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  doneButton: {
    marginTop: theme.spacing.m,
    padding: theme.spacing.m,
    borderRadius: theme.roundness,
    alignItems: 'center',
  },
  doneButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: 12,
    marginTop: 4,
  },
});

export default CustomMultiSelect;
