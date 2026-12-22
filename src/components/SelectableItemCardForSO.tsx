import React, { useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { Utils } from '@/src/services';
import { theme } from '@theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Surface } from 'react-native-paper';

interface SelectableItemCardForSOProps {
  items: any[];
  selectedItems: any[];
  onSelectionChange: (newSelected: any[]) => void;
  dataKey?: string;
  isItemSelectable?: (item: any) => boolean;
  getDisplay?: (item: any) => {
    title: string;
    gstRate: any;
    uom: string;
    vendor: string;
    unit_price?: any;
    so_number: string;
    available_quantity: any;
    ordered_quantity: any;
  };
  scrollEnabled?: boolean;
}

const SelectableItemCardForSO: React.FC<SelectableItemCardForSOProps> = ({
  items = [],
  selectedItems = [],
  onSelectionChange,
  dataKey = 'so_item_id',
  isItemSelectable,
  getDisplay,
  scrollEnabled = true,
}) => {
  const selectedMap = useMemo(() => {
    const map = new Map();
    (selectedItems || []).forEach((it) => {
      map.set(it?.[dataKey], true);
    });
    return map;
  }, [selectedItems, dataKey]);

  const defaultGetDisplay = (item: any) => {
    const title = item.product_variant_name || item.product_name || item.item_name || item.name || '';
    const uom = item.uom_code || item.uom || '';
    const gstRate = item.gst_rate ?? item.igst_rate ?? '';
    const vendor = item.vendor_name || item.vendor || item.vendor_company || '';
    const unit_price = item.unit_price ?? item.price ?? item.selling_price ?? '';
    const so_number = item.so_number || item.so_no || '';
    const available_quantity = item.available_quantity ?? item.available_qty ?? 0;
    const ordered_quantity = item.ordered_quantity ?? item.quantity ?? 0;

    return {
      title,
      gstRate,
      uom,
      vendor,
      unit_price,
      so_number,
      available_quantity,
      ordered_quantity,
    };
  };

  const handleToggle = (item: any) => {
    const key = item?.[dataKey];
    const selectable = typeof isItemSelectable === 'function' ? !!isItemSelectable(item) : true;
    if (!selectable) return;

    const isSelected = selectedMap.get(key);
    let next;
    if (isSelected) {
      next = (selectedItems || []).filter((x) => x?.[dataKey] !== key);
    } else {
      next = [...(selectedItems || []), item];
    }
    onSelectionChange?.(next);
  };

  const renderItem = ({ item, index }: { item: any; index: number }) => {
    const selected = !!selectedMap.get(item?.[dataKey]);
    const selectable = typeof isItemSelectable === 'function' ? !!isItemSelectable(item) : true;
    const {
      title,
      gstRate,
      uom,
      unit_price,
      so_number,
      available_quantity,
      ordered_quantity,
    } = (getDisplay || defaultGetDisplay)(item);

    const formattedPrice = Utils.RupeesDisplay(unit_price);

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
          <View style={styles.row}>
            <Text style={[styles.title, selected && styles.selectedText]} numberOfLines={2}>
              {title}
            </Text>
            <View style={styles.badgeContainer}>
              {gstRate !== '' && gstRate !== null && gstRate !== undefined && (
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

          <View style={[styles.row, { marginTop: 8 }]}>
            <Text style={styles.soNumber} numberOfLines={1}>
              {so_number}
            </Text>
            <View style={styles.statsContainer}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Avail</Text>
                <Text style={styles.statValue}>{Number(available_quantity)}</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Ord</Text>
                <Text style={styles.statValue}>{Number(ordered_quantity)}</Text>
              </View>
              <Text style={styles.price}>{formattedPrice}</Text>
            </View>
          </View>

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
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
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
  soNumber: {
    fontSize: 13,
    color: '#64748B',
    flex: 1,
    marginRight: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statBox: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 9,
    color: '#94A3B8',
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  price: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  checkIcon: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#fff',
    borderRadius: 10,
  },
});

export default SelectableItemCardForSO;
