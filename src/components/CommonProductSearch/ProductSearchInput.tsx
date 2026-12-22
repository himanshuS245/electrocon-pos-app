import React from 'react';
import { View, TouchableOpacity, ActivityIndicator } from 'react-native';
import { TextInput } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import { styles } from './styles';
import { inventoryStyles as commonStyles } from '@styles/inventory-styles';
import { userTheme, currentScreenLangData } from '@/src/store';
import { useSelector } from 'react-redux';

interface ProductSearchInputProps {
  value: string;
  onChangeText: (text: string) => void;
  onSubmitEditing: () => void;
  onClear: () => void;
  onCameraPress: () => void;
  onPlusPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  inputRef?: any;
  showAddButton?: boolean;
  t?: any;
}

const ProductSearchInput: React.FC<ProductSearchInputProps> = ({
  value,
  onChangeText,
  onSubmitEditing,
  onClear,
  onCameraPress,
  onPlusPress,
  loading,
  disabled,
  inputRef,
  showAddButton,
  t,
}) => {
  const selectedTheme = useSelector(userTheme);
  const commonLang = useSelector(currentScreenLangData('common')) || {} as any;
  const salesLang = useSelector(currentScreenLangData('sales')) || {} as any;
  const searchPlaceholder = t?.search_or_scan_product || salesLang?.search_or_scan_product || commonLang?.search_or_scan_product || "Search or Scan Product...";

  return (
    <View style={styles.inputContainer}>
      <View style={styles.inputWrapper}>
        <TextInput
          ref={inputRef}
          mode="outlined"
          placeholder={searchPlaceholder}
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmitEditing}
          disabled={disabled}
          outlineStyle={{ borderRadius: 10 }}
          dense
          multiline={false}
          numberOfLines={1}
          style={[styles.input, { marginBottom: 0 }]}
          contentStyle={{ fontSize: 14, paddingLeft: 0, paddingRight: 0 }}
          left={
            <TextInput.Icon
              icon="barcode-scan"
              size={18}
              onPress={onCameraPress}
              color={selectedTheme.primary}
            />
          }
          right={
            loading ? (
              <TextInput.Icon icon={() => <ActivityIndicator size="small" color={selectedTheme.primary} />} />
            ) : value.length > 0 ? (
              <TextInput.Icon icon="close-circle" size={18} onPress={onClear} />
            ) : null
          }
        />
      </View>
      {onPlusPress && showAddButton && (
        <TouchableOpacity
          onPress={onPlusPress}
          disabled={disabled}
          style={[
            styles.addButton,
            { backgroundColor: disabled ? '#CBD5E1' : selectedTheme.primary }
          ]}
        >
          <MaterialCommunityIcons
            name="plus"
            size={18}
            color="#fff"
          />
          <Text style={styles.addButtonText}>{t?.add_item || 'Add Items'}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default ProductSearchInput;
