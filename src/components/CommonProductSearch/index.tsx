import React from 'react';
import { View, Keyboard } from 'react-native';
import ProductSearchInput from './ProductSearchInput';
import ProductVariantBottomSheet from './ProductVariantBottomSheet';
import CameraScannerModal from './CameraScannerModal';
import { useProductSearch } from '../../hooks/useProductSearch';
import { styles } from './styles';

interface CommonProductSearchProps {
  storeId: string | number | null;
  onSelect: (item: any) => void;
  onPlusPress?: () => void;
  disabled?: boolean;
  showAddButton?: boolean;
  t?: any;
}
 
const CommonProductSearch: React.FC<CommonProductSearchProps> = ({
  storeId,
  onSelect,
  onPlusPress,
  disabled,
  showAddButton = true,
  t,
}) => {
  const {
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
  } = useProductSearch({ storeId, onSelect });
 
  const handleManualScanSubmit = () => {
    Keyboard.dismiss();
    handleSKUScan();
  };
 
  const handleCameraScan = (data: string) => {
    setCameraVisible(false);
    handleSKUScan(data);
  };
 
  return (
    <View style={styles.container}>
      <ProductSearchInput
        inputRef={inputRef}
        value={query}
        onChangeText={handleSearch}
        onSubmitEditing={handleManualScanSubmit}
        onClear={clearSearch}
        onCameraPress={() => setCameraVisible(true)}
        onPlusPress={onPlusPress}
        loading={loading}
        disabled={disabled}
        showAddButton={showAddButton}
        t={t}
      />

      <ProductVariantBottomSheet
        visible={showVariantSheet}
        onClose={() => setShowVariantSheet(false)}
        variants={variantOptions}
        onSelect={handleSelectProduct}
        t={t}
      />

      <CameraScannerModal
        visible={cameraVisible}
        onClose={() => setCameraVisible(false)}
        onScan={handleCameraScan}
      />
    </View>
  );
};

export default CommonProductSearch;
