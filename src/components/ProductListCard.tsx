import React from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { Surface, ActivityIndicator } from 'react-native-paper';
import { theme } from '@theme';
import { Utils } from '../services';

interface ProductItemProps {
  rank?: number;
  name: string;
  category?: string;
  company?: string;
  quantity: string | number;
  uom: string;
  subText?: string;
  limit?: string | number;
}

const ProductItem: React.FC<ProductItemProps> = ({
  rank,
  name,
  category,
  company,
  quantity,
  uom,
  subText,
  limit,
}) => (
  <View style={styles.productContainer}>
    <View style={styles.leftSection}>
      {rank !== undefined && (
        <View style={[styles.rankBadge, styles[`rank${Math.min(rank, 3)}` as 'rank1' | 'rank2' | 'rank3'] || {}]}>
          <Text style={styles.rankText}>{rank}</Text>
        </View>
      )}
      <View style={styles.details}>
        <Text style={styles.productName} numberOfLines={2}>{name}</Text>
        <View style={styles.metaRow}>
          {category && <Text style={styles.metaText}>{category}</Text>}
          {category && company && <Text style={styles.metaSeparator}>•</Text>}
          {company && <Text style={styles.metaText}>{company}</Text>}
        </View>
        {subText && <Text style={styles.subText}>{subText}</Text>}
      </View>
    </View>
    <View style={styles.rightSection}>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[styles.quantityText, limit !== undefined && { color: theme.colors.error }]}>
          {Utils.QUANTITY_DECIMAL(quantity)}
        </Text>
        <Text style={styles.uomText}>{uom}</Text>
        {limit !== undefined && (
          <Text style={styles.limitText}>Limit: {Utils.QUANTITY_DECIMAL(limit)}</Text>
        )}
      </View>
    </View>
  </View>
);

interface ProductListCardProps {
  title: string;
  data: any[];
  isLoading: boolean;
  type: 'sales' | 'purchase' | 'stock';
  emptyMessage?: string;
}

const ProductListCard: React.FC<ProductListCardProps> = ({ title, data, isLoading, type, emptyMessage = 'No records found' }) => {
  return (
    <Surface style={styles.card} elevation={1}>
      <Text style={styles.title} variant="subtitle">{title}</Text>
      <View style={styles.divider} />

      {isLoading ? (
        <ActivityIndicator style={styles.loader} color={theme.colors.primary} />
      ) : data.length === 0 ? (
        <Text style={styles.emptyText}>{emptyMessage}</Text>
      ) : (
        data.map((item, index) => (
          <ProductItem
            key={index}
            rank={type !== 'stock' ? index + 1 : undefined}
            name={item.product_variant_name || item.variant_name}
            category={item.category_name}
            company={item.company_name || item.store_name}
            quantity={item.total_quantity}
            uom={item.base_uom_code || item.uom_code}
            subText={type === 'purchase' ? item.vendors : undefined}
            limit={type === 'stock' ? item.low_stock_limit : undefined}
          />
        ))
      )}
    </Surface>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.roundness,
    padding: theme.spacing.m,
    marginVertical: theme.spacing.s,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginBottom: theme.spacing.s,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.outline,
    marginBottom: theme.spacing.m,
  },
  loader: {
    marginVertical: theme.spacing.l,
  },
  emptyText: {
    textAlign: 'center',
    color: '#9E9E9E',
    marginVertical: theme.spacing.m,
  },
  productContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.s,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surface,
  },
  leftSection: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  rankBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.s,
  },
  rank1: { backgroundColor: '#FFD700' },
  rank2: { backgroundColor: '#C0C0C0' },
  rank3: { backgroundColor: '#CD7F32' },
  rankText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFF',
  },
  details: {
    flex: 1,
  },
  productName: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.onSurface,
  },
  metaRow: {
    flexDirection: 'row',
    marginTop: 2,
  },
  metaText: {
    fontSize: 11,
    color: '#666',
  },
  metaSeparator: {
    fontSize: 11,
    color: '#999',
    marginHorizontal: 4,
  },
  subText: {
    fontSize: 11,
    color: theme.colors.primary,
    marginTop: 2,
  },
  rightSection: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.xs,
    // marginLeft: theme.spacing.s,
  },
  quantityText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: theme.colors.secondary,
  },
  uomText: {
    fontSize: 10,
    color: '#888',
    fontWeight: '500',
  },
  limitText: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
  },
});

export default ProductListCard;
