import React from 'react';
import { View, Image, TouchableOpacity } from 'react-native';
import { AppText as Text } from '../AppText';
// @ts-ignore
import placeholderImage from '@assets/images/favicon.png';
import { Utils } from '@services';
import { styles } from './styles';

interface ProductSuggestionItemProps {
  item: any;
  onPress: () => void;
}

const ProductSuggestionItem: React.FC<ProductSuggestionItemProps> = ({ item, onPress }) => {
  const imageUrl = item.variant_image?.[0]?.path || item.product_image?.[0]?.path;
  const apiBaseURL = process.env.EXPO_PUBLIC_MINIO_BUCKET_PATH;
  return (
    <TouchableOpacity style={styles.suggestionItem} onPress={onPress}>
      <Image
        source={imageUrl ? { uri: `${apiBaseURL}/${imageUrl}` } : placeholderImage}
        style={styles.productImage}
        resizeMode="cover"
      />
      <View style={styles.itemMain}>
        <Text style={styles.productName} numberOfLines={1}>
          {item.product_variant_name || item.product_name}
        </Text>
        <View style={styles.itemDetails}>
          <Text style={styles.skuText}>{item.sku_number}</Text>
          <Text style={styles.priceText}>{Utils.RupeesDisplay(item.selling_price)}</Text>
          <Text style={styles.stockText}>
            Stock: {item.quantity || 0} {item.base_uom_code}
          </Text>
          <Text style={styles.hsnText}>HSN: {item.hsn_code}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default ProductSuggestionItem;
