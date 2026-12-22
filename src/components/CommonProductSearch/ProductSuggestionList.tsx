import React, { useCallback, useMemo } from 'react';
import { View, FlatList, ActivityIndicator } from 'react-native';
import { AppText as Text } from '../AppText';
import { Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ProductSuggestionItem from './ProductSuggestionItem';
import { styles } from './styles';
import { theme } from '@theme';

interface ProductSuggestionListProps {
  suggestions: any[];
  onSelect: (item: any) => void;
  loading: boolean;
  query: string;
}

const ProductSuggestionList: React.FC<ProductSuggestionListProps> = ({
  suggestions,
  onSelect,
  loading,
  query,
}) => {
  const renderItem = useCallback(({ item, index }: { item: any; index: number }) => (
    <View>
      <ProductSuggestionItem item={item} onPress={() => onSelect(item)} />
      {index < suggestions.length - 1 && <Divider style={styles.divider} />}
    </View>
  ), [suggestions.length, onSelect]);

  const ListEmptyComponent = useMemo(() => {
    if (loading || query.length < 3) return null;
    return (
      <View style={styles.emptyContainer}>
        <MaterialCommunityIcons name="package-variant-closed" size={32} color="#94A3B8" />
        <Text style={styles.emptyText}>No products found</Text>
      </View>
    );
  }, [loading, query]);

  const ListHeaderComponent = useMemo(() => {
    if (!loading) return null;
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Searching products...</Text>
      </View>
    );
  }, [loading]);

  if (!loading && suggestions.length === 0 && query.length < 3) return null;

  return (
    <View style={styles.suggestionsWrapper}>
      <FlatList
        data={suggestions}
        renderItem={renderItem}
        keyExtractor={(item, index) => `${item.variant_id || ''}-${item.store_stock_id || ''}-${index}`}
        ListEmptyComponent={ListEmptyComponent}
        ListHeaderComponent={ListHeaderComponent}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
      />
    </View>
  );
};

export default ProductSuggestionList;
