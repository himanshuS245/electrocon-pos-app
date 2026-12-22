import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { HelperText, TextInput } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect } from 'expo-router';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  AppDispatch,
  currentScreenLangData,
  userTheme,
  fetchCompanies,
  companiesList as selectCompaniesList,
  getAllProductCatPagination,
  product_cats_pagi,
} from '@store';
import CommonDataTable, { CardAction, GridField } from '@components/CommonDataTable';
import PageContainer from '@components/PageContainer';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@/src/components/CustomDropdown';
import SegmentedControl from '@/src/components/SegmentedControl';
import { AppText as Text } from '@/src/components/AppText';
import { CommonStyles } from '@/src/styles/common-styles';
import { GRID_NAMES, DEFAULT_PAGINATION, activeOptions } from '@constants/common-constants';
import { permissionModule, permissionActions } from '@constants/permission-constants';
import usePermission from '@/src/hooks/use-permission';
import { Utils } from '@/src/services';
import { theme } from '@theme';
import { getProductPricePagi, updateProductPrice } from './productPriceChangeService';

const PRICE_REGEX = /^\d+(\.\d{1,2})?$/;
const INITIAL_FILTERS = { searchValue: '', category_id: null, is_active: '2', company_id: null };

// Master > Product Price Change: every product variant with its selling price; pencil edits one card, Bulk Update edits the checked cards
const ProductPriceChangeScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { hasPermission } = usePermission();
  const selectedTheme: any = useSelector(userTheme);
  const t: any = useSelector(currentScreenLangData('product_price_change')) || {};
  const tp: any = useSelector(currentScreenLangData('products')) || {};
  const c: any = useSelector(currentScreenLangData('common')) || {};
  const statusOptions = activeOptions(tp);
  const canEdit = hasPermission(permissionModule.PRODUCT_PRICE_CHANGE, permissionActions.EDIT);

  const categories = useSelector(product_cats_pagi);
  const companies = useSelector(selectCompaniesList) || [];

  const [list, setList] = useState<any[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState(DEFAULT_PAGINATION);
  const [filters, setFilters] = useState<any>(INITIAL_FILTERS);
  const [filterVisible, setFilterVisible] = useState(false);
  const [selectedRows, setSelectedRows] = useState<any[]>([]);
  const searchDebounceRef = useRef<any>(null);

  // Price popup: one card (pencil) or the checked cards (Bulk Update)
  const [priceVisible, setPriceVisible] = useState(false);
  const [priceRows, setPriceRows] = useState<any[]>([]);
  const [priceValue, setPriceValue] = useState('');
  const [priceError, setPriceError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async (page = 1, currentFilters = filters) => {
    setLoading(true);
    try {
      const res = await getProductPricePagi({
        ...DEFAULT_PAGINATION,
        pageIndex: page,
        sortColumn: 'product_name',
        orderBy: 'asc',
        searchValue: currentFilters.searchValue,
        category_id: currentFilters.category_id,
        is_active: currentFilters.is_active,
        company_id: currentFilters.company_id,
      });
      setList(res?.data?.data || []);
      setTotalRecords(res?.data?.totalRecords || 0);
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error?.response?.data?.message || error?.message || 'Error' });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useFocusEffect(
    useCallback(() => {
      dispatch(fetchCompanies());
      loadData(pagination.pageIndex);
    }, [])
  );

  const handleSearch = (val: string) => {
    const next = { ...filters, searchValue: val };
    setFilters(next);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      setPagination(prev => ({ ...prev, pageIndex: 1 }));
      loadData(1, next);
    }, 500);
  };

  const handlePageChange = (page: number) => {
    setPagination(prev => ({ ...prev, pageIndex: page }));
    loadData(page);
  };

  const openFilter = async () => {
    await dispatch(getAllProductCatPagination({ pageSize: 50, pageIndex: 1, searchValue: '' } as any));
    setFilterVisible(true);
  };

  const handleCategorySearch = (val: string) => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      dispatch(getAllProductCatPagination({ pageSize: 50, pageIndex: 1, searchValue: val } as any));
    }, 500);
  };

  const applyFilters = () => {
    setPagination(prev => ({ ...prev, pageIndex: 1 }));
    setSelectedRows([]);
    loadData(1, filters);
    setFilterVisible(false);
  };

  const clearFilters = () => {
    setFilters(INITIAL_FILTERS);
    setPagination(prev => ({ ...prev, pageIndex: 1 }));
    setSelectedRows([]);
    loadData(1, INITIAL_FILTERS);
    setFilterVisible(false);
  };

  const isFilterActive = useMemo(() => (
    filters.searchValue !== '' || filters.category_id !== null || filters.is_active !== '2' || filters.company_id !== null
  ), [filters]);

  const categoryOptions = useMemo(() => [
    { label: c.all, value: null },
    ...categories.map((cat: any) => ({ label: cat.category_name, value: cat.category_id }))
  ], [categories, c]);

  const companyOptions = useMemo(() => [
    { label: c.all, value: null },
    ...companies.map((comp: any) => ({ label: comp.company_name, value: comp.company_id }))
  ], [companies, c]);

  const openPriceDialog = (rows: any[]) => {
    setPriceRows(rows);
    setPriceValue('');
    setPriceError('');
    setPriceVisible(true);
  };

  // Cancel, back, and a successful save all close through here, so the popup never keeps old input
  const closePriceDialog = () => {
    setPriceVisible(false);
    setPriceRows([]);
    setPriceValue('');
    setPriceError('');
  };

  const handlePriceSubmit = async () => {
    if (saving) return;
    const value = priceValue.trim();
    if (!value || !PRICE_REGEX.test(value)) {
      setPriceError(t.price_required);
      return;
    }
    setSaving(true);
    try {
      const res = await updateProductPrice({ variant_ids: priceRows.map(r => r.variant_id), selling_price: Number(value) });
      const count = priceRows.length;
      Toast.show({ type: 'success', text1: count > 1 ? `${t.price_updated} (${res?.data?.updated || count})` : t.price_updated });
      closePriceDialog();
      setSelectedRows([]);
      loadData(pagination.pageIndex);
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error?.response?.data?.message || error?.message || 'Error' });
    } finally {
      setSaving(false);
    }
  };

  const gridColumns: GridField[] = [
    { field: 'product_variant_name', header: t.product, isTitle: true, required: true },
    {
      field: 'selling_price',
      header: t.selling_price,
      isHeaderRight: true,
      required: true,
      body: (item: any) => (
        <Text style={{ fontWeight: '700', color: selectedTheme.primary }}>
          {item.selling_price !== null ? Utils.RupeesDisplay(item.selling_price) : '-'}
        </Text>
      ),
    },
    { field: 'category_name', header: tp.category, isSubtitle: true },
    { field: 'base_uom_code', header: tp.uom },
    { field: 'company_name', header: tp.company },
  ];

  const cardActions: CardAction[] = canEdit
    ? [{ key: 'edit', label: c.edit, icon: 'pencil-outline', color: theme.colors.primary }]
    : [];

  const parsedPrice = PRICE_REGEX.test(priceValue.trim()) ? Number(priceValue.trim()) : null;

  return (
    <PageContainer title={t.product_price_change || 'Product Price Change'}>
      <CommonDataTable
        gridName={GRID_NAMES.PRODUCT_PRICE_CHANGE}
        data={list}
        totalRecords={totalRecords}
        loading={loading}
        gridColumns={gridColumns}
        keyExtractor={(item: any) => item.variant_id}
        searchPlaceholder={t.search_by}
        searchValue={filters.searchValue}
        onSearchChange={handleSearch}
        pagination={pagination}
        onPageChange={handlePageChange}
        showFilter
        onFilterPress={openFilter}
        filterActive={isFilterActive}
        onClearFilter={clearFilters}
        cardActions={cardActions}
        onActionPress={(key, item) => { if (key === 'edit') openPriceDialog([item]); }}
        isSelectable={canEdit}
        selectedRows={selectedRows}
        onSelectionChange={setSelectedRows}
        refreshing={loading}
        onRefresh={() => loadData(1)}
        headerRight={
          canEdit && selectedRows.length > 0 ? (
            <TouchableOpacity
              style={[styles.bulkBtn, { backgroundColor: selectedTheme.primary }]}
              onPress={() => openPriceDialog(selectedRows)}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="pencil-outline" size={16} color="#fff" />
              <Text style={styles.bulkBtnText}>{`${t.bulk_update} (${selectedRows.length})`}</Text>
            </TouchableOpacity>
          ) : null
        }
      />

      <BottomModal
        visible={priceVisible}
        onHide={closePriceDialog}
        title={priceRows.length > 1 ? `${t.bulk_update} (${priceRows.length})` : t.update_price}
        onSubmit={handlePriceSubmit}
        submitLabel={c.update || 'Update'}
        loading={saving}
      >
        <View style={{ gap: 12 }}>
          <View>
            <TextInput
              label={`${t.new_price} *`}
              placeholder={t.enter_price}
              value={priceValue}
              onChangeText={(val) => { setPriceValue(val.replace(/[^0-9.]/g, '')); setPriceError(''); }}
              keyboardType="decimal-pad"
              mode="outlined"
              dense
              autoFocus
              error={!!priceError}
              left={<TextInput.Affix text="₹" />}
              style={[CommonStyles.input, { marginBottom: 0 }]}
            />
            {!!priceError && <HelperText type="error">{priceError}</HelperText>}
          </View>

          <View>
            <Text style={CommonStyles.fieldLabel}>{t.preview}</Text>
            <View style={[styles.previewBox, { borderColor: theme.colors.outline }]}>
              <View style={[styles.previewRow, styles.previewHead]}>
                <Text style={[styles.previewName, styles.previewHeadText]}>{t.product}</Text>
                <Text style={[styles.previewPrice, styles.previewHeadText]}>{t.current_price}</Text>
                <Text style={[styles.previewPrice, styles.previewHeadText]}>{t.new_price}</Text>
              </View>
              <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled>
                {priceRows.map((row) => {
                  const oldPrice = Number(row.selling_price || 0);
                  const diffColor = parsedPrice === null || parsedPrice === oldPrice
                    ? theme.colors.onSurface
                    : (parsedPrice > oldPrice ? theme.colors.success : theme.colors.error);
                  return (
                    <View key={row.variant_id} style={[styles.previewRow, { borderTopWidth: 1, borderTopColor: theme.colors.outlineVariant }]}>
                      <Text style={styles.previewName} numberOfLines={2}>{row.product_variant_name}</Text>
                      <Text style={styles.previewPrice}>{Utils.RupeesDisplay(oldPrice)}</Text>
                      <Text style={[styles.previewPrice, { fontWeight: '700', color: diffColor }]}>
                        {parsedPrice === null ? '-' : Utils.RupeesDisplay(parsedPrice)}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        </View>
      </BottomModal>

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={c.filter}
        onSubmit={applyFilters}
        onCancel={clearFilters}
      >
        <View style={{ paddingBottom: 8 }}>
          <View style={{ marginBottom: 12 }}>
            <Text style={CommonStyles.fieldLabel}>{tp.category}</Text>
            <CustomDropdown
              options={categoryOptions}
              searchable={true}
              onSearch={handleCategorySearch}
              value={filters.category_id}
              onSelect={(val) => setFilters({ ...filters, category_id: val })}
              placeholder={tp.category}
              containerStyle={{ marginVertical: 0 }}
            />
          </View>

          <View style={{ marginBottom: 12 }}>
            <Text style={CommonStyles.fieldLabel}>{tp.company}</Text>
            <CustomDropdown
              options={companyOptions}
              value={filters.company_id}
              onSelect={(val) => setFilters({ ...filters, company_id: val })}
              placeholder={tp.company}
              containerStyle={{ marginVertical: 0 }}
            />
          </View>

          <View style={{ marginBottom: 0 }}>
            <Text style={CommonStyles.fieldLabel}>{tp.active_status}</Text>
            <SegmentedControl
              options={statusOptions}
              value={filters.is_active}
              onSelect={(val) => setFilters({ ...filters, is_active: val })}
            />
          </View>
        </View>
      </BottomModal>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  bulkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  bulkBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  previewBox: {
    borderWidth: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  previewHead: {
    backgroundColor: '#F1F5F9',
  },
  previewHeadText: {
    fontWeight: '700',
    fontSize: 12,
  },
  previewName: {
    flex: 1,
    fontSize: 12,
    paddingRight: 6,
  },
  previewPrice: {
    width: 84,
    textAlign: 'right',
    fontSize: 12,
  },
});

export default ProductPriceChangeScreen;
