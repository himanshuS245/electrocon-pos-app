import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { View, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch } from '@store';
import { 
    fetchPriceWarnings,
    selectPriceWarningsData,
    selectPriceWarningsLoading,
    selectPriceWarningsRecords,
} from '../dashboardSlice';
import { getAllProductCat, product_cats } from '../../product_category/product_category_slice';
import { GetProductByCategory, products_list } from '../../product/productSlice';
import { getAllVariantOfProduct, variants_list } from '../../product/Variant/variantSlice';
import { currentScreenLangData } from '@store';
import { Utils } from '@constants/utils';
import { DEFAULT_PAGINATION } from '@constants/common-constants';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import { theme } from '@theme';
import { AppText as Text } from '@components/AppText';
import { fetchAllStores, selectStoresGrouped } from '../../store/storeSlice';
import { CommonStyles } from '@/src/styles/common-styles';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Surface, ActivityIndicator } from 'react-native-paper';

const PriceWarningAlert = () => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData("dashboard"));
    const c = useSelector(currentScreenLangData("common"));

    const data = useSelector(selectPriceWarningsData) || [];
    const loading = useSelector(selectPriceWarningsLoading);
    const totalRecords = useSelector(selectPriceWarningsRecords);
    const stores = useSelector(selectStoresGrouped);

    const categories = useSelector(product_cats);
    const products = useSelector(products_list);
    const variants = useSelector(variants_list);

    const [paginationField, setPaginationField] = useState({
        ...DEFAULT_PAGINATION,
        pageSize: 10,
        sortColumn: "purchase_price",
        orderBy: "desc",
        category_id: null as number | null,
        product_id: null as number | null,
        variant_id: null as number | null,
        store_id: null as number | null,
        searchValue: ""
    });

    const [filterVisible, setFilterVisible] = useState(false);
    const [filters, setFilters] = useState({
        store_id: null as number | null,
        category_id: null as number | null,
        product_id: null as number | null,
        variant_id: null as number | null,
        searchValue: ""
    });

    const loadData = useCallback(async (params = paginationField) => {
        dispatch(fetchPriceWarnings(params));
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

    const applyFilters = () => {
        setPaginationField(prev => ({
            ...prev,
            store_id: filters.store_id,
            category_id: filters.category_id,
            product_id: filters.product_id,
            variant_id: filters.variant_id,
            searchValue: filters.searchValue,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const clearFilters = () => {
        const reset = {
            store_id: null,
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
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const isFilterActive = paginationField.store_id !== null ||
        paginationField.category_id !== null ||
        paginationField.product_id !== null ||
        paginationField.variant_id !== null ||
        (paginationField.searchValue !== "" && paginationField.searchValue !== undefined);

    return (
        <View style={{ flex: 1, paddingHorizontal: theme.spacing.s }}>
            <View style={styles.headerRow}>
                <Text style={CommonStyles.sectionTitle}>{t.price_warning_alert || "Price Warning Alert"}</Text>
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
                    <Text style={styles.filterActiveText}>{c.filter_active || "Filter Active"}</Text>
                    <TouchableOpacity onPress={clearFilters} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <Text style={styles.clearFilterText}>{c.clear || "Clear"}</Text>
                    </TouchableOpacity>
                </View>
            )}

            <Surface style={styles.card} elevation={1}>
                {loading ? (
                    <ActivityIndicator style={styles.loader} color={theme.colors.primary} />
                ) : data.length === 0 ? (
                    <Text style={styles.emptyText}>{t.no_records_found || "No records found"}</Text>
                ) : (
                    data.map((item: any, index: number) => (
                        <View key={index} style={styles.productContainer}>
                            <View style={styles.leftSection}>
                                <View style={styles.details}>
                                    <Text style={styles.productName} numberOfLines={2}>
                                        {item.product_variant_name}
                                    </Text>
                                    <View style={styles.metaRow}>
                                        <MaterialCommunityIcons name="account-outline" size={12} color="#666" style={{ marginRight: 4 }} />
                                        <Text style={styles.metaText}>{item.vendor_name}</Text>
                                    </View>
                                </View>
                            </View>

                            <View style={styles.rightSection}>
                                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                                    <Text style={styles.purchasePrice}>
                                        {t.purchasePrice || "Purchase"}: {Utils.RupeesDisplay(item.purchase_price)}
                                    </Text>
                                    <Text style={styles.sellingPrice}>
                                        {t.sellingPrice || "Selling"}: {Utils.RupeesDisplay(item.selling_price)}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    ))
                )}
            </Surface>

            <BottomModal
                visible={filterVisible}
                onHide={() => setFilterVisible(false)}
                title={c.filter || "Filter"}
                onSubmit={applyFilters}
                onCancel={clearFilters}
            >
                <View style={styles.searchContainer}>
                    <MaterialCommunityIcons name="magnify" size={20} color="#64748B" />
                    <TextInput
                        style={styles.searchInput}
                        placeholder={c.search || "Search"}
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
                    label={c.category || "Category"}
                    placeholder={c.select_category || "Select Category"}
                    options={categoryOptions}
                    value={filters.category_id}
                    onSelect={(val) => setFilters(prev => ({ ...prev, category_id: val, product_id: null, variant_id: null }))}
                    showClear={true}
                />
                
                <View style={{ marginTop: 16 }}>
                    <CustomDropdown
                        label={c.product || "Product"}
                        placeholder={c.select_product || "Select Product"}
                        options={productOptions}
                        value={filters.product_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, product_id: val, variant_id: null }))}
                        showClear={true}
                        disabled={!filters.category_id}
                    />
                </View>

                <View style={{ marginTop: 16 }}>
                    <CustomDropdown
                        label={c.variant || "Variant"}
                        placeholder={c.select_variant || "Select Variant"}
                        options={variantOptions}
                        value={filters.variant_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, variant_id: val }))}
                        showClear={true}
                        disabled={!filters.product_id}
                    />
                </View>

                <View style={{ marginTop: 16 }}>
                    <CustomDropdown
                        label={t.store || "Store"}
                        placeholder={t.select_store || "Select Store"}
                        options={storeOptions}
                        value={filters.store_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, store_id: val }))}
                        showClear={true}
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
        marginTop: 16,
        marginBottom: 8,
    },
    iconBtn: {
        padding: 8,
        borderRadius: 8,
        backgroundColor: '#F1F5F9',
    },
    iconBtnActive: {
        backgroundColor: '#F0FDF4',
        borderWidth: 1,
        borderColor: '#86EFAC',
    },
    filterActiveBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0FDF4',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#86EFAC',
        gap: 6,
    },
    filterActiveText: {
        flex: 1,
        fontSize: 12,
        color: '#16A34A',
        fontWeight: '600',
    },
    clearFilterText: {
        fontSize: 12,
        color: theme.colors.error,
        fontWeight: '700',
    },
    card: {
        backgroundColor: theme.colors.background,
        borderRadius: theme.roundness,
        padding: theme.spacing.m,
        marginVertical: theme.spacing.s,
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
        borderBottomColor: '#F1F5F9',
    },
    leftSection: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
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
        alignItems: 'center',
        marginTop: 4,
    },
    metaText: {
        fontSize: 11,
        color: '#64748B',
    },
    rightSection: {
        alignItems: 'flex-end',
        justifyContent: 'center',
        marginLeft: theme.spacing.s,
    },
    purchasePrice: {
        fontSize: 12,
        fontWeight: '700',
        color: theme.colors.error,
    },
    sellingPrice: {
        fontSize: 12,
        fontWeight: '600',
        color: '#16A34A',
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
});

export default PriceWarningAlert;
