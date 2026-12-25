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
import {
    AppDispatch,
    currentScreenLangData,
    fetchAllStores,
    selectStoresGrouped,
    userTheme,
} from '@store';
import {
    approveProject,
    deleteProject,
    getProjectStatus,
    getProjectsList,
    rejectProject,
} from '@/src/services/projectService';

const SEVERITY_COLORS: Record<number, { bg: string; text: string }> = {
    1: { bg: '#F0F1FA', text: '#66687A' },
    2: { bg: '#E8EAFE', text: '#1630D6' },
    3: { bg: '#FFF4E8', text: '#945900' },
    4: { bg: '#EBFAEE', text: '#0A803D' },
    7: { bg: '#F0F1FA', text: '#3B3E5C' },
    8: { bg: '#FFCDD2', text: '#C62828' },
};

const PAGE_SIZE = 20;

const ProjectListScreen: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const t = useSelector(currentScreenLangData('projects'));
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
                const res = await getProjectStatus();
                const list = Array.isArray(res?.data) ? res.data : [];
                setStatusList([{ project_status_id: 0, status_name: c?.all || 'All' }, ...list]);
            } catch {
                setStatusList([{ project_status_id: 0, status_name: c?.all || 'All' }]);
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
            const res = await getProjectsList({
                store_id: storeId || null,
                status: selectedStatus || null,
                searchValue: debouncedSearch || '',
                pageSize: PAGE_SIZE,
                pageIndex,
                sortColumn: 'created_on',
                orderBy: 'desc',
            });
            const data = res?.data || {};
            setRows(Array.isArray(data.data) ? data.data : []);
            setTotalRecords(Number(data.totalRecords || 0));
            setTotalPages(Math.max(1, Number(data.totalPages || 1)));
        } catch (err: any) {
            Toast.show({
                type: 'error',
                text1: err?.response?.data?.message || err?.message || t.fetch_failed || 'Failed to load projects.',
            });
            setRows([]);
        } finally {
            setLoading(false);
        }
    }, [storeId, selectedStatus, debouncedSearch, pageIndex, t]);

    useFocusEffect(
        useCallback(() => {
            fetchList();
        }, [fetchList])
    );

    const confirmAction = (type: 'delete' | 'approve' | 'reject', row: any) => {
        const msg =
            type === 'delete'
                ? (t.confirm_delete || 'Are you sure you want to delete this project?')
                : type === 'approve'
                    ? (t.confirm_approve || 'Are you sure you want to approve this project?')
                    : (t.confirm_reject || 'Are you sure you want to reject this project?');
        Alert.alert(row.project_number || t.projects_title || 'Project', msg, [
            { text: c?.cancel || 'Cancel', style: 'cancel' },
            {
                text: c?.yes || 'Yes',
                onPress: async () => {
                    try {
                        if (type === 'delete') {
                            await deleteProject(row.project_id);
                            Toast.show({ type: 'success', text1: t.deleted_success || 'Project deleted.' });
                        } else if (type === 'approve') {
                            await approveProject(row.project_id);
                            Toast.show({ type: 'success', text1: t.approved_success || 'Project approved.' });
                        } else {
                            await rejectProject(row.project_id);
                            Toast.show({ type: 'success', text1: t.rejected_success || 'Project rejected.' });
                        }
                        fetchList();
                    } catch (err: any) {
                        Toast.show({
                            type: 'error',
                            text1: err?.response?.data?.message || err?.message || 'Operation failed.',
                        });
                    }
                },
            },
        ]);
    };

    const renderCard = ({ item }: { item: any }) => {
        const sev = Number(item?.config?.severity || 1);
        const badgeStyle = SEVERITY_COLORS[sev] || SEVERITY_COLORS[1];
        const canEdit = Boolean(item?.config?.edit) && hasPermission(permissionModule.PROJECTS, permissionActions.EDIT);
        const canDelete = Boolean(item?.config?.delete) && hasPermission(permissionModule.PROJECTS, permissionActions.DELETE);
        const canApprove = Boolean(item?.config?.approve) && hasPermission(permissionModule.PROJECTS, permissionActions.APPROVE);
        const canReject = Boolean(item?.config?.reject) && hasPermission(permissionModule.PROJECTS, permissionActions.NOTAPPROVE);

        return (
            <TouchableOpacity
                activeOpacity={0.85}
                onPress={() =>
                    router.push({
                        pathname: ROUTES.MAIN.PROJECT_FORM as any,
                        params: { id: item.project_id, mode: 'view' },
                    })
                }
            >
                <Surface style={styles.card} elevation={1}>
                    <View style={styles.cardHeader}>
                        <Text style={[styles.projNumber, { color: selectedTheme.primary }]}>
                            {item.project_number || '-'}
                        </Text>
                        <View style={[styles.badge, { backgroundColor: badgeStyle.bg }]}>
                            <Text style={[styles.badgeText, { color: badgeStyle.text }]}>
                                {item.status || '-'}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.infoRow}>
                        <Text style={styles.customerName}>{item.customer_name || '-'}</Text>
                        {!!item.phone_no && <Text style={styles.subText}>{item.phone_no}</Text>}
                    </View>

                    <View style={styles.metaRow}>
                        <View style={styles.metaItem}>
                            <Text style={styles.metaLabel}>{t.store || 'Store'}</Text>
                            <Text style={styles.metaVal} numberOfLines={1}>{item.store_name || '-'}</Text>
                        </View>
                        <View style={styles.metaItem}>
                            <Text style={styles.metaLabel}>{t.project_date || 'Date'}</Text>
                            <Text style={styles.metaVal}>
                                {item.project_date ? moment(item.project_date).format('DD-MM-YYYY') : '-'}
                            </Text>
                        </View>
                        <View style={styles.metaItem}>
                            <Text style={styles.metaLabel}>{t.delivery_date || 'Delivery'}</Text>
                            <Text style={styles.metaVal}>
                                {item.delivery_date ? moment(item.delivery_date).format('DD-MM-YYYY') : '-'}
                            </Text>
                        </View>
                        <View style={styles.metaItem}>
                            <Text style={styles.metaLabel}>{t.items || 'Items'}</Text>
                            <Text style={styles.metaVal}>{item.item_count ?? 0}</Text>
                        </View>
                    </View>

                    {(canEdit || canDelete || canApprove || canReject) && (
                        <View style={styles.actionRow}>
                            {canEdit && (
                                <TouchableOpacity
                                    style={styles.actionBtn}
                                    onPress={() =>
                                        router.push({
                                            pathname: ROUTES.MAIN.PROJECT_FORM as any,
                                            params: { id: item.project_id, mode: 'edit' },
                                        })
                                    }
                                >
                                    <MaterialCommunityIcons name="pencil-outline" size={16} color="#1D4ED8" />
                                    <Text style={[styles.actionText, { color: '#1D4ED8' }]}>{c?.edit || 'Edit'}</Text>
                                </TouchableOpacity>
                            )}
                            {canApprove && (
                                <TouchableOpacity style={styles.actionBtn} onPress={() => confirmAction('approve', item)}>
                                    <MaterialCommunityIcons name="check-circle-outline" size={16} color="#0A803D" />
                                    <Text style={[styles.actionText, { color: '#0A803D' }]}>{t.approve || 'Approve'}</Text>
                                </TouchableOpacity>
                            )}
                            {canReject && (
                                <TouchableOpacity style={styles.actionBtn} onPress={() => confirmAction('reject', item)}>
                                    <MaterialCommunityIcons name="close-circle-outline" size={16} color="#945900" />
                                    <Text style={[styles.actionText, { color: '#945900' }]}>{t.reject || 'Reject'}</Text>
                                </TouchableOpacity>
                            )}
                            {canDelete && (
                                <TouchableOpacity style={styles.actionBtn} onPress={() => confirmAction('delete', item)}>
                                    <MaterialCommunityIcons name="delete-outline" size={16} color="#C62828" />
                                    <Text style={[styles.actionText, { color: '#C62828' }]}>{c?.delete || 'Delete'}</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    )}
                </Surface>
            </TouchableOpacity>
        );
    };

    return (
        <PermissionGuard resource={permissionModule.PROJECTS} action={permissionActions.VIEW}>
            <PageContainer
                title={t.projects_title || 'Projects'}
                scroll={false}
                headerRight={
                    hasPermission(permissionModule.PROJECTS, permissionActions.ADD) ? (
                        <TouchableOpacity
                            style={[styles.newBtn, { backgroundColor: selectedTheme.primary }]}
                            onPress={() => router.push(ROUTES.MAIN.NEW_PROJECT as any)}
                        >
                            <MaterialCommunityIcons name="plus" size={18} color="#fff" />
                            <Text style={styles.newBtnText}>{t.new_project || 'New'}</Text>
                        </TouchableOpacity>
                    ) : undefined
                }
            >
                <View style={styles.filterBox}>
                    <RNTextInput
                        value={searchText}
                        onChangeText={setSearchText}
                        placeholder={t.search_placeholder || 'Search project #, customer, phone...'}
                        placeholderTextColor="#94A3B8"
                        style={styles.searchInput}
                    />
                    <CustomDropdown
                        options={storeOptions}
                        value={storeId || ''}
                        onSelect={(val) => {
                            setStoreId(val || null);
                            setPageIndex(1);
                        }}
                        placeholder={t.select_store || 'All Stores'}
                        dense
                        containerStyle={{ marginVertical: 0, marginTop: 8 }}
                    />
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                        {statusList.map((st) => {
                            const active = selectedStatus === st.project_status_id;
                            return (
                                <TouchableOpacity
                                    key={st.project_status_id}
                                    onPress={() => {
                                        setSelectedStatus(st.project_status_id);
                                        setPageIndex(1);
                                    }}
                                    style={[
                                        styles.chip,
                                        active && { backgroundColor: selectedTheme.primary, borderColor: selectedTheme.primary },
                                    ]}
                                >
                                    <Text style={[styles.chipText, active && { color: '#fff' }]}>
                                        {st.status_name}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                </View>

                {loading ? (
                    <View style={styles.centerBox}>
                        <ActivityIndicator size="large" color={selectedTheme.primary} />
                    </View>
                ) : (
                    <FlatList
                        data={rows}
                        keyExtractor={(it) => String(it.project_id)}
                        renderItem={renderCard}
                        refreshing={loading}
                        onRefresh={fetchList}
                        contentContainerStyle={{ padding: 12, paddingBottom: 28 }}
                        ListEmptyComponent={
                            <View style={styles.centerBox}>
                                <MaterialCommunityIcons name="briefcase-outline" size={42} color="#94A3B8" />
                                <Text style={styles.emptyText}>{t.no_projects || 'No projects found.'}</Text>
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
    newBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        gap: 4,
    },
    newBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
    filterBox: {
        backgroundColor: '#fff',
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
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
    chipRow: { flexDirection: 'row', gap: 6, paddingTop: 10 },
    chip: {
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#CBD5E1',
        backgroundColor: '#F8FAFC',
    },
    chipText: { fontSize: 11, fontWeight: '700', color: '#334155' },
    centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 36, gap: 10 },
    emptyText: { fontSize: 14, color: '#64748B' },
    card: { backgroundColor: '#fff', borderRadius: 10, padding: 12, marginBottom: 10 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
    projNumber: { fontSize: 14, fontWeight: '700' },
    badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 14 },
    badgeText: { fontSize: 11, fontWeight: '600' },
    infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    customerName: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
    subText: { fontSize: 12, color: '#64748B' },
    metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, backgroundColor: '#F8FAFC', padding: 8, borderRadius: 8 },
    metaItem: { width: '22%', minWidth: 70 },
    metaLabel: { fontSize: 10, color: '#94A3B8', fontWeight: '600' },
    metaVal: { fontSize: 11, color: '#334155', fontWeight: '700' },
    actionRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginTop: 8,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: 2 },
    actionText: { fontSize: 12, fontWeight: '600' },
    paginationRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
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

export default ProjectListScreen;
