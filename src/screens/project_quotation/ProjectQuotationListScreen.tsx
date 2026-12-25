import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    View,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    FlatList,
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
    approveProjectQuotation,
    deleteProjectQuotation,
    getProjectQuotationsList,
    getProjectQuotationStatus,
    rejectProjectQuotation,
    sendProjectQuotation,
} from '@/src/services/projectQuotationService';

const SEVERITY_COLORS: Record<number, { bg: string; text: string }> = {
    1: { bg: '#F0F1FA', text: '#66687A' },
    2: { bg: '#E8EAFE', text: '#1630D6' },
    3: { bg: '#FFF4E8', text: '#945900' },
    4: { bg: '#EBFAEE', text: '#0A803D' },
    7: { bg: '#F0F1FA', text: '#3B3E5C' },
    8: { bg: '#FFCDD2', text: '#C62828' },
};

const PAGE_SIZE = 20;

const ProjectQuotationListScreen: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const t = useSelector(currentScreenLangData('project_quotations'));
    const c = useSelector(currentScreenLangData('common'));
    const selectedTheme = useSelector(userTheme);
    const stores = useSelector(selectStoresGrouped);

    const [statusList, setStatusList] = useState<any[]>([]);
    const [selectedStatus, setSelectedStatus] = useState<number>(0);
    const [storeId, setStoreId] = useState<string | null>(null);
    const [searchText, setSearchText] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    const [rows, setRows] = useState<any[]>([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [pageIndex, setPageIndex] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(false);

    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        dispatch(fetchAllStores());
        (async () => {
            try {
                const res = await getProjectQuotationStatus();
                const list = Array.isArray(res?.data) ? res.data : [];
                setStatusList([{ quotation_status_id: 0, status_name: c?.all || 'All' }, ...list]);
            } catch {
                setStatusList([{ quotation_status_id: 0, status_name: c?.all || 'All' }]);
            }
        })();
    }, [dispatch]);

    const storeOptions = useMemo(() => {
        const flat: { label: string; value: string }[] = [{ label: c?.all || 'All Stores', value: '' }];
        (stores || []).forEach((group: any) => {
            (group.items || []).forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [stores, c]);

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
            const res = await getProjectQuotationsList({
                store_id: storeId || null,
                status: selectedStatus || null,
                searchValue: debouncedSearch || '',
                pageSize: PAGE_SIZE,
                pageIndex,
                sortColumn: 'created_on',
                orderBy: 'desc',
            });
            const data = res?.data || {};
            const list = Array.isArray(data.data) ? data.data : [];
            setRows((prev) => (pageIndex === 1 ? list : [...prev, ...list]));
            setTotalRecords(Number(data.totalRecords || 0));
            setTotalPages(Math.max(1, Number(data.totalPages || 1)));
        } catch (err: any) {
            Toast.show({ type: 'error', text1: err?.response?.data?.message || t.fetch_failed || 'Failed to load quotations' });
        } finally {
            setLoading(false);
        }
    }, [storeId, selectedStatus, debouncedSearch, pageIndex, t]);

    useFocusEffect(
        useCallback(() => {
            fetchList();
        }, [fetchList])
    );

    const handleAction = (type: 'delete' | 'send' | 'approve' | 'reject', row: any) => {
        const msg =
            type === 'delete'
                ? (t.confirm_delete || 'Delete this quotation?')
                : type === 'send'
                    ? (t.confirm_send || 'Send quotation via Email / WhatsApp?')
                    : type === 'approve'
                        ? (t.confirm_approve || 'Approve this quotation?')
                        : (t.confirm_reject || 'Reject this quotation?');
        Alert.alert(row.quotation_number || 'Quotation', msg, [
            { text: c?.cancel || 'Cancel', style: 'cancel' },
            {
                text: c?.yes || 'Yes',
                onPress: async () => {
                    try {
                        if (type === 'delete') {
                            await deleteProjectQuotation(row.project_quotation_id);
                            Toast.show({ type: 'success', text1: t.deleted_success || 'Quotation deleted.' });
                        } else if (type === 'send') {
                            const res = await sendProjectQuotation(row.project_quotation_id);
                            Toast.show({
                                type: 'info',
                                text1: t.send_queued || res?.data?.message || 'Message will be sent shortly via Email / WhatsApp.',
                            });
                        } else if (type === 'approve') {
                            await approveProjectQuotation(row.project_quotation_id);
                            Toast.show({ type: 'success', text1: t.approved_success || 'Quotation approved.' });
                        } else {
                            await rejectProjectQuotation(row.project_quotation_id);
                            Toast.show({ type: 'success', text1: t.rejected_success || 'Quotation rejected.' });
                        }
                        setPageIndex(1);
                        fetchList();
                    } catch (err: any) {
                        Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Operation failed.' });
                    }
                },
            },
        ]);
    };

    const canAdd = hasPermission(permissionModule.PROJECT_QUOTATIONS, permissionActions.ADD);

    const renderCard = ({ item }: { item: any }) => {
        const sev = Number(item?.config?.severity || 1);
        const bc = SEVERITY_COLORS[sev] || SEVERITY_COLORS[1];
        const canEdit = Boolean(item?.config?.edit) && hasPermission(permissionModule.PROJECT_QUOTATIONS, permissionActions.EDIT);
        const canDelete = Boolean(item?.config?.delete) && hasPermission(permissionModule.PROJECT_QUOTATIONS, permissionActions.DELETE);
        const canSend = Boolean(item?.config?.send) && hasPermission(permissionModule.PROJECT_QUOTATIONS, permissionActions.SENT);
        const canApprove = Boolean(item?.config?.approve) && hasPermission(permissionModule.PROJECT_QUOTATIONS, permissionActions.APPROVE);
        const canReject = Boolean(item?.config?.reject) && hasPermission(permissionModule.PROJECT_QUOTATIONS, permissionActions.NOTAPPROVE);

        return (
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={() =>
                    router.push({
                        pathname: ROUTES.MAIN.PROJECT_QUOTATION_FORM as any,
                        params: { id: item.project_quotation_id, mode: 'view' },
                    })
                }
            >
                <Surface style={styles.card} elevation={1}>
                    <View style={styles.cardTop}>
                        <View>
                            <Text style={styles.qNumber}>{item.quotation_number || '-'}</Text>
                            <Text style={styles.pNumber}>{item.project_number || '-'}</Text>
                        </View>
                        <View style={[styles.badge, { backgroundColor: bc.bg }]}>
                            <Text style={[styles.badgeText, { color: bc.text }]}>{item.status || '-'}</Text>
                        </View>
                    </View>
                    <Text style={styles.customerName}>{item.customer_name || '-'}</Text>
                    <View style={styles.metaRow}>
                        <Text style={styles.metaText}>{item.store_name || '-'}</Text>
                        <Text style={styles.metaAmount}>{Utils.RupeesDisplay(item.net_payable || 0)}</Text>
                    </View>
                    <View style={styles.metaRow}>
                        <Text style={styles.metaText}>
                            {item.quotation_date ? moment(item.quotation_date).format('DD/MM/YYYY') : '-'}
                        </Text>
                    </View>

                    <View style={styles.actionRow}>
                        {canEdit && (
                            <TouchableOpacity
                                style={styles.smallBtn}
                                onPress={() =>
                                    router.push({
                                        pathname: ROUTES.MAIN.PROJECT_QUOTATION_FORM as any,
                                        params: { id: item.project_quotation_id, mode: 'edit' },
                                    })
                                }
                            >
                                <Text style={styles.smallBtnText}>{c?.edit || 'Edit'}</Text>
                            </TouchableOpacity>
                        )}
                        {canSend && (
                            <TouchableOpacity style={styles.smallBtn} onPress={() => handleAction('send', item)}>
                                <Text style={styles.smallBtnText}>{Number(item.quotation_status_id) === 2 ? (t.resend || 'Resend') : (t.send || 'Send')}</Text>
                            </TouchableOpacity>
                        )}
                        {canApprove && (
                            <TouchableOpacity style={[styles.smallBtn, { borderColor: '#0A803D' }]} onPress={() => handleAction('approve', item)}>
                                <Text style={[styles.smallBtnText, { color: '#0A803D' }]}>{t.approve || 'Approve'}</Text>
                            </TouchableOpacity>
                        )}
                        {canReject && (
                            <TouchableOpacity style={[styles.smallBtn, { borderColor: '#C62828' }]} onPress={() => handleAction('reject', item)}>
                                <Text style={[styles.smallBtnText, { color: '#C62828' }]}>{t.reject || 'Reject'}</Text>
                            </TouchableOpacity>
                        )}
                        {canDelete && (
                            <TouchableOpacity style={[styles.smallBtn, { borderColor: '#C62828' }]} onPress={() => handleAction('delete', item)}>
                                <Text style={[styles.smallBtnText, { color: '#C62828' }]}>{c?.delete || 'Delete'}</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </Surface>
            </TouchableOpacity>
        );
    };

    return (
        <PermissionGuard resource={permissionModule.PROJECT_QUOTATIONS} action={permissionActions.VIEW}>
            <PageContainer title={t.project_quotations_title || 'Project Quotations'} scroll={false}>
                <View style={styles.container}>
                    <View style={styles.filterBox}>
                        <View style={styles.searchRow}>
                            <RNTextInput
                                value={searchText}
                                onChangeText={setSearchText}
                                placeholder={t.search_placeholder || 'Search quotation #, project #, customer...'}
                                placeholderTextColor="#94A3B8"
                                style={[styles.searchInput, { flex: 1 }]}
                            />
                            {canAdd && (
                                <TouchableOpacity
                                    style={[styles.addBtn, { backgroundColor: selectedTheme.primary }]}
                                    onPress={() => router.push(ROUTES.MAIN.NEW_PROJECT_QUOTATION as any)}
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

                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
                            {statusList.map((st) => {
                                const active = selectedStatus === st.quotation_status_id;
                                return (
                                    <TouchableOpacity
                                        key={st.quotation_status_id}
                                        style={[
                                            styles.tabPill,
                                            active && { backgroundColor: selectedTheme.primary, borderColor: selectedTheme.primary },
                                        ]}
                                        onPress={() => {
                                            setSelectedStatus(st.quotation_status_id);
                                            setPageIndex(1);
                                        }}
                                    >
                                        <Text style={[styles.tabText, active && { color: '#fff' }]}>{st.status_name}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                    </View>

                    <FlatList
                        data={rows}
                        keyExtractor={(item) => item.project_quotation_id}
                        renderItem={renderCard}
                        contentContainerStyle={{ padding: 12, gap: 10, paddingBottom: 32 }}
                        onEndReached={() => {
                            if (!loading && pageIndex < totalPages && rows.length < totalRecords) {
                                setPageIndex((p) => p + 1);
                            }
                        }}
                        onEndReachedThreshold={0.3}
                        ListEmptyComponent={
                            loading ? (
                                <ActivityIndicator size="large" color={selectedTheme.primary} style={{ marginTop: 40 }} />
                            ) : (
                                <Text style={styles.emptyText}>{t.no_quotations || 'No quotations found.'}</Text>
                            )
                        }
                        ListFooterComponent={
                            loading && rows.length > 0 ? (
                                <ActivityIndicator size="small" color={selectedTheme.primary} style={{ marginVertical: 12 }} />
                            ) : null
                        }
                    />
                </View>
            </PageContainer>
        </PermissionGuard>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F8FAFC' },
    filterBox: { backgroundColor: '#fff', padding: 12, gap: 8, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
    searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
    searchInput: {
        height: 40,
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 8,
        paddingHorizontal: 12,
        fontSize: 13,
        color: '#0F172A',
        backgroundColor: '#fff',
    },
    addBtn: { width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    tabRow: { gap: 8, paddingTop: 2 },
    tabPill: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#CBD5E1',
        backgroundColor: '#fff',
    },
    tabText: { fontSize: 12, fontWeight: '600', color: '#334155' },
    card: { backgroundColor: '#fff', borderRadius: 12, padding: 12, gap: 6 },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    qNumber: { fontSize: 14, fontWeight: '800', color: '#0F172A' },
    pNumber: { fontSize: 11, color: '#64748B', marginTop: 1 },
    badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
    badgeText: { fontSize: 11, fontWeight: '700' },
    customerName: { fontSize: 13, fontWeight: '600', color: '#1E293B' },
    metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    metaText: { fontSize: 12, color: '#64748B' },
    metaAmount: { fontSize: 14, fontWeight: '800', color: '#0F172A' },
    actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
    smallBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: '#CBD5E1' },
    smallBtnText: { fontSize: 11, fontWeight: '600', color: '#334155' },
    emptyText: { textAlign: 'center', color: '#94A3B8', marginTop: 40, fontSize: 13 },
});

export default ProjectQuotationListScreen;
