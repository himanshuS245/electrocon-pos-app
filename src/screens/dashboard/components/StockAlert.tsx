import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { View, StyleSheet, TextInput } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@store';
import { 
    fetchDashboardStock, 
    stockDataList, 
    stockRecords, 
    stockLoading,
} from '../dashboardSlice';
import { getAllProductCat, product_cats } from '../../product_category/product_category_slice';
import { GetProductByCategory, products_list } from '../../product/productSlice';
import { getAllVariantOfProduct, variants_list } from '../../product/Variant/variantSlice';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import { currentScreenLangData } from '@store';
import { Utils } from '@constants/utils';
import { DEFAULT_PAGINATION } from '@constants/common-constants';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import SegmentedControl from '@components/SegmentedControl';
import { theme } from '@theme';
import { AppText as Text } from '@components/AppText';
import { fetchAllStores, selectStoresGrouped } from '../../store/storeSlice';
import { CommonStyles } from '@/src/styles/common-styles';
import ProductListCard from '@components/ProductListCard';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { TouchableOpacity } from 'react-native';

const StockAlert = () => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData("dashboard"));
    const c = useSelector(currentScreenLangData("common"));

    const data = useSelector(stockDataList);
    const loading = useSelector(stockLoading);
    const totalRecords = useSelector(stockRecords);
    const stores = useSelector(selectStoresGrouped);

    const categories = useSelector(product_cats);
    const products = useSelector(products_list);
    const variants = useSelector(variants_list);

    const [paginationField, setPaginationField] = useState({
        ...DEFAULT_PAGINATION,
        pageSize: 10,
        sortColumn: "quantity",
        orderBy: "asc",
        category_id: null as number | null,
        product_id: null as number | null,
        variant_id: null as number | null,
        store_id: null as number | null,
        low_stock_count: true,
        zero_stock_count: true,
        searchValue: ""
    });

    const [filterVisible, setFilterVisible] = useState(false);
    const [filters, setFilters] = useState({
        store_id: null as number | null,
        stock_filter: 'all', // all, low, zero
        category_id: null as number | null,
        product_id: null as number | null,
        variant_id: null as number | null,
        searchValue: ""
    });

    const loadData = useCallback(async (params = paginationField) => {
        dispatch(fetchDashboardStock(params));
    }, [dispatch]);

    useEffect(() => {
        loadData(paginationField);
    }, [paginationField]);

    useEffect(() => {
        dispatch(fetchAllStores());
        dispatch(getAllProductCat());
    }, [dispatch]);

    // Cascading logic for Category -> Product
    useEffect(() => {
        if (filters.category_id) {
            dispatch(GetProductByCategory({ category_id: filters.category_id, store_id: 0 }));
        }
    }, [dispatch, filters.category_id]);

    // Cascading logic for Product -> Variant
    useEffect(() => {
        if (filters.product_id) {
            dispatch(getAllVariantOfProduct(filters.product_id));
        }
    }, [dispatch, filters.product_id]);

    const columns: GridField[] = [
        { field: "product_variant_name", header: c.product || "Product", isTitle: true, required: true },
        { field: "store_name", header: t.store || "Store", isSubtitle: true },
        {
            field: "total_quantity",
            header: t.availableQty || "Avail Qty",
            isHeaderRight: true,
            body: (item) => (
                <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontWeight: '700', color: theme.colors.error }}>
                        {Utils.QUANTITY_DECIMAL(item.total_quantity)}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Text style={{ fontSize: 10, color: '#64748B' }}>Limit: {Utils.QUANTITY_DECIMAL(item.low_stock_limit)}</Text>
                    </View>
                </View>
            )
        }
    ];

    const storeOptions = useMemo(() => {
        let flat: any[] = [];
        stores.forEach((group: any) => {
            group.items.forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [stores]);

    const categoryOptions = useMemo(() => categories.map(cat => ({
        label: cat.category_name,
        value: cat.category_id
    })), [categories]);

    const productOptions = useMemo(() => products.map(prod => ({
        label: prod.product_name,
        value: prod.product_id
    })), [products]);

    const variantOptions = useMemo(() => variants.map(v => ({
        label: v.product_variant_name,
        value: v.variant_id
    })), [variants]);

    const onRefresh = () => {
        loadData(paginationField);
    };

    const applyFilters = () => {
        let low = true;
        let zero = true;
        if (filters.stock_filter === 'low') { zero = false; }
        if (filters.stock_filter === 'zero') { low = false; }

        setPaginationField(prev => ({
            ...prev,
            store_id: filters.store_id,
            category_id: filters.category_id,
            product_id: filters.product_id,
            variant_id: filters.variant_id,
            searchValue: filters.searchValue,
            low_stock_count: low,
            zero_stock_count: zero,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const clearFilters = () => {
        const reset = {
            store_id: null,
            stock_filter: 'all',
            category_id: null,
            product_id: null,
            variant_id: null,
            searchValue: ""
        };
        setFilters(reset);
        setPaginationField(prev => ({
            ...prev,
            store_id: null,
            category_id: null,
            product_id: null,
            variant_id: null,
            searchValue: "",
            low_stock_count: true,
            zero_stock_count: true,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const isFilterActive = paginationField.store_id !== null ||
        !paginationField.low_stock_count ||
        !paginationField.zero_stock_count ||
        paginationField.category_id !== null ||
        paginationField.product_id !== null ||
        paginationField.variant_id !== null ||
        (paginationField.searchValue !== "" && paginationField.searchValue !== undefined);

    const stockOptions = [
        { label: t.all || 'All', value: 'all' },
        { label: t.low_stock || 'Low', value: 'low' },
        { label: t.zero_stock || 'Zero', value: 'zero' }
    ];

    const getHeading = () => {
        if (paginationField.zero_stock_count && !paginationField.low_stock_count) return t.zero_stock_alert || "Zero Stock Alert";
        if (!paginationField.zero_stock_count && paginationField.low_stock_count) return t.low_stock_alert || "Low Stock Alert";
        return t.stock_alert || "Stock Alert";
    };

    return (
        <View style={{ flex: 1, paddingHorizontal: theme.spacing.s }}>
            <View style={styles.headerRow}>
                <Text style={CommonStyles.sectionTitle}>{getHeading()}</Text>
                <TouchableOpacity
                    style={[styles.iconBtn, isFilterActive && styles.iconBtnActive]}
                    onPress={() => setFilterVisible(true)}
                >
                    <MaterialCommunityIcons 
                        name="filter-variant" 
                        size={20} 
                        color={isFilterActive ? theme.colors.primary : '#64748B'} 
                    />
                </TouchableOpacity>
            </View>

            {isFilterActive && (
                <View style={styles.filterActiveBar}>
                    <MaterialCommunityIcons name="filter-check" size={14} color={theme.colors.primary} />
                    <Text style={styles.filterActiveText}>{c.filter_active}</Text>
                    <TouchableOpacity onPress={clearFilters} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <Text style={styles.clearFilterText}>{c.clear}</Text>
                    </TouchableOpacity>
                </View>
            )}

            <ProductListCard
                title=""
                data={data}
                isLoading={loading}
                type="stock"
                emptyMessage={t.no_records_found}
            />

            <BottomModal
                visible={filterVisible}
                onHide={() => setFilterVisible(false)}
                title={c.filter}
                onSubmit={applyFilters}
                onCancel={clearFilters}
            >
                <View style={styles.searchContainer}>
                    <MaterialCommunityIcons name="magnify" size={20} color="#64748B" />
                    <TextInput
                        style={styles.searchInput}
                        placeholder={c.search}
                        value={filters.searchValue}
                        onChangeText={(val) => setFilters(prev => ({ ...prev, searchValue: val }))}
                    />
                    {filters.searchValue.length > 0 && (
                        <TouchableOpacity onPress={() => setFilters(prev => ({ ...prev, searchValue: "" }))}>
                            <MaterialCommunityIcons name="close-circle" size={16} color="#64748B" />
                        </TouchableOpacity>
                    )}
                </View>

                <CustomDropdown
                    label={c.category}
                    placeholder={c.select_category}
                    options={categoryOptions}
                    value={filters.category_id}
                    onSelect={(val) => setFilters(prev => ({ ...prev, category_id: val, product_id: null, variant_id: null }))}
                    showClear={true}
                />
                
                <View style={{ marginTop: 16 }}>
                    <CustomDropdown
                        label={c.product}
                        placeholder={c.select_product}
                        options={productOptions}
                        value={filters.product_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, product_id: val, variant_id: null }))}
                        showClear={true}
                        disabled={!filters.category_id}
                    />
                </View>

                <View style={{ marginTop: 16 }}>
                    <CustomDropdown
                        label={c.variant}
                        placeholder={c.select_variant}
                        options={variantOptions}
                        value={filters.variant_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, variant_id: val }))}
                        showClear={true}
                        disabled={!filters.product_id}
                    />
                </View>

                <View style={{ marginTop: 16 }}>
                    <CustomDropdown
                        label={t.store}
                        placeholder={t.select_store}
                        options={storeOptions}
                        value={filters.store_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, store_id: val }))}
                        showClear={true}
                    />
                </View>

                <View style={{ marginTop: 16 }}>
                    <Text style={{ marginBottom: 8, fontWeight: '600' }}>{t.stock_filter || 'Stock Filter'}</Text>
                    <SegmentedControl
                        options={stockOptions}
                        value={filters.stock_filter}
                        onSelect={(val: string) => setFilters(prev => ({ ...prev, stock_filter: val }))}
                    />
                </View>
            </BottomModal>
        </View>
    );
};

const styles = StyleSheet.create({
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 5,
    },
    iconBtn: {
        width: 36,
        height: 36,
        borderRadius: 8,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: theme.colors.outline,
    },
    iconBtnActive: {
        borderColor: theme.colors.primary,
        backgroundColor: '#f0fdf9',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F1F5F9',
        borderRadius: 8,
        paddingHorizontal: 12,
        height: 44,
        marginBottom: 16,
    },
    searchInput: {
        flex: 1,
        marginLeft: 8,
        fontSize: 14,
        color: '#1E293B',
    },
    filterActiveBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: theme.spacing.m,
        paddingVertical: 6,
        backgroundColor: '#f0fdf9',
        gap: 6,
        borderBottomWidth: 1,
        borderBottomColor: '#a7f3d0',
        marginBottom: 8,
    },
    filterActiveText: {
        flex: 1,
        fontSize: 12,
        color: theme.colors.primary,
        fontWeight: '500',
    },
    clearFilterText: {
        fontSize: 12,
        color: theme.colors.error,
        fontWeight: '600',
    },
});

export default StockAlert;
