import React, { useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { Utils } from '@constants/utils';
import { theme } from '@theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Surface } from 'react-native-paper';

interface SelectableItemCardsProps {
  items: any[];
  selectedItems: any[];
  onSelectionChange: (newSelected: any[]) => void;
  dataKey?: string;
  getItemKey?: (item: any) => any;
  isItemSelectable?: (item: any) => boolean;
  getDisplay?: (item: any) => { title: string; gstRate: any; uom: string; vendor: string; price: any; isIncludeGst?: boolean };
  formatPrice?: (price: any) => string;
  quantityKey?: string;
  showPriceQty?: boolean;
  showGst?: boolean;
  scrollEnabled?: boolean;
}

const SelectableItemCards: React.FC<SelectableItemCardsProps> = ({
  items = [],
  selectedItems = [],
  onSelectionChange,
  dataKey = 'variant_id',
  getItemKey,
  isItemSelectable,
  getDisplay,
  formatPrice,
  quantityKey = 'quantity',
  showPriceQty = false,
  showGst = false,
  scrollEnabled = true,
}) => {
  const getKey = (item: any) => (getItemKey ? getItemKey(item) : item?.[dataKey]);

  const selectedMap = useMemo(() => {
    const map = new Map();
    (selectedItems || []).forEach((it) => {
      const k = getKey(it);
      if (k !== undefined && k !== null) {
        map.set(k, true);
      }
    });
    return map;
  }, [selectedItems, dataKey, getItemKey]);

  const defaultGetDisplay = (item: any) => {
    const title = item.product_variant_name || item.product_name || item.item_name || item.name || '';
    const uom = item.uom_code || item.uom || '';
    const gstRate = item.gst_rate ?? item.igst_rate ?? '';
    const vendor = item.vendor_name || item.vendor || item.vendor_company || '';
    const price = item.price ?? item.purchase_price ?? item.po_price ?? item.selling_price ?? '';
    const isIncludeGst = item.is_include_gst == 1;
    return { title, gstRate, uom, vendor, price, isIncludeGst };
  };

  const handleToggle = (item: any) => {
    const key = getKey(item);
    const selectable = typeof isItemSelectable === 'function' ? !!isItemSelectable(item) : true;
    if (!selectable) return;

    const isSelected = selectedMap.get(key);
    let next;
    if (isSelected) {
      next = (selectedItems || []).filter((x) => getKey(x) !== key);
    } else {
      next = [...(selectedItems || []), item];
    }
    onSelectionChange?.(next);
  };

  const renderItem = ({ item, index }: { item: any; index: number }) => {
    const selected = !!selectedMap.get(getKey(item));
    const selectable = typeof isItemSelectable === 'function' ? !!isItemSelectable(item) : true;
    const { title, gstRate, uom, vendor, price, isIncludeGst } = (getDisplay || defaultGetDisplay)(item);

    const qty = Utils.QUANTITY_DECIMAL(item?.[quantityKey]);
    const formattedPrice = typeof formatPrice === 'function' ? formatPrice(price) : Utils.RupeesDisplay(price);

    return (
      <Surface
        elevation={selected ? 2 : 1}
        style={[
          styles.card,
          selected && styles.selectedCard,
          !selectable && styles.disabledCard,
        ]}
      >
        <TouchableOpacity
          onPress={() => handleToggle(item)}
          disabled={!selectable}
          activeOpacity={0.7}
          style={styles.cardContent}
        >
          <View style={styles.headerRow}>
            <Text style={[styles.title, selected && styles.selectedText]} numberOfLines={2}>
              {title}
            </Text>
            <View style={styles.badgeContainer}>
              {gstRate !== '' && (
                <View style={styles.gstBadge}>
                  <Text style={styles.badgeText}>{Number(gstRate).toFixed(2)}%</Text>
                </View>
              )}
              {uom !== '' && (
                <View style={styles.uomBadge}>
                  <Text style={styles.badgeText}>{uom}</Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.vendor} numberOfLines={1}>
              {vendor}
            </Text>
            <Text style={styles.price}>
              {showPriceQty ? (
                <>
                  {formattedPrice}
                  {formattedPrice && qty !== undefined ? ' | ' : ''}
                  {qty !== undefined ? `${qty}` : ''}
                </>
              ) : (
                formattedPrice !== '₹0.00' ? formattedPrice : ''
              )}
            </Text>
          </View>

          {showGst && (
            <Text style={styles.gstNote}>
              *{isIncludeGst ? 'GST Incl' : 'GST Excl'}
            </Text>
          )}

          {selected && (
            <View style={styles.checkIcon}>
              <MaterialCommunityIcons name="check-circle" size={20} color={theme.colors.primary} />
            </View>
          )}
        </TouchableOpacity>
      </Surface>
    );
  };

  return (
    <FlatList
      data={items}
      renderItem={renderItem}
      keyExtractor={(item, index) => `${item?.[dataKey] || 'item'}-${index}`}
      contentContainerStyle={styles.listContainer}
      showsVerticalScrollIndicator={false}
      numColumns={1}
      scrollEnabled={scrollEnabled}
    />
  );
};

const styles = StyleSheet.create({
  listContainer: {
    padding: theme.spacing.s,
  },
  card: {
    marginBottom: theme.spacing.m,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  selectedCard: {
    borderColor: theme.colors.primary,
    backgroundColor: '#F0FDFA',
  },
  disabledCard: {
    opacity: 0.5,
    backgroundColor: '#F8FAFC',
  },
  cardContent: {
    padding: theme.spacing.m,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    flex: 1,
    marginRight: 8,
  },
  selectedText: {
    color: theme.colors.primary,
  },
  badgeContainer: {
    flexDirection: 'row',
    gap: 4,
  },
  gstBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  uomBadge: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#475569',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  vendor: {
    fontSize: 13,
    color: '#64748B',
    flex: 1,
    marginRight: 10,
  },
  price: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  gstNote: {
    fontSize: 10,
    color: '#94A3B8',
    textAlign: 'right',
    marginTop: 4,
  },
  checkIcon: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#fff',
    borderRadius: 10,
  },
});

export default SelectableItemCards;
