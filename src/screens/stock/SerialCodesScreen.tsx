import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    View,
    StyleSheet,
    TextInput as RNTextInput,
    TouchableOpacity,
    ScrollView,
    FlatList,
    ActivityIndicator,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Surface } from 'react-native-paper';
import moment from 'moment';
import Toast from 'react-native-toast-message';

import PageContainer from '@components/PageContainer';
import PermissionGuard from '@components/PermissionGuard';
import CustomDropdown from '@components/CustomDropdown';
import { AppText as Text } from '@components/AppText';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import {
    AppDispatch,
    currentScreenLangData,
    fetchAllStores,
    selectStoresGrouped,
    userTheme,
} from '@store';
import { fetchItemDataBySKU } from '../salesOrder/salesOrderSlice';
import { getSerialCodesList } from '@/src/services/serialCodeService';

const STATUS_ORDER = ['ALL', 'IN_STOCK', 'RESERVED', 'PENDING_APPROVAL', 'SOLD', 'RETURNED', 'DAMAGED'];

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
    ALL: { bg: '#E0F2FE', text: '#0369A1' },
    PENDING_APPROVAL: { bg: '#FEF3C7', text: '#B45309' },
    IN_STOCK: { bg: '#DCFCE7', text: '#15803D' },
    RESERVED: { bg: '#FEF3C7', text: '#B45309' },
    SOLD: { bg: '#FEE2E2', text: '#B91C1C' },
    RETURNED: { bg: '#FEF3C7', text: '#B45309' },
    DAMAGED: { bg: '#FEE2E2', text: '#B91C1C' },
};

const EMPTY_COUNTS: Record<string, number> = {
    ALL: 0,
    PENDING_APPROVAL: 0,
    IN_STOCK: 0,
    RESERVED: 0,
    SOLD: 0,
    RETURNED: 0,
    DAMAGED: 0,
};

const PAGE_SIZE = 20;

const SerialCodesScreen: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData('serial_code'));
    const c = useSelector(currentScreenLangData('common'));
    const selectedTheme = useSelector(userTheme);
    const stores = useSelector(selectStoresGrouped);

    const [storeId, setStoreId] = useState<string | null>(null);
    const [variantInput, setVariantInput] = useState('');
    const [selectedVariant, setSelectedVariant] = useState<any>(null);
    const [skuOptions, setSkuOptions] = useState<any[]>([]);
    const [showOptions, setShowOptions] = useState(false);
    const [searchingVariant, setSearchingVariant] = useState(false);

    const [statusFilter, setStatusFilter] = useState<string>('ALL');
    const [codeSearch, setCodeSearch] = useState('');
    const [debouncedCodeSearch, setDebouncedCodeSearch] = useState('');

    const [rows, setRows] = useState<any[]>([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [pageIndex, setPageIndex] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [statusCounts, setStatusCounts] = useState<Record<string, number>>(EMPTY_COUNTS);
    const [loading, setLoading] = useState(false);

    const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const codeDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        dispatch(fetchAllStores());
    }, [dispatch]);

    const storeOptions = useMemo(() => {
        const flat: { label: string; value: string }[] = [];
        (stores || []).forEach((group: any) => {
            (group.items || []).forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [stores]);

    // Auto-select first store
    useEffect(() => {
        if (storeId) return;
        const firstId = stores?.[0]?.items?.[0]?.store_id;
        if (firstId) setStoreId(firstId);
    }, [stores, storeId]);

    // Debounce code filter
    useEffect(() => {
        if (codeDebounceRef.current) clearTimeout(codeDebounceRef.current);
        codeDebounceRef.current = setTimeout(() => {
            setDebouncedCodeSearch(codeSearch.trim());
            setPageIndex(1);
        }, 350);
        return () => {
            if (codeDebounceRef.current) clearTimeout(codeDebounceRef.current);
        };
    }, [codeSearch]);

    const getStatusLabel = useCallback(
        (status: string) => {
            switch (status) {
                case 'ALL': return c?.all || 'All';
                case 'PENDING_APPROVAL': return t.status_pending_approval || 'Pending';
                case 'IN_STOCK': return t.status_in_stock || 'In Stock';
                case 'RESERVED': return t.status_reserved || 'Reserved';
                case 'SOLD': return t.status_sold || 'Sold';
                case 'RETURNED': return t.status_returned || 'Returned';
                case 'DAMAGED': return t.status_damaged || 'Damaged';
                default: return status;
            }
        },
        [t, c]
    );

    const dedupeByVariant = (list: any[]) => {
        const seen = new Set<string>();
        const result: any[] = [];
        for (const item of list) {
            if (!item || !item.variant_id) continue;
            if (seen.has(item.variant_id)) continue;
            seen.add(item.variant_id);
            result.push(item);
        }
        return result;
    };

    const runVariantSearch = useCallback(
        async (queryText: string, autoSelectSingle = false) => {
            const trimmed = String(queryText || '').trim();
            if (!trimmed) {
                setSkuOptions([]);
                setShowOptions(false);
                return;
            }
            if (!storeId) {
                Toast.show({ type: 'info', text1: t.select_store_first || 'Please select a store first.' });
                return;
            }
            setSearchingVariant(true);
            try {
                const res = await dispatch(
                    fetchItemDataBySKU({
                        sku_number: trimmed,
                        store_id: storeId,
                        stock_mode: 0,
                        allow_all_serials: true,
                    })
                );
                if (fetchItemDataBySKU.fulfilled.match(res)) {
                    const raw = res.payload?.data;
                    const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
                    const unique = dedupeByVariant(list);
                    setSkuOptions(unique);
                    if (unique.length === 1 && autoSelectSingle) {
                        handleSelectVariant(unique[0]);
                    } else {
                        setShowOptions(true);
                    }
                } else {
                    const errMsg =
                        (typeof res.payload === 'string' ? res.payload : (res.payload as any)?.message) ||
                        (res as any)?.error?.message;
                    if (errMsg) {
                        Toast.show({ type: 'error', text1: errMsg });
                    }
                    setSkuOptions([]);
                    setShowOptions(true);
                }
            } catch {
                setSkuOptions([]);
            } finally {
                setSearchingVariant(false);
            }
        },
        [dispatch, storeId, t]
    );

    const handleSelectVariant = (variant: any) => {
        if (!variant?.variant_id) return;
        setSelectedVariant(variant);
        setVariantInput(variant.product_variant_name || variant.sku_code || '');
        setSkuOptions([]);
        setShowOptions(false);
        setPageIndex(1);
    };

    const handleClearVariant = () => {
        setSelectedVariant(null);
        setVariantInput('');
        setSkuOptions([]);
        setShowOptions(false);
        setRows([]);
        setTotalRecords(0);
        setTotalPages(1);
        setStatusCounts(EMPTY_COUNTS);
        setPageIndex(1);
    };

    const handleVariantTextChange = (val: string) => {
        setVariantInput(val);
        if (selectedVariant) {
            setSelectedVariant(null);
            setRows([]);
            setTotalRecords(0);
            setTotalPages(1);
            setStatusCounts(EMPTY_COUNTS);
        }
        if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
        if (!val.trim()) {
            setSkuOptions([]);
            setShowOptions(false);
            return;
        }
        searchDebounceRef.current = setTimeout(() => {
            runVariantSearch(val, false);
        }, 300);
    };

    // Strict performance guard: NEVER hit /serial_code/list unless BOTH storeId and selectedVariant.variant_id exist
    const fetchList = useCallback(async () => {
        const variantId = selectedVariant?.variant_id;
        if (!storeId || !variantId) {
            setRows([]);
            setTotalRecords(0);
            setTotalPages(1);
            setStatusCounts(EMPTY_COUNTS);
            return;
        }
        setLoading(true);
        try {
            const res = await getSerialCodesList({
                store_id: storeId,
                variant_id: variantId,
                status: statusFilter === 'ALL' ? null : statusFilter,
                searchValue: debouncedCodeSearch || '',
                pageSize: PAGE_SIZE,
                pageIndex,
                sortColumn: 'created_on',
                orderBy: 'desc',
            });
            const data = res?.data || {};
            setRows(Array.isArray(data.data) ? data.data : []);
            setTotalRecords(Number(data.totalRecords || 0));
            setTotalPages(Math.max(1, Number(data.totalPages || 1)));
            if (data.statusCounts) {
                setStatusCounts({ ...EMPTY_COUNTS, ...data.statusCounts });
            }
        } catch (err: any) {
            Toast.show({
                type: 'error',
                text1: err?.response?.data?.message || err?.message || t.fetch_failed || 'Failed to load serial codes.',
            });
            setRows([]);
            setTotalRecords(0);
        } finally {
            setLoading(false);
        }
    }, [storeId, selectedVariant, statusFilter, debouncedCodeSearch, pageIndex, t]);

    useEffect(() => {
        if (!storeId || !selectedVariant?.variant_id) {
            setRows([]);
            setTotalRecords(0);
            setTotalPages(1);
            setStatusCounts(EMPTY_COUNTS);
            return;
        }
        fetchList();
    }, [storeId, selectedVariant, statusFilter, debouncedCodeSearch, pageIndex, fetchList]);

    const hasBothSelected = Boolean(storeId && selectedVariant?.variant_id);

    const renderCard = ({ item }: { item: any }) => {
        const scStyle = STATUS_COLORS[item.status] || { bg: '#E2E8F0', text: '#334155' };
        const retNo =
            item.so_return_number && item.po_return_number
                ? `${item.so_return_number} / ${item.po_return_number}`
                : item.so_return_number || item.po_return_number || '-';
        return (
            <Surface style={styles.card} elevation={1}>
                <View style={styles.cardHeader}>
                    <Text style={styles.codeTitle}>{item.code}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: scStyle.bg }]}>
                        <Text style={[styles.statusBadgeText, { color: scStyle.text }]}>
                            {getStatusLabel(item.status)}
                        </Text>
                    </View>
                </View>
                <View style={styles.metaGrid}>
                    <View style={styles.metaItem}>
                        <Text style={styles.metaLabel}>{t.grn_number || 'GRN #'}</Text>
                        <Text style={styles.metaValue}>{item.grn_number || '-'}</Text>
                    </View>
                    <View style={styles.metaItem}>
                        <Text style={styles.metaLabel}>{t.po_number || 'PO #'}</Text>
                        <Text style={styles.metaValue}>{item.po_number || '-'}</Text>
                    </View>
                    <View style={styles.metaItem}>
                        <Text style={styles.metaLabel}>{t.so_number || 'SO #'}</Text>
                        <Text style={styles.metaValue}>
                            {[
                                item.so_number || null,
                                item.bom_number ? `BOM: ${item.bom_number}` : null,
                                item.draft_number ? `Draft: ${item.draft_number}` : null,
                            ]
                                .filter(Boolean)
                                .join(' / ') || '-'}
                        </Text>
                    </View>
                    <View style={styles.metaItem}>
                        <Text style={styles.metaLabel}>{t.dc_number || 'DC #'}</Text>
                        <Text style={styles.metaValue}>{item.dc_number || '-'}</Text>
                    </View>
                    <View style={styles.metaItem}>
                        <Text style={styles.metaLabel}>{t.return_number || 'Return #'}</Text>
                        <Text style={styles.metaValue}>{retNo}</Text>
                    </View>
                    <View style={styles.metaItem}>
                        <Text style={styles.metaLabel}>{t.party || 'Party'}</Text>
                        <Text style={styles.metaValue} numberOfLines={1}>
                            {item.customer_name || item.vendor_name || '-'}
                        </Text>
                    </View>
                </View>
                <Text style={styles.updatedText}>
                    {item.updated_on ? moment(item.updated_on).format('DD-MM-YYYY HH:mm') : '-'}
                </Text>
            </Surface>
        );
    };

    return (
        <PermissionGuard resource={permissionModule.SERIAL_CODES} action={permissionActions.VIEW}>
            <PageContainer title={t.serial_codes_title || 'Serial Codes'} scroll={false}>
                <View style={styles.filterBox}>
                    {/* Store Dropdown */}
                    <CustomDropdown
                        label={t.store || 'Store'}
                        options={storeOptions}
                        value={storeId}
                        onSelect={(val) => {
                            setStoreId(val);
                            setPageIndex(1);
                        }}
                        placeholder={t.select_store || 'Select Store'}
                        dense
                        containerStyle={{ marginVertical: 0, marginBottom: 8 }}
                    />

                    {/* Variant Search */}
                    <Text style={styles.fieldLabel}>{t.variant || 'Variant'}</Text>
                    <View style={styles.searchRow}>
                        <RNTextInput
                            value={variantInput}
                            onChangeText={handleVariantTextChange}
                            onSubmitEditing={() => runVariantSearch(variantInput, true)}
                            returnKeyType="search"
                            placeholder={t.search_variant_placeholder || 'Search variant or scan SKU / code...'}
                            placeholderTextColor="#94A3B8"
                            style={styles.textInput}
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                        {!!(variantInput || selectedVariant) && (
                            <TouchableOpacity onPress={handleClearVariant} style={styles.iconBtn}>
                                <MaterialCommunityIcons name="close" size={18} color="#475569" />
                            </TouchableOpacity>
                        )}
                        <TouchableOpacity
                            onPress={() => runVariantSearch(variantInput, true)}
                            style={[styles.searchBtn, { backgroundColor: selectedTheme.primary }]}
                        >
                            {searchingVariant ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <MaterialCommunityIcons name="magnify" size={18} color="#fff" />
                            )}
                        </TouchableOpacity>
                    </View>

                    {/* Variant Dropdown Suggestions */}
                    {showOptions && (
                        <View style={styles.dropdownBox}>
                            {skuOptions.length === 0 ? (
                                <Text style={styles.dropdownEmpty}>
                                    {t.no_variants_found || 'No matching variants found.'}
                                </Text>
                            ) : (
                                <ScrollView style={{ maxHeight: 200 }} keyboardShouldPersistTaps="handled">
                                    {skuOptions.map((opt, idx) => (
                                        <TouchableOpacity
                                            key={opt.variant_id || idx}
                                            style={styles.dropdownItem}
                                            onPress={() => handleSelectVariant(opt)}
                                        >
                                            <Text style={styles.dropdownItemTitle}>
                                                {opt.product_variant_name || opt.product_name || '-'}
                                            </Text>
                                            <Text style={styles.dropdownItemSub}>
                                                {opt.sku_code ? `SKU: ${opt.sku_code}` : ''}
                                                {opt.sku_code && opt.hsn_code ? '  |  ' : ''}
                                                {opt.hsn_code ? `HSN: ${opt.hsn_code}` : ''}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            )}
                        </View>
                    )}

                    {/* Code filter & Status chips only once both store & variant selected */}
                    {hasBothSelected && (
                        <>
                            <RNTextInput
                                value={codeSearch}
                                onChangeText={setCodeSearch}
                                placeholder={t.search_code_placeholder || 'Filter by serial / IMEI code...'}
                                placeholderTextColor="#94A3B8"
                                style={[styles.textInput, { marginTop: 8 }]}
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.chipRow}
                            >
                                {STATUS_ORDER.map((statusKey) => {
                                    const active = statusFilter === statusKey;
                                    const count = statusCounts[statusKey] ?? 0;
                                    return (
                                        <TouchableOpacity
                                            key={statusKey}
                                            onPress={() => {
                                                setStatusFilter(statusKey);
                                                setPageIndex(1);
                                            }}
                                            style={[
                                                styles.chip,
                                                active && { backgroundColor: selectedTheme.primary, borderColor: selectedTheme.primary },
                                            ]}
                                        >
                                            <Text style={[styles.chipText, active && { color: '#fff' }]}>
                                                {getStatusLabel(statusKey)} ({count})
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </ScrollView>
                        </>
                    )}
                </View>

                {!hasBothSelected ? (
                    <View style={styles.promptBox}>
                        <MaterialCommunityIcons name="qrcode" size={44} color="#94A3B8" />
                        <Text style={styles.promptText}>
                            {t.select_store_and_variant_prompt ||
                                'Select a store and search/select a variant to view serial codes.'}
                        </Text>
                    </View>
                ) : loading ? (
                    <View style={styles.promptBox}>
                        <ActivityIndicator size="large" color={selectedTheme.primary} />
                    </View>
                ) : (
                    <FlatList
                        data={rows}
                        keyExtractor={(item) => String(item.serial_code_id)}
                        renderItem={renderCard}
                        contentContainerStyle={{ padding: 12, paddingBottom: 24 }}
                        ListEmptyComponent={
                            <View style={styles.promptBox}>
                                <Text style={styles.promptText}>
                                    {t.no_codes_found || 'No serial codes found.'}
                                </Text>
                            </View>
                        }
                        ListFooterComponent={
                            totalRecords > PAGE_SIZE ? (
                                <View style={styles.paginationRow}>
                                    <TouchableOpacity
                                        disabled={pageIndex <= 1}
                                        onPress={() => setPageIndex((p) => Math.max(1, p - 1))}
                                        style={[styles.pageBtn, pageIndex <= 1 && styles.pageBtnDisabled]}
                                    >
                                        <Text style={styles.pageBtnText}>{c?.prev || 'Prev'}</Text>
                                    </TouchableOpacity>
                                    <Text style={styles.pageInfo}>
                                        {pageIndex} / {totalPages} ({totalRecords})
                                    </Text>
                                    <TouchableOpacity
                                        disabled={pageIndex >= totalPages}
                                        onPress={() => setPageIndex((p) => Math.min(totalPages, p + 1))}
                                        style={[styles.pageBtn, pageIndex >= totalPages && styles.pageBtnDisabled]}
                                    >
                                        <Text style={styles.pageBtnText}>{c?.next || 'Next'}</Text>
                                    </TouchableOpacity>
                                </View>
                            ) : null
                        }
                    />
                )}
            </PageContainer>
        </PermissionGuard>
    );
};

const styles = StyleSheet.create({
    filterBox: {
        backgroundColor: '#fff',
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    fieldLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 4 },
    searchRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    textInput: {
        flex: 1,
        height: 40,
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 8,
        paddingHorizontal: 10,
        fontSize: 13,
        color: '#0F172A',
        backgroundColor: '#fff',
    },
    iconBtn: {
        width: 36,
        height: 40,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#CBD5E1',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F8FAFC',
    },
    searchBtn: { width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    dropdownBox: {
        marginTop: 4,
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 8,
        backgroundColor: '#fff',
        overflow: 'hidden',
    },
    dropdownEmpty: { padding: 12, textAlign: 'center', fontSize: 13, color: '#64748B' },
    dropdownItem: { padding: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    dropdownItemTitle: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
    dropdownItemSub: { fontSize: 11, color: '#64748B', marginTop: 2 },
    chipRow: { flexDirection: 'row', gap: 6, paddingTop: 10, paddingBottom: 2 },
    chip: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#CBD5E1',
        backgroundColor: '#F8FAFC',
    },
    chipText: { fontSize: 11, fontWeight: '700', color: '#334155' },
    promptBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
    promptText: { fontSize: 14, color: '#64748B', textAlign: 'center' },
    card: {
        backgroundColor: '#fff',
        borderRadius: 10,
        padding: 12,
        marginBottom: 10,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
        gap: 8,
    },
    codeTitle: { flex: 1, fontSize: 14, fontWeight: '700', color: '#0F172A' },
    statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
    statusBadgeText: { fontSize: 10, fontWeight: '700' },
    metaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    metaItem: { width: '30%', minWidth: 95 },
    metaLabel: { fontSize: 10, color: '#94A3B8', fontWeight: '600' },
    metaValue: { fontSize: 12, color: '#334155', fontWeight: '600' },
    updatedText: { fontSize: 10, color: '#94A3B8', textAlign: 'right', marginTop: 6 },
    paginationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 10,
    },
    pageBtn: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#CBD5E1',
        backgroundColor: '#fff',
    },
    pageBtnDisabled: { opacity: 0.45 },
    pageBtnText: { fontSize: 13, fontWeight: '600', color: '#334155' },
    pageInfo: { fontSize: 12, fontWeight: '600', color: '#475569' },
});

export default SerialCodesScreen;
