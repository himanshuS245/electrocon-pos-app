import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    View,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    TextInput as RNTextInput,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Surface } from 'react-native-paper';
import moment from 'moment';
import Toast from 'react-native-toast-message';

import PageContainer from '@components/PageContainer';
import PermissionGuard from '@components/PermissionGuard';
import CustomDropdown from '@components/CustomDropdown';
import { AppText as Text } from '@components/AppText';
import { ROUTES } from '@constants/route-constants';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { hasPermission } from '@/src/helpers/permission-helper';
import { Utils } from '@/src/services';
import {
    AppDispatch,
    currentScreenLangData,
    fetchAllStores,
    selectStoresGrouped,
    userTheme,
} from '@store';
import {
    completeProduction,
    deleteProduction,
    getProductionsList,
} from '@/src/services/productionService';

const STATUS_TABS = ['ALL', 'DRAFT', 'COMPLETED'] as const;
const PAGE_SIZE = 20;

const ProductionListScreen: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const t = useSelector(currentScreenLangData('production')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;
    const selectedTheme = useSelector(userTheme);
    const stores = useSelector(selectStoresGrouped);

    const [storeId, setStoreId] = useState<string | null>(null);
    const [statusTab, setStatusTab] = useState<string>('ALL');
    const [searchText, setSearchText] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [rows, setRows] = useState<any[]>([]);
    const [pageIndex, setPageIndex] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(false);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        dispatch(fetchAllStores());
    }, [dispatch]);

    const storeOptions = useMemo(() => {
        const flat: { label: string; value: string }[] = [];
        (stores || []).forEach((g: any) => {
            (g.items || []).forEach((s: any) => {
                flat.push({ label: `${g.label} - ${s.store_name}`, value: s.store_id });
            });
        });
        return flat;
    }, [stores]);

    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            setDebouncedSearch(searchText.trim());
            setPageIndex(1);
        }, 350);
        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current);
        };
    }, [searchText]);

    const fetchList = useCallback(async () => {
        setLoading(true);
        try {
            const res = await getProductionsList({
                store_id: storeId || null,
                status: statusTab === 'ALL' ? null : statusTab,
                searchValue: debouncedSearch,
                pageSize: PAGE_SIZE,
                pageIndex,
                sortColumn: 'created_on',
                orderBy: 'desc',
            });
            const data = res?.data || {};
            setRows(Array.isArray(data.data) ? data.data : []);
            setTotalPages(Math.max(1, Number(data.totalPages || 1)));
        } catch (err: any) {
            Toast.show({
                type: 'error',
                text1: err?.response?.data?.message || t.fetch_failed || 'Failed to load productions.',
            });
            setRows([]);
        } finally {
            setLoading(false);
        }
    }, [storeId, statusTab, debouncedSearch, pageIndex, t]);

    useFocusEffect(
        useCallback(() => {
            fetchList();
        }, [fetchList])
    );

    const canAdd = hasPermission(permissionModule.PRODUCTION, permissionActions.ADD);
    const canEdit = hasPermission(permissionModule.PRODUCTION, permissionActions.EDIT);
    const canDelete = hasPermission(permissionModule.PRODUCTION, permissionActions.DELETE);
    const canComplete = hasPermission(permissionModule.PRODUCTION, permissionActions.APPROVE);

    const handleAction = (type: 'delete' | 'complete', row: any) => {
        const msg =
            type === 'delete'
                ? (t.confirm_delete || 'Are you sure you want to delete this Draft production?')
                : (t.confirm_complete || 'Complete this production? Raw materials will be deducted and finished goods added to stock. This cannot be undone.');
        Alert.alert(row.production_number || 'Production', msg, [
            { text: c?.cancel || 'Cancel', style: 'cancel' },
            {
                text: type === 'delete' ? (c?.delete || 'Delete') : (t.complete_production || 'Complete'),
                style: type === 'delete' ? 'destructive' : 'default',
                onPress: async () => {
                    try {
                        if (type === 'delete') {
                            await deleteProduction(row.production_id);
                            Toast.show({ type: 'success', text1: t.deleted_success || 'Production deleted.' });
                        } else {
                            await completeProduction(row.production_id);
                            Toast.show({ type: 'success', text1: t.completed_success || 'Production completed and added to stock.' });
                        }
                        fetchList();
                    } catch (err: any) {
                        Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Operation failed.' });
                    }
                },
            },
        ]);
    };

    const getTabLabel = (tab: string) => {
        if (tab === 'DRAFT') return t.status_draft || 'Draft';
        if (tab === 'COMPLETED') return t.status_completed || 'Completed';
        return c?.all || 'All';
    };

    const renderItem = ({ item }: { item: any }) => {
        const isCompleted = item.status === 'COMPLETED';
        const totalCost = Number(item.total_input_cost || 0) + Number(item.additional_cost || 0);
        return (
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={() =>
                    router.push({
                        pathname: ROUTES.MAIN.PRODUCTION_FORM as any,
                        params: { id: item.production_id, mode: 'view' },
                    })
                }
            >
                <Surface style={styles.card} elevation={1}>
                    <View style={styles.topRow}>
                        <Text style={styles.pNumber}>{item.production_number || '-'}</Text>
                        <View style={[styles.badge, isCompleted ? styles.badgeDone : styles.badgeDraft]}>
                            <Text style={[styles.badgeText, isCompleted ? styles.badgeDoneText : styles.badgeDraftText]}>
                                {isCompleted ? (t.status_completed || 'Completed') : (t.status_draft || 'Draft')}
                            </Text>
                        </View>
                    </View>
                    {!!item.output_summary && (
                        <Text style={styles.outputText} numberOfLines={2}>{item.output_summary}</Text>
                    )}
                    <View style={styles.metaRow}>
                        <Text style={styles.metaText}>{item.store_name || '-'}</Text>
                        <Text style={styles.metaText}>
                            {item.production_date ? moment(item.production_date).format('DD-MM-YYYY') : '-'}
                        </Text>
                    </View>
                    <View style={styles.metaRow}>
                        <Text style={styles.metaText}>
                            {item.bom_number ? `${t.bom_ref || 'BOM'}: ${item.bom_number}` : `${t.total_cost || 'Cost'}: ${Utils.RupeesDisplay(totalCost)}`}
                        </Text>
                        <Text style={styles.metaText}>
                            {Number(item.input_count || 0)} In → {Number(item.output_count || 0)} Out
                        </Text>
                    </View>
                    {!isCompleted && (canEdit || canComplete || canDelete) && (
                        <View style={styles.actionsRow}>
                            {canEdit && (
                                <TouchableOpacity
                                    style={styles.smallBtn}
                                    onPress={() =>
                                        router.push({
                                            pathname: ROUTES.MAIN.PRODUCTION_FORM as any,
                                            params: { id: item.production_id, mode: 'edit' },
                                        })
                                    }
                                >
                                    <Text style={styles.smallBtnText}>{c?.edit || 'Edit'}</Text>
                                </TouchableOpacity>
                            )}
                            {canComplete && (
                                <TouchableOpacity
                                    style={[styles.smallBtn, { borderColor: '#0A803D' }]}
                                    onPress={() => handleAction('complete', item)}
                                >
                                    <Text style={[styles.smallBtnText, { color: '#0A803D' }]}>{t.complete || 'Complete'}</Text>
                                </TouchableOpacity>
                            )}
                            {canDelete && (
                                <TouchableOpacity
                                    style={[styles.smallBtn, { borderColor: '#C62828' }]}
                                    onPress={() => handleAction('delete', item)}
                                >
                                    <Text style={[styles.smallBtnText, { color: '#C62828' }]}>{c?.delete || 'Delete'}</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    )}
                </Surface>
            </TouchableOpacity>
        );
    };

    return (
        <PermissionGuard resource={permissionModule.PRODUCTION} action={permissionActions.VIEW}>
            <PageContainer title={t.production_title || 'Production'}>
                <View style={styles.container}>
                    <View style={styles.filterBox}>
                        <View style={styles.searchRow}>
                            <RNTextInput
                                value={searchText}
                                onChangeText={setSearchText}
                                placeholder={t.search_placeholder || 'Search PRD #, BOM #, remarks...'}
                                placeholderTextColor="#94A3B8"
                                style={[styles.searchInput, { flex: 1 }]}
                            />
                            {canAdd && (
                                <TouchableOpacity
                                    style={[styles.addBtn, { backgroundColor: selectedTheme.primary }]}
                                    onPress={() => router.push(ROUTES.MAIN.NEW_PRODUCTION as any)}
                                >
                                    <MaterialCommunityIcons name="plus" size={22} color="#fff" />
                                </TouchableOpacity>
                            )}
                        </View>
                        <CustomDropdown
                            options={storeOptions}
                            value={storeId || ''}
                            onSelect={(v) => {
                                setStoreId(v || null);
                                setPageIndex(1);
                            }}
                            placeholder={t.select_store || 'All Stores'}
                            dense
                            containerStyle={{ marginVertical: 0 }}
                        />
                        <View style={styles.tabRow}>
                            {STATUS_TABS.map((tab) => {
                                const active = statusTab === tab;
                                return (
                                    <TouchableOpacity
                                        key={tab}
                                        style={[
                                            styles.tabChip,
                                            active && { backgroundColor: selectedTheme.primary, borderColor: selectedTheme.primary },
                                        ]}
                                        onPress={() => {
                                            setStatusTab(tab);
                                            setPageIndex(1);
                                        }}
                                    >
                                        <Text style={[styles.tabChipText, active && { color: '#fff' }]}>
                                            {getTabLabel(tab)}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>

                    {loading ? (
                        <View style={styles.centerBox}>
                            <ActivityIndicator size="large" color={selectedTheme.primary} />
                        </View>
                    ) : (
                        <FlatList
                            data={rows}
                            keyExtractor={(item) => item.production_id}
                            renderItem={renderItem}
                            contentContainerStyle={styles.listPad}
                            ListEmptyComponent={
                                <Text style={styles.emptyText}>{t.no_productions_found || 'No production orders found.'}</Text>
                            }
                            ListFooterComponent={
                                totalPages > 1 ? (
                                    <View style={styles.pagerRow}>
                                        <TouchableOpacity
                                            disabled={pageIndex <= 1}
                                            style={[styles.pagerBtn, pageIndex <= 1 && { opacity: 0.4 }]}
                                            onPress={() => setPageIndex((p) => Math.max(1, p - 1))}
                                        >
                                            <Text style={styles.pagerText}>{c?.prev || 'Prev'}</Text>
                                        </TouchableOpacity>
                                        <Text style={styles.pagerInfo}>{pageIndex} / {totalPages}</Text>
                                        <TouchableOpacity
                                            disabled={pageIndex >= totalPages}
                                            style={[styles.pagerBtn, pageIndex >= totalPages && { opacity: 0.4 }]}
                                            onPress={() => setPageIndex((p) => Math.min(totalPages, p + 1))}
                                        >
                                            <Text style={styles.pagerText}>{c?.next || 'Next'}</Text>
                                        </TouchableOpacity>
                                    </View>
                                ) : undefined
                            }
                        />
                    )}
                </View>
            </PageContainer>
        </PermissionGuard>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    filterBox: { padding: 12, gap: 8, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
    searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    searchInput: { height: 40, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 12, fontSize: 13, color: '#0F172A', backgroundColor: '#F8FAFC' },
    addBtn: { width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    tabRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
    tabChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#F8FAFC' },
    tabChipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
    listPad: { padding: 12, gap: 10 },
    centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 6 },
    topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
    pNumber: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
    badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 14 },
    badgeDraft: { backgroundColor: '#F0F1FA' },
    badgeDone: { backgroundColor: '#EBFAEE' },
    badgeText: { fontSize: 11, fontWeight: '700' },
    badgeDraftText: { color: '#3B3E5C' },
    badgeDoneText: { color: '#0A803D' },
    outputText: { fontSize: 13, color: '#334155', fontWeight: '600' },
    metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    metaText: { fontSize: 11, color: '#64748B' },
    actionsRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
    smallBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 6, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#fff' },
    smallBtnText: { fontSize: 12, fontWeight: '600', color: '#334155' },
    emptyText: { textAlign: 'center', color: '#94A3B8', fontSize: 13, paddingVertical: 32 },
    pagerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 14, paddingVertical: 12 },
    pagerBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 6, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#fff' },
    pagerText: { fontSize: 12, fontWeight: '600', color: '#334155' },
    pagerInfo: { fontSize: 12, color: '#475569', fontWeight: '600' },
});

export default ProductionListScreen;
