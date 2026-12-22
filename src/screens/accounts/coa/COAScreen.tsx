import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { IconButton, FAB, Searchbar, Surface } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import { AppDispatch, currentScreenLangData, setGlobalLoading, userTheme } from '@/src/store';
import { theme as globalTheme } from '@theme';
import PageContainer from '@/src/components/PageContainer';
import { permissionModule, permissionActions } from '@/src/constants/permission-constants';
import usePermission from '@/src/hooks/use-permission';
import CustomDropdown from '@/src/components/CustomDropdown';
import ConfirmDialog from '@/src/components/ConfirmDialog';
import { getAllCompany, companies as selectCompanies } from '../../company/companySlice';
import ImportDataModal from '@/src/components/ImportDataModal';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';
import { GetAccount, accountsList, accountsListLoading, DisableAccount, UploadCOAAccountExcel } from './coaSlice';
import COAEditModal from './components/COAEditModal';
import Toast from 'react-native-toast-message';
import { CommonStyles } from '@/src/styles/common-styles';
import { Utils } from '@/src/constants/utils';
import AccountDisplay from '@/src/components/AccountDisplay';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, Stack } from 'expo-router';
// @ts-ignore
import coaSample from '@/assets/POS-Account.xlsx';
interface PathItem {
    id: number;
    name: string;
}

const COAScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData('coa'));
    const c = useSelector(currentScreenLangData('common'));
    const { hasPermission } = usePermission();
    const selectedTheme = useSelector(userTheme);

    const companiesData = useSelector(selectCompanies);
    const fyOptions = useSelector(selectFinancialYearDropdown) || [];
    const accounts = useSelector(accountsList);
    const isLoading = useSelector(accountsListLoading);

    const [selectedCompany, setSelectedCompany] = useState<number | null>(null);
    const [selectedFy, setSelectedFy] = useState<number | null>(null);
    const [path, setPath] = useState<PathItem[]>([{ id: 0, name: 'Root' }]);
    const [modalVisible, setModalVisible] = useState(false);
    const [editData, setEditData] = useState<{ id: number; parentId: number; mode: 'add' | 'edit'; data?: any } | null>(null);
    const [confirmDelete, setConfirmDelete] = useState<any>(null);
    const [importVisible, setImportVisible] = useState(false);
    const [isImportLoading, setIsImportLoading] = useState(false);

    const currentParentId = path[path.length - 1].id;

    const companies = React.useMemo(() =>
        companiesData?.map(item => ({
            label: item.company_name,
            value: item.company_id
        })) || []
        , [companiesData]);

    const loadCompanies = useCallback(async () => {
        dispatch(setGlobalLoading(true));
        try {
            await dispatch(getAllCompany());
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [dispatch]);

    const loadAccounts = useCallback(async () => {
        if (selectedCompany !== null && selectedFy !== null) {
            dispatch(setGlobalLoading(true));
            try {
                await dispatch(GetAccount({ parent_id: currentParentId, company_id: selectedCompany, fy_id: selectedFy }));
            } finally {
                dispatch(setGlobalLoading(false));
            }
        }
    }, [dispatch, selectedCompany, currentParentId, selectedFy]);

    // ─── Fetch financial years on mount ──────────────────────────────────────────
    useEffect(() => {
        dispatch(fetchFinancialYearDropdown());
    }, [dispatch]);

    // ─── Auto-select first financial year ─────────────────────────────────────────
    useEffect(() => {
        if (fyOptions.length > 0 && !selectedFy) {
            setSelectedFy(fyOptions[0].fy_id);
        }
    }, [fyOptions, selectedFy]);

    useFocusEffect(
        useCallback(() => {
            loadCompanies();
            if (selectedCompany !== null && selectedFy !== null) {
                loadAccounts();
            }
        }, [loadCompanies, loadAccounts, selectedCompany, currentParentId, selectedFy])
    );

    const handleDrillDown = (item: any) => {
        if (item.is_group) {
            setPath((prev) => [...prev, { id: item.account_id, name: item.account_name }]);
        }
    };

    const handleBreadcrumb = (index: number) => {
        setPath((prev) => prev.slice(0, index + 1));
    };

    const onRefresh = () => {
        loadAccounts();
    };

    const handleDelete = async () => {
        if (confirmDelete) {
            const res = await dispatch(DisableAccount(confirmDelete.account_id));
            if (DisableAccount.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Account disabled successfully' });
                loadAccounts();
            } else {
                Toast.show({ type: 'error', text1: (res.payload as string) || 'Failed to disable account' });
            }
            setConfirmDelete(null);
        }
    };

    const handleImport = async (values: any) => {
        setIsImportLoading(true);
        try {
            const formData = new FormData();
            formData.append('file', {
                uri: values.excel_file.uri,
                name: values.excel_file.name,
                type: values.excel_file.mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            } as any);

            const res = await dispatch(UploadCOAAccountExcel({ company_id: selectedCompany!, formData }));
            if (UploadCOAAccountExcel.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Excel uploaded successfully' });
                loadAccounts();
                return true;
            } else {
                const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to upload excel');
                Toast.show({ type: 'error', text1: errorMsg });
                return false;
            }
        } catch (error) {
            Toast.show({ type: 'error', text1: 'An error occurred during import' });
            return false;
        } finally {
            setIsImportLoading(false);
        }
    };

    // Filter removed as per user request
    const filteredAccounts = accounts;

    const renderItem = ({ item }: { item: any }) => (
        <Surface style={styles.card} elevation={1}>
            <TouchableOpacity
                style={styles.cardContent}
                onPress={() => item.is_group ? handleDrillDown(item) : null}
                disabled={!item.is_group}
            >
                <View style={styles.cardInfo}>
                    <View style={CommonStyles.rowAlignCenter}>
                        <MaterialCommunityIcons
                            name={item.is_group ? "folder" : "file-outline"}
                            size={24}
                            color={item.is_group ? "#F59E0B" : "#6B7280"}
                            style={{ marginRight: 8 }}
                        />
                        <View style={{ flex: 1 }}>
                            <AccountDisplay name={item.account_name} number={item.account_number} />
                            <View style={CommonStyles.rowAlignCenter}>
                                <Text style={styles.accountType}>{item.account_type || item.root_type}</Text>
                                {item.is_group && item.child_count > 0 ? (
                                    <View style={styles.badge}>
                                        <Text style={styles.badgeText}>{item.child_count} {c.items}</Text>
                                    </View>
                                ) : null}
                            </View>
                        </View>
                        <View style={{ alignItems: 'flex-end', marginRight: 8 }}>
                            <Text style={styles.totalText}>{Utils.RupeesDisplay(item.total || 0)}</Text>
                        </View>
                    </View>
                </View>
                {item.is_group ? (
                    <MaterialCommunityIcons name="chevron-right" size={24} color="#9CA3AF" />
                ) : null}
            </TouchableOpacity>

            <View style={styles.cardActions}>
                {hasPermission(permissionModule.CHART_OF_ACCOUNTS, permissionActions.EDIT) && (
                    <IconButton
                        icon="pencil-outline"
                        size={20}
                        iconColor={globalTheme.colors.primary}
                        onPress={() => {
                            setEditData({ id: item.account_id, parentId: item.parent_id, mode: 'edit', data: item });
                            setModalVisible(true);
                        }}
                    />
                )}
                {hasPermission(permissionModule.CHART_OF_ACCOUNTS, permissionActions.DELETE) && (
                    <IconButton
                        icon="delete-outline"
                        size={20}
                        iconColor={globalTheme.colors.error}
                        onPress={() => setConfirmDelete(item)}
                    />
                )}
            </View>
        </Surface>
    );

    return (
        <PageContainer title={t.chart_of_accounts}>
            <View style={styles.container}>
                <View style={styles.headerSelection}>
                    <CustomDropdown
                        label={t.select_company}
                        value={selectedCompany}
                        options={companies}
                        onSelect={(val) => {
                            setSelectedCompany(val);
                            setPath([{ id: 0, name: 'Root' }]);
                        }}
                        placeholder={t.select_company}
                    />
                    <View style={[CommonStyles.rowAlignCenter, { marginTop: 12 }]}>
                        <View style={{ flex: 1 }}>
                            <CustomDropdown
                                label={c.financial_year || "Financial Year"}
                                value={selectedFy}
                                options={fyOptions.map((fy: any) => ({ label: fy.fy_name, value: fy.fy_id }))}
                                onSelect={(val) => {
                                    setSelectedFy(val);
                                    setPath([{ id: 0, name: 'Root' }]);
                                }}
                                placeholder={c.select_fy || "Select FY"}
                            />
                        </View>
                        {selectedCompany && hasPermission(permissionModule.CHART_OF_ACCOUNTS, permissionActions.UPLOAD) ? (
                            <TouchableOpacity
                                style={[styles.importBtn, { marginTop: 18 }]}
                                onPress={() => setImportVisible(true)}
                                activeOpacity={0.75}
                            >
                                <MaterialCommunityIcons name="file-import-outline" size={20} color={selectedTheme.primary} />
                            </TouchableOpacity>
                        ) : null}
                    </View>
                </View>

                {selectedCompany ? (
                    <View style={styles.breadcrumbContainer}>
                        <View style={styles.breadcrumbContent}>
                            {path.map((item, index) => (
                                <React.Fragment key={item.id}>
                                    <TouchableOpacity onPress={() => handleBreadcrumb(index)}>
                                        <Text style={[
                                            styles.breadcrumbText,
                                            index === path.length - 1 && { color: selectedTheme.primary, fontWeight: '700' }
                                        ]}>
                                            {index === 0 ? 'COA' : item.name}
                                        </Text>
                                    </TouchableOpacity>
                                    {index < path.length - 1 ? (
                                        <MaterialCommunityIcons name="chevron-right" size={16} color="#9CA3AF" style={{ marginHorizontal: 4 }} />
                                    ) : null}
                                </React.Fragment>
                            ))}
                        </View>
                    </View>
                ) : null}

                {selectedCompany ? (
                    <FlatList
                        data={filteredAccounts}
                        renderItem={renderItem}
                        keyboardShouldPersistTaps="handled"
                        keyExtractor={(item) => item.account_id.toString()}
                        contentContainerStyle={styles.listContent}
                        refreshControl={
                            <RefreshControl refreshing={isLoading} onRefresh={onRefresh} colors={[selectedTheme.primary]} />
                        }
                        ListEmptyComponent={
                            <View style={CommonStyles.centerContainer}>
                                <Text>{c.no_data_found}</Text>
                            </View>
                        }
                    />
                ) : (
                    <View style={CommonStyles.centerContainer} />
                )}

                {selectedCompany && hasPermission(permissionModule.CHART_OF_ACCOUNTS, permissionActions.ADD) ? (
                    <FAB
                        style={styles.fab}
                        icon="plus"
                        onPress={() => {
                            setEditData({ id: 0, parentId: currentParentId, mode: 'add' });
                            setModalVisible(true);
                        }}
                        color="white"
                    />
                ) : null}

                <COAEditModal
                    visible={modalVisible}
                    onClose={() => setModalVisible(false)}
                    onSuccess={loadAccounts}
                    companyId={selectedCompany || 0}
                    parentId={editData?.parentId || 0}
                    editId={editData?.id || 0}
                    mode={editData?.mode || 'add'}
                    initialData={editData?.data}
                />

                <ImportDataModal
                    visible={importVisible}
                    onHide={() => setImportVisible(false)}
                    title={t.upload_coa_excel}
                    sampleFileName="POS-Account.xlsx"
                    sampleAsset={coaSample}
                    onImport={handleImport}
                    isLoading={isImportLoading}
                />

                <ConfirmDialog
                    visible={!!confirmDelete}
                    message={c.delete_confirm_message}
                    onConfirm={handleDelete}
                    onCancel={() => setConfirmDelete(null)}
                />
            </View>
        </PageContainer>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
    },
    headerSelection: {
        padding: globalTheme.spacing.m,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    importBtn: {
        ...CommonStyles.rowAlignCenter,
        gap: 5,
        alignSelf: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        borderWidth: 1,
        backgroundColor: '#F0FDF9',
        borderColor: '#D1FAE5',
        marginLeft: 8,
        marginTop: 20,
    },
    breadcrumbContainer: {
        backgroundColor: '#fff',
        paddingVertical: 10,
        paddingHorizontal: globalTheme.spacing.m,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    breadcrumbContent: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
    },
    breadcrumbText: {
        fontSize: 14,
        color: '#6B7280',
        fontWeight: '500',
    },
    listContent: {
        padding: globalTheme.spacing.m,
        paddingBottom: 100,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        marginBottom: 12,
        ...CommonStyles.rowAlignCenter,
        overflow: 'hidden',
    },
    cardContent: {
        flex: 1,
        padding: 16,
        ...CommonStyles.rowSpaceBetween,
    },
    cardInfo: {
        flex: 1,
    },
    accountType: {
        fontSize: 11,
        color: '#9CA3AF',
        marginTop: 2,
    },
    totalText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#111827',
    },
    badge: {
        marginLeft: 8,
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
        alignSelf: 'center',
    },
    badgeText: {
        fontSize: 11,
        color: '#4B5563',
        fontWeight: '500',
    },
    cardActions: {
        ...CommonStyles.rowAlignCenter,
        paddingRight: 8,
        borderLeftWidth: 1,
        borderLeftColor: '#F3F4F6',
    },
    fab: {
        position: 'absolute',
        margin: 16,
        right: 0,
        bottom: 0,
        backgroundColor: globalTheme.colors.primary,
    },
});

export default COAScreen;
