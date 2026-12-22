import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import AppSwitch from '@components/AppSwitch';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import { AppText as Text } from '@components/AppText';
import DataTableImage from '@/src/components/DataTableImage';
import ImagePreviewModal from '@/src/components/ImagePreviewModal';
import { useImagePreview } from '@/src/hooks/useImagePreview';
import useImageUpload from '@/src/hooks/useImageUpload';
import {
    getAllCompanyPagination,
    company_pagi,
    company_pagi_loading,
    company_pagi_records,
    activeCompany,
    updateCompanyStatusLocally,
    clearCompanyState,
    getSingleCompany,
    deleteCompanyByID,
} from '@/src/screens/company/companySlice';
import { AppDispatch, currentScreenLangData, userTheme, setGlobalLoading } from '@store';
import CommonDataTable, { GridField, CardAction } from '@components/CommonDataTable';
import { GRID_NAMES, DEFAULT_PAGINATION, activeOptions } from '@constants/common-constants';
import PageContainer from '@components/PageContainer';
import { theme } from '@theme';
import Toast from 'react-native-toast-message';
import ConfirmDialog from '@components/ConfirmDialog';
import BottomModal from '@components/BottomModal';
import { TextInput } from 'react-native-paper';
import SegmentedControl from '@components/SegmentedControl';
import { useFormik } from 'formik';
import { permissionModule, permissionActions } from '@constants/permission-constants';
import { hasPermission } from '@/src/helpers/permission-helper';
import ROUTES from '@constants/route-constants';
import Utils from '@constants/utils';
import { getCompanyGstins, getDefaultCompanyGstin } from '@/src/hooks/useGSTINVerifier';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const CompanyListScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const selectedTheme = useSelector(userTheme);
    const t = useSelector(currentScreenLangData('company')) || {};
    const c = useSelector(currentScreenLangData('common')) || {};
    const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();
    const { downloadImage, isDownloading } = useImageUpload('company');
    const userActiveOptions = activeOptions(t);
    const companies = useSelector(company_pagi);
    const isLoading = useSelector(company_pagi_loading);
    const totalRecords = useSelector(company_pagi_records);

    const [pagination, setPagination] = useState(DEFAULT_PAGINATION);
    const [searchValue, setSearchValue] = useState('');
    const [filterVisible, setFilterVisible] = useState(false);
    const [confirmVisible, setConfirmVisible] = useState(false);
    const [pendingActiveAction, setPendingActiveAction] = useState<any>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [settingsVisible, setSettingsVisible] = useState(false);
    const [selectedCompany, setSelectedCompany] = useState<any>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const loadList = useCallback(
        async (params = pagination) => {
            dispatch(setGlobalLoading(true));
            try {
                await dispatch(getAllCompanyPagination(params));
            } finally {
                dispatch(setGlobalLoading(false));
            }
        },
        []
    );

    useEffect(() => {
        loadList(pagination);
    }, [pagination, loadList]);

    const handleRefresh = async () => {
        setRefreshing(true);
        setSearchValue('');
        setPagination(DEFAULT_PAGINATION);
        loadList(DEFAULT_PAGINATION)
    };

    const handleSearchChange = (text: string) => {
        setSearchValue(text);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            setPagination((prev) => ({ ...prev, searchValue: text, pageIndex: 1 }));
        }, 500);
    };

    const handlePageChange = (page: number) => {
        setPagination((prev) => ({ ...prev, pageIndex: page }));
    };

    const handleToggleActive = (rowData: any) => {
        const targetStatus = rowData.is_active === 1 ? 0 : 1;
        setPendingActiveAction({ ...rowData, targetStatus });
        setConfirmVisible(true);
    };

    const handleDeleteConfirm = async (item: any) => {
        const res = await dispatch(deleteCompanyByID(item.company_id));
        if (deleteCompanyByID.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'Company deleted successfully' });
            loadList(pagination);
        } else {
            const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to delete Company');
            Toast.show({ type: 'error', text1: errorMsg });
        }
    };
    const executeToggleActive = async () => {
        if (!pendingActiveAction) return;
        try {
            const { company_id, targetStatus } = pendingActiveAction;
            const res: any = await dispatch(activeCompany({ company_id, is_active: targetStatus }));
            if (activeCompany.fulfilled.match(res)) {
                dispatch(updateCompanyStatusLocally({ company_id, is_active: targetStatus }));
                Toast.show({ type: 'success', text1: 'Company status updated successfully' });
            } else {
                const error = typeof (res?.payload) === 'string' ? res?.payload : (res?.payload?.message || 'Action failed');
                Toast.show({ type: 'error', text1: String(error) });
            }
        } catch (error: any) {
            Toast.show({ type: 'error', text1: error.message });
        } finally {
            setConfirmVisible(false);
            setPendingActiveAction(null);
        }
    };

    const filterFormik = useFormik({
        initialValues: {
            searchValue: pagination.searchValue,
            is_active: pagination.is_active,
        },
        onSubmit: (values) => {
            setSearchValue(values.searchValue);
            setPagination((prev) => ({ ...prev, ...values, pageIndex: 1 }));
            setFilterVisible(false);
        },
    });

    const handleClearFilter = () => {
        setSearchValue('');
        setPagination(DEFAULT_PAGINATION);
        filterFormik.setValues({
            searchValue: '',
            is_active: '2',
        });
        setFilterVisible(false);
    };

    const isFilterActive = pagination.searchValue !== '' || pagination.is_active !== '2';

    const gridColumns: GridField[] = [
        {
            field: 'company_image',
            header: t.company_image || 'Image',
            isImage: true,
            body: (item) => (
                <DataTableImage
                    images={item.company_image}
                    onPress={() => handleImageClick(item.company_image)}
                />
            ),
        },
        { field: "company_name", header: t.company_name, required: true, isTitle: true },
        { field: "fy_name", header: t.current_fy || "Current FY", body: (rowData: any) => rowData.fy_name || "-" },
        {
            field: "email",
            header: t.email,
            required: true,
            isSubtitle: true,
            body: (rowData) => (
                <Text style={{ textTransform: "lowercase" }}>{rowData.email}</Text>
            ),

        },
        {
            field: "gstin",
            header: t.gstin,
            body: (rowData: any) => {
                const gstins = getCompanyGstins(rowData);
                const defaultGstin = getDefaultCompanyGstin(rowData);
                if (!defaultGstin) return '—';
                const extraCount = gstins.length > 1 ? gstins.length - 1 : 0;
                return (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <Text style={{ fontSize: 13, color: theme.colors.onSurface, fontWeight: '600' }}>
                            {defaultGstin}
                        </Text>
                        {extraCount > 0 && (
                            <TouchableOpacity
                                onPress={() =>
                                    Toast.show({
                                        type: 'info',
                                        text1: t.gstin || 'GSTIN',
                                        text2: gstins
                                            .map((g) => `${g.gstin}${g.is_default ? ` (${t.default || 'Default'})` : ''}`)
                                            .join(', '),
                                        visibilityTime: 4000,
                                    })
                                }
                                style={{
                                    backgroundColor: selectedTheme.primary,
                                    borderRadius: 10,
                                    paddingHorizontal: 6,
                                    paddingVertical: 1,
                                }}
                            >
                                <Text style={{ fontSize: 11, fontWeight: '700', color: '#FFFFFF' }}>
                                    +{extraCount}
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                );
            },
        },
        { field: "msme_number", header: t.udyam_no || 'MSME/Udyam Registration Number', },
        { field: "address", header: t.address, },
        { field: "state", header: t.state, },
        { field: "city", header: t.city, },
        { field: "zipcode", header: t.zipcode, },
        { field: "phone", header: t.phone, },
        { field: "registration_type", header: t.registration_type, },
        { field: "interval_name", header: c.due_date_interval, body: (rowData: any) => (rowData.interval_name ? `${rowData.interval_name}` : "-") },
        { field: "due_date_charges", header: c.due_date_charges, body: (rowData: any) => (rowData.due_date_charges ? `${rowData.due_date_charges}%` : "-") },
        { field: "is_compound_interest", header: c.compound_interest, body: (rowData: any) => (rowData.is_compound_interest === 1 ? "Yes" : rowData.is_compound_interest === 0 ? "No" : "-") },
        {
            field: "active",
            header: t.active_status,
            isHeaderRight: true,
            body: (rowData) => (
                <AppSwitch
                    value={rowData.is_active === 1}
                    onValueChange={() => handleToggleActive(rowData)}
                    disabled={!hasPermission(permissionModule.COMPANIES, permissionActions.ACTIVE)}
                />
            ),
        },
        { field: "created_name", header: t.created_by },
        { field: "created_on", header: t.created_at, body: (r) => <Text>{Utils.DateFormate(r.created_on)}</Text> }
    ];

    const cardActions: CardAction[] = [
        // {
        //     label: t.settings,
        //     icon: 'cog-outline',
        //     key: 'settings',
        //     visible: () =>
        //         hasPermission(permissionModule.COMPANIES, permissionActions.STATUS) ||
        //         hasPermission(permissionModule.COMPANIES, permissionActions.TEMPLATES) ||
        //         hasPermission(permissionModule.COMPANIES, permissionActions.BANK_DETAILS) ||
        //         hasPermission(permissionModule.COMPANIES, permissionActions.ACCOUNT_SETTINGS),
        // },
        {
            label: t.bank_details,
            key: 'bank_details',
            icon: 'bank-outline' as any,
            visible: () => hasPermission(permissionModule.COMPANIES, permissionActions.BANK_DETAILS)
        },
        {
            label: t.validation || 'Validation Settings',
            key: 'validation_settings',
            icon: 'shield-check-outline' as any,
            visible: () => hasPermission(permissionModule.COMPANIES, permissionActions.ACCOUNT_SETTINGS)
        },
        {
            label: t.account_settings,
            key: 'account_settings',
            icon: 'account-cog-outline' as any,
            visible: () => hasPermission(permissionModule.COMPANIES, permissionActions.ACCOUNT_SETTINGS)
        },
        {
            label: t.status,
            key: 'status',
            icon: 'list-status' as any,
            visible: () => hasPermission(permissionModule.COMPANIES, permissionActions.STATUS)
        },
        {
            label: t.invoice_templates,
            key: 'templates',
            icon: 'file-document-edit-outline' as any,
            visible: () => hasPermission(permissionModule.COMPANIES, permissionActions.TEMPLATES)
        },
        {
            label: t.message_settings || 'Message Settings',
            key: 'message_settings',
            icon: 'whatsapp' as any,
            visible: () => hasPermission(permissionModule.COMPANIES, permissionActions.MESSAGE_SETTINGS)
        },
        {
            label: t.email_settings || 'Email Settings',
            key: 'email_settings',
            icon: 'email-outline' as any,
            visible: () => hasPermission(permissionModule.COMPANIES, permissionActions.EMAIL_SETTINGS)
        },
        {
            label: c.edit,
            icon: 'pencil-outline',
            key: 'edit',
            visible: () => hasPermission(permissionModule.COMPANIES, permissionActions.EDIT),
        },
        {
            key: 'delete',
            label: c?.delete,
            icon: 'delete-outline',
            color: theme.colors.error,
            visible: () => hasPermission(permissionModule.COMPANIES, permissionActions.DELETE)
        },
    ];

    const handleActionPress = async (key: string, item: any) => {
        switch (key) {
            case 'edit':
                dispatch(setGlobalLoading(true));
                try {
                    await dispatch(getSingleCompany(item.company_id));
                    router.push({ pathname: ROUTES.MAIN.COMPANY_FORM, params: { id: item.company_id } } as any);
                } finally {
                    dispatch(setGlobalLoading(false));
                }
                break;
            case 'bank_details':
                router.push({ pathname: ROUTES.MAIN.COMPANY_BANK_DETAILS, params: { id: item.company_id } } as any);
                break;
            case 'delete':
                handleDeleteConfirm(item);
                break;
            case 'account_settings':
                router.push({ pathname: ROUTES.MAIN.COMPANY_ACCOUNT_SETTINGS, params: { id: item.company_id } } as any);
                break;
            case 'validation_settings':
                router.push({ pathname: ROUTES.MAIN.COMPANY_VALIDATION_SETTINGS, params: { id: item.company_id } } as any);
                break;
            case 'status':
                router.push({ pathname: ROUTES.MAIN.COMPANY_STATUS, params: { id: item.company_id } } as any);
                break;
            case 'templates':
                router.push({ pathname: ROUTES.MAIN.COMPANY_INVOICE_TEMPLATE, params: { id: item.company_id } } as any);
                break;
            case 'message_settings':
                router.push({ pathname: ROUTES.MAIN.COMPANY_MESSAGE_SETTINGS, params: { id: item.company_id } } as any);
                break;
            case 'email_settings':
                router.push({ pathname: ROUTES.MAIN.COMPANY_EMAIL_SETTINGS, params: { id: item.company_id } } as any);
                break;
            case 'validation_settings':
                router.push({ pathname: ROUTES.MAIN.COMPANY_VALIDATION_SETTINGS, params: { id: item.company_id } } as any);
                break;
        }
    };

    const openFilterModal = () => {
        filterFormik.setValues({
            searchValue: pagination.searchValue,
            is_active: pagination.is_active,
        });
        setFilterVisible(true);
    };

    const handleNewPress = () => {
        dispatch(clearCompanyState());
        router.push(ROUTES.MAIN.COMPANY_FORM as any);
    }

    const settingsOptions = [
        {
            label: t.bank_details,
            icon: 'bank-outline' as any,
            visible: hasPermission(permissionModule.COMPANIES, permissionActions.BANK_DETAILS),
            onPress: () => router.push({ pathname: ROUTES.MAIN.COMPANY_BANK_DETAILS, params: { id: selectedCompany?.company_id } } as any)
        },
        {
            label: t.account_settings,
            icon: 'account-cog-outline' as any,
            visible: hasPermission(permissionModule.COMPANIES, permissionActions.ACCOUNT_SETTINGS),
            onPress: () => router.push({ pathname: ROUTES.MAIN.COMPANY_ACCOUNT_SETTINGS, params: { id: selectedCompany?.company_id } } as any)
        },
        {
            label: t.status,
            icon: 'list-status' as any,
            visible: hasPermission(permissionModule.COMPANIES, permissionActions.STATUS),
            onPress: () => router.push({ pathname: ROUTES.MAIN.COMPANY_STATUS, params: { id: selectedCompany?.company_id } } as any)
        },
        {
            label: t.templates,
            icon: 'file-document-edit-outline' as any,
            visible: hasPermission(permissionModule.COMPANIES, permissionActions.TEMPLATES),
            onPress: () => router.push({ pathname: ROUTES.MAIN.COMPANY_INVOICE_TEMPLATE, params: { id: selectedCompany?.company_id } } as any)
        },
    ];

    return (
        <PageContainer title={t.companies}>
            <CommonDataTable
                gridName={GRID_NAMES.COMPANY}
                data={companies}
                gridColumns={gridColumns}
                totalRecords={totalRecords}
                loading={isLoading}
                pagination={pagination}
                onPageChange={handlePageChange}
                searchValue={searchValue}
                searchPlaceholder={t.search_by}
                onSearchChange={handleSearchChange}
                onRefresh={handleRefresh}
                refreshing={refreshing}
                onFilterPress={openFilterModal}
                showFilter
                filterActive={isFilterActive}
                onClearFilter={handleClearFilter}
                showNewButton={hasPermission(permissionModule.COMPANIES, permissionActions.ADD)}
                onNewPress={handleNewPress}
                newButtonLabel={t.new_company}
                cardActions={cardActions}
                onActionPress={handleActionPress}
            />

            <BottomModal
                visible={filterVisible}
                onHide={() => setFilterVisible(false)}
                title={t.filter || c.filter}
                onSubmit={filterFormik.handleSubmit}
                submitLabel={c.apply || 'Apply'}
            >
                <View style={{ gap: 8 }}>
                    <View style={{ marginBottom: 4 }}>
                        <Text style={styles.fieldLabel}>{t.active_status}</Text>
                        <SegmentedControl
                            options={userActiveOptions}
                            value={filterFormik.values.is_active}
                            onSelect={(val: any) => filterFormik.setFieldValue('is_active', val)}
                            containerStyle={{ height: 38 }}
                        />
                    </View>
                </View>
            </BottomModal>


            <ConfirmDialog
                visible={confirmVisible}
                message={
                    pendingActiveAction?.targetStatus === 1
                        ? c.activate_company
                        : c.deactivate_company
                }
                onConfirm={executeToggleActive}
                onCancel={() => {
                    setConfirmVisible(false);
                    setPendingActiveAction(null);
                }}
                type="confirm"
            />
            {/* Image Preview Modal */}
            <ImagePreviewModal
                visible={imagePreview.visible}
                images={imagePreview.images}
                currentIndex={imagePreview.index}
                onClose={closeImagePreview}
                onDownload={downloadImage}
                isDownloading={isDownloading}
            />
        </PageContainer>
    );
};



export default CompanyListScreen;
