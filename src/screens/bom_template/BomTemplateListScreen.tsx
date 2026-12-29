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
import { AppDispatch, currentScreenLangData, userTheme } from '@store';
import { companies, getAllCompany } from '@/src/screens/company/companySlice';
import { deleteBomTemplate, getBomTemplatesList } from '@/src/services/bomTemplateService';

const PAGE_SIZE = 20;

const BomTemplateListScreen: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const t = useSelector(currentScreenLangData('bom_template')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;
    const selectedTheme = useSelector(userTheme);
    const companyList = useSelector(companies) || [];

    const [companyId, setCompanyId] = useState<string | null>(null);
    const [searchText, setSearchText] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [rows, setRows] = useState<any[]>([]);
    const [pageIndex, setPageIndex] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(false);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        dispatch(getAllCompany());
    }, [dispatch]);

    const companyOptions = useMemo(
        () =>
            (Array.isArray(companyList) ? companyList : []).map((co: any) => ({
                label: co.company_name,
                value: co.company_id,
            })),
        [companyList]
    );

    useEffect(() => {
        if (!companyId && companyOptions.length > 0) {
            setCompanyId(companyOptions[0].value);
        }
    }, [companyId, companyOptions]);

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
            const res = await getBomTemplatesList({
                company_id: companyId || null,
                searchValue: debouncedSearch,
                pageSize: PAGE_SIZE,
                pageIndex,
                sortColumn: 'updated_on',
                orderBy: 'desc',
            });
            const data = res?.data || {};
            setRows(Array.isArray(data.data) ? data.data : []);
            setTotalPages(Math.max(1, Number(data.totalPages || 1)));
        } catch (err: any) {
            Toast.show({
                type: 'error',
                text1: err?.response?.data?.message || t.fetch_failed || 'Failed to load BOM templates.',
            });
            setRows([]);
        } finally {
            setLoading(false);
        }
    }, [companyId, debouncedSearch, pageIndex, t]);

    useFocusEffect(
        useCallback(() => {
            fetchList();
        }, [fetchList])
    );

    const canAdd = hasPermission(permissionModule.BOM_TEMPLATES, permissionActions.ADD);
    const canEdit = hasPermission(permissionModule.BOM_TEMPLATES, permissionActions.EDIT);
    const canDelete = hasPermission(permissionModule.BOM_TEMPLATES, permissionActions.DELETE);

    const confirmDelete = (row: any) => {
        Alert.alert(
            row.template_name || 'BOM Template',
            t.confirm_delete || 'Are you sure you want to delete this BOM template?',
            [
                { text: c?.cancel || 'Cancel', style: 'cancel' },
                {
                    text: c?.delete || 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteBomTemplate(row.bom_template_id);
                            Toast.show({ type: 'success', text1: t.deleted_success || 'BOM template deleted successfully.' });
                            fetchList();
                        } catch (err: any) {
                            Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Delete failed.' });
                        }
                    },
                },
            ]
        );
    };

    const renderItem = ({ item }: { item: any }) => (
        <TouchableOpacity
            activeOpacity={0.8}
            onPress={() =>
                router.push({
                    pathname: ROUTES.MAIN.BOM_TEMPLATE_FORM as any,
                    params: { id: item.bom_template_id, mode: 'view' },
                })
            }
        >
            <Surface style={styles.card} elevation={1}>
                <View style={styles.topRow}>
                    <Text style={styles.title} numberOfLines={1}>{item.template_name || '-'}</Text>
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>{Number(item.item_count || 0)} {t.components || 'Items'}</Text>
                    </View>
                </View>
                <Text style={styles.subText} numberOfLines={2}>{item.product_variant_name || '-'}</Text>
                <View style={styles.metaRow}>
                    <Text style={styles.metaText}>
                        {t.output_qty || 'Output'}: {Number(item.output_qty || 0)} {item.output_uom_code || ''}
                    </Text>
                    <Text style={styles.metaText}>
                        {item.updated_on ? moment(item.updated_on).format('DD-MM-YYYY') : '-'}
                    </Text>
                </View>
                {(canEdit || canDelete) && (
                    <View style={styles.actionsRow}>
                        {canEdit && (
                            <TouchableOpacity
                                style={styles.smallBtn}
                                onPress={() =>
                                    router.push({
                                        pathname: ROUTES.MAIN.BOM_TEMPLATE_FORM as any,
                                        params: { id: item.bom_template_id, mode: 'edit' },
                                    })
                                }
                            >
                                <Text style={styles.smallBtnText}>{c?.edit || 'Edit'}</Text>
                            </TouchableOpacity>
                        )}
                        {canDelete && (
                            <TouchableOpacity style={[styles.smallBtn, { borderColor: '#C62828' }]} onPress={() => confirmDelete(item)}>
                                <Text style={[styles.smallBtnText, { color: '#C62828' }]}>{c?.delete || 'Delete'}</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                )}
            </Surface>
        </TouchableOpacity>
    );

    return (
        <PermissionGuard resource={permissionModule.BOM_TEMPLATES} action={permissionActions.VIEW}>
            <PageContainer title={t.bom_templates_title || 'BOM Templates'}>
                <View style={styles.container}>
                    <View style={styles.filterBox}>
                        <View style={styles.searchRow}>
                            <RNTextInput
                                value={searchText}
                                onChangeText={setSearchText}
                                placeholder={t.search_placeholder || 'Search template name, variant...'}
                                placeholderTextColor="#94A3B8"
                                style={[styles.searchInput, { flex: 1 }]}
                            />
                            {canAdd && (
                                <TouchableOpacity
                                    style={[styles.addBtn, { backgroundColor: selectedTheme.primary }]}
                                    onPress={() => router.push(ROUTES.MAIN.NEW_BOM_TEMPLATE as any)}
                                >
                                    <MaterialCommunityIcons name="plus" size={22} color="#fff" />
                                </TouchableOpacity>
                            )}
                        </View>
                        <CustomDropdown
                            options={companyOptions}
                            value={companyId || ''}
                            onSelect={(v) => {
                                setCompanyId(v || null);
                                setPageIndex(1);
                            }}
                            placeholder={t.select_company || 'All Companies'}
                            dense
                            containerStyle={{ marginVertical: 0 }}
                        />
                    </View>

                    {loading ? (
                        <View style={styles.centerBox}>
                            <ActivityIndicator size="large" color={selectedTheme.primary} />
                        </View>
                    ) : (
                        <FlatList
                            data={rows}
                            keyExtractor={(item) => item.bom_template_id}
                            renderItem={renderItem}
                            contentContainerStyle={styles.listPad}
                            ListEmptyComponent={
                                <Text style={styles.emptyText}>{t.no_templates_found || 'No BOM templates found.'}</Text>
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
    listPad: { padding: 12, gap: 10 },
    centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 6 },
    topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
    title: { flex: 1, fontSize: 15, fontWeight: '700', color: '#0F172A' },
    badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 14, backgroundColor: '#F0F1FA' },
    badgeText: { fontSize: 11, fontWeight: '700', color: '#3B3E5C' },
    subText: { fontSize: 13, color: '#334155' },
    metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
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

export default BomTemplateListScreen;
