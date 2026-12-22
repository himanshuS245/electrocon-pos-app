import React from 'react';
import { View, FlatList } from 'react-native';
import { useSelector } from 'react-redux';
import { AppText as Text } from '../AppText';
import BottomModal from '../BottomModal';
import ProductSuggestionItem from './ProductSuggestionItem';
import { styles } from './styles';
import { Divider } from 'react-native-paper';
import { currentScreenLangData } from '@/src/store';

interface ProductVariantBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  variants: any[];
  onSelect: (item: any) => void;
  title?: string;
  t?: any;
}

const ProductVariantBottomSheet: React.FC<ProductVariantBottomSheetProps> = ({
  visible,
  onClose,
  variants,
  onSelect,
  title,
  t: propsT,
}) => {
  const salesLang = useSelector(currentScreenLangData('sales')) || {} as any;
  const commonLang = useSelector(currentScreenLangData('common')) || {} as any;
  const sheetTitle = title || propsT?.select_variant || salesLang?.select_variant || commonLang?.select_variant || "Select Variant";
  const sheetSubtitle = propsT?.multiple_variants_found || salesLang?.multiple_variants_found || commonLang?.multiple_variants_found || "Multiple variants found. Please select one.";

  return (
    <BottomModal
      visible={visible}
      onHide={onClose}
      title={sheetTitle}
      showFooter={false}
    >
      <View style={styles.variantList}>
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>{sheetTitle}</Text>
          <Text style={styles.sheetSubtitle}>{sheetSubtitle}</Text>
        </View>
        <FlatList
          data={variants}
          renderItem={({ item, index }) => (
            <View>
              <ProductSuggestionItem
                item={item}
                onPress={() => onSelect(item)}
              />
              {index < variants.length - 1 && <Divider style={styles.divider} />}
            </View>
          )}
          keyExtractor={(item, index) => `${item.variant_id || ''}-${item.store_stock_id || ''}-${index}`}
          scrollEnabled={false} // BottomModal might have its own scroll or we wrap it
        />
      </View>
    </BottomModal>
  );
};

export default ProductVariantBottomSheet;
