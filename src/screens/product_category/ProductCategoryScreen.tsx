import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TextInput } from 'react-native';
import AppSwitch from '@components/AppSwitch';
import { AppText as Text } from '@components/AppText';
import { useDispatch, useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import PageContainer from '@components/PageContainer';
import CommonDataTable, { CardAction, GridField } from '@components/CommonDataTable';
import ConfirmDialog from '@components/ConfirmDialog';
import CustomDropdown from '@components/CustomDropdown';
import { activeOptions, DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';

import { AppDispatch, currentScreenLangData, userTheme, setGlobalLoading } from '@store';
import { theme } from '@theme';
import {
    getAllProductCatPagination,
    activeProductCat,
    deleteProductCategory,
    updateCategoryStatusLocally,
    importCategoryAsyncThunk,
    product_cats_pagi,
    product_cats_pagi_records,
    product_cats_pagi_loading,
    getProductCatById
} from './product_category_slice';
import ProductCategoryEditModal from './components/ProductCategoryEditModal';
import { Utils } from '@/src/constants/utils';
import BottomModal from '@/src/components/BottomModal';
import SegmentedControl from '@/src/components/SegmentedControl';
import PermissionGuard from '@/src/components/PermissionGuard';
import { permissionModule, permissionActions } from '@/src/constants/permission-constants';
import usePermission from '@/src/hooks/use-permission';
import ToggleLongText from '@/src/components/ToggleLongText';
import { CommonStyles } from '@/src/styles/common-styles';

// @ts-ignore
import pcategorySample from '@assets/pcategory_import_sample.xlsx';

const ProductCategoryScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const t = useSelector(currentScreenLangData('product_category'));
    const c = useSelector(currentScreenLangData('common'));
    const { hasPermission } = usePermission();

    const [pagination, setPagination] = useState(DEFAULT_PAGINATION);
    const [searchValue, setSearchValue] = useState('');
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [editVisible, setEditVisible] = useState(false);
    const [filterVisible, setFilterVisible] = useState(false);
    const [filterActiveStatus, setFilterActiveStatus] = useState<string>('2');
    const [filterSearchValue, setFilterSearchValue] = useState<string>('');
    const [refreshing, setRefreshing] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState<any>(null);
    const [confirmStatus, setConfirmStatus] = useState<any>(null);
    const [isEdit, setIsEdit] = useState(false);
    const [editId, setEditId] = useState<number | null>(null);

    const data = useSelector(product_cats_pagi);
    const totalRecords = useSelector(product_cats_pagi_records);
    const isLoading = useSelector(product_cats_pagi_loading);
    const selectedTheme = useSelector(userTheme);
    const userActiveOptions = activeOptions(t);

    // ─── Fetch list ───────────────────────────────────────────────────────────
    const loadList = useCallback(async (params = pagination) => {
        dispatch(setGlobalLoading(true));
        try {
            await dispatch(getAllProductCatPagination(params));
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [dispatch]);

    useEffect(() => {
        loadList(pagination);
    }, [pagination]);

    const columns: GridField[] = [
        { field: 'category_name', header: t.product_cat || 'Category Name', required: true, isTitle: true },
        { field: 'type', header: t.type || 'Type', required: true, isSubtitle: true },
        { field: 'code', header: t.code || 'Code' },
        { field: 'rate', header: t.rate || 'Rate', body: (r: any) => `${r.rate ? `${r.rate}%` : '-'}` },
        {
            field: 'description',
            header: t.description || 'Description',
            body: (rowData: any) => <ToggleLongText text={rowData.description} />,
        },
        {
            field: 'active',
            header: t.active,
            isHeaderRight: true,
            body: (item: any) => (
                <AppSwitch
                    value={item.is_active === 1}
                    disabled={!hasPermission(permissionModule.PRODUCT_CATEGORY, permissionActions.ACTIVE)}
                    onValueChange={() => handleToggleStatus(item)}
                />
            )
        },
        { field: 'created_name', header: t.created_by || 'Created By' },
        {
            field: 'created_at',
            header: t.created_at || 'Created At',
            body: (item: any) => Utils.DateFormate(item.created_on),
        },
    ];

    // ─── Search with debounce ─────────────────────────────────────────────────
    const handleSearchChange = (text: string) => {
        setSearchValue(text);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            setPagination((prev) => ({ ...prev, searchValue: text, pageIndex: 1 }));
        }, 500);
    };

    // ─── Pagination ───────────────────────────────────────────────────────────
    const handlePageChange = (page: number) => {
        setPagination((prev) => ({ ...prev, pageIndex: page, first: (page - 1) * prev.pageSize }));
    };

    // ─── Filter ───────────────────────────────────────────────────────────────
    const handleFilterSubmit = () => {
        setSearchValue(filterSearchValue);
        setPagination((prev) => ({
            ...prev,
            searchValue: filterSearchValue,
            is_active: filterActiveStatus,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const handleClearFilter = () => {
        setFilterSearchValue('');
        setFilterActiveStatus('2');
        setSearchValue('');
        setPagination((prev) => ({
            ...DEFAULT_PAGINATION,
            searchValue: '',
            is_active: '2',
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const isFilterActive = pagination.searchValue !== '' || pagination.is_active !== '2';

    // ─── New / Edit ───────────────────────────────────────────────────────────
    const handleNew = () => {
        setIsEdit(false);
        setEditId(null);
        setEditVisible(true);
    };

    const handleEdit = async (item: any) => {
        setIsEdit(true);
        setEditId(item.category_id);
        await dispatch(getProductCatById(item.category_id));
        setEditVisible(true);
    };

    // ─── Delete ───────────────────────────────────────────────────────────────
    const handleDelete = async (item: any) => {
        const res = await dispatch(deleteProductCategory(item.category_id));
        if (deleteProductCategory.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'Category deleted successfully' });
            loadList(pagination);
        } else {
            const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to delete category');
            Toast.show({ type: 'error', text1: errorMsg });
        }
    };

    // ─── Toggle Status ────────────────────────────────────────────────────────
    const handleStatusConfirm = async () => {
        if (!confirmStatus) return;
        const payload = { category_id: confirmStatus.category_id, is_active: confirmStatus.targetStatus };
        const res = await dispatch(activeProductCat(payload));
        setConfirmStatus(null);
        if (activeProductCat.fulfilled.match(res)) {
            dispatch(updateCategoryStatusLocally(payload));
            Toast.show({ type: 'success', text1: `Category ${payload.is_active === 1 ? 'activated' : 'deactivated'} successfully` });
        } else {
            const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to update category status');
            Toast.show({ type: 'error', text1: errorMsg });
        }
    };

    const handleToggleStatus = (item: any) => {
        setConfirmStatus({
            ...item,
            targetStatus: item.is_active === 1 ? 0 : 1,
        });
    };

    // ─── Refresh ──────────────────────────────────────────────────────────────
    const handleRefresh = async () => {
        setRefreshing(true);
        setSearchValue('');
        setFilterSearchValue('');
        setFilterActiveStatus('2');
        setPagination(DEFAULT_PAGINATION);
        try {
            await dispatch(getAllProductCatPagination(DEFAULT_PAGINATION));
        } finally {
            setRefreshing(false);
        }
    };

    // ─── Card action handler ──────────────────────────────────────────────────
    const handleCardAction = (key: string, item: any) => {
        if (key === 'edit') handleEdit(item);
        else if (key === 'delete') handleDelete(item);
    };

    const handleImportCategory = async (values: any) => {
        try {
            const formData = new FormData();
            formData.append('excel', {
                uri: values.excel_file.uri,
                name: values.excel_file.name || 'import.xlsx',
                type: values.excel_file.mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            } as any);

            const res = await dispatch(importCategoryAsyncThunk(formData));
            if (importCategoryAsyncThunk.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: t?.import_category || 'Category imported successfully' });
                loadList(pagination);
                return true;
            } else {
                const error = res.payload as any;
                Toast.show({
                    type: 'error',
                    text1: 'Import Failed',
                    text2: typeof error === 'string' ? error : (error?.message || (Array.isArray(error?.errors) ? error.errors[0] : 'Check your excel file'))
                });
                return false;
            }
        } catch (error: any) {
            Toast.show({ type: 'error', text1: error?.message || 'Failed to import Category' });
            return false;
        }
    };

    const cardActions: CardAction[] = [];
    if (hasPermission(permissionModule.PRODUCT_CATEGORY, permissionActions.EDIT)) {
        cardActions.push({ key: 'edit', label: t.edit_product_cat || 'Edit', icon: 'pencil-outline', color: theme.colors.primary });
    }
    if (hasPermission(permissionModule.PRODUCT_CATEGORY, permissionActions.DELETE)) {
        cardActions.push({ key: 'delete', label: c.delete, icon: 'delete-outline', color: theme.colors.error });
    }

    return (
        <PermissionGuard resource={permissionModule.PRODUCT_CATEGORY} action={permissionActions.VIEW}>
            <View style={[styles.screen, { paddingBottom: insets.bottom }]}>
                <PageContainer title={t.product_cat || 'Product Category'}>
                    <CommonDataTable
                        gridName={GRID_NAMES.PRODUCT_CATEGORY}
                        data={data}
                        totalRecords={totalRecords}
                        loading={isLoading}
                        gridColumns={columns}
                        keyExtractor={(item: any) => String(item.category_id)}
                        emptyMessage={t?.no_records_found || 'No records found'}
                        searchValue={searchValue}
                        onSearchChange={handleSearchChange}
                        searchPlaceholder={t.search_by}
                        showNewButton={hasPermission(permissionModule.PRODUCT_CATEGORY, permissionActions.ADD)}
                        newButtonLabel={t.new_product_cat}
                        onNewPress={handleNew}
                        showFilter={true}
                        onFilterPress={() => {
                            setFilterSearchValue(searchValue);
                            setFilterActiveStatus(pagination.is_active || '2');
                            setFilterVisible(true);
                        }}
                        filterActive={isFilterActive}
                        onClearFilter={handleClearFilter}
                        showRefresh={false}
                        refreshing={refreshing}
                        onRefresh={handleRefresh}
                        pagination={pagination}
                        onPageChange={handlePageChange}
                        rowsPerPage={pagination.pageSize}
                        cardActions={cardActions}
                        onActionPress={handleCardAction}
                        showImportButton={hasPermission(permissionModule.PRODUCT_CATEGORY, permissionActions.IMPORT)}
                        onImport={handleImportCategory}
                        sampleFileName="pcategory_import_sample.xlsx"
                        sampleAsset={pcategorySample}
                        importModalTitle={t.import_category}
                    />
                </PageContainer>

                <ProductCategoryEditModal
                    visible={editVisible}
                    onHide={() => setEditVisible(false)}
                    isEdit={isEdit}
                    editId={editId}
                    onSuccess={() => {
                        setEditVisible(false);
                        loadList(pagination);
                    }}
                />


                <ConfirmDialog
                    visible={!!confirmStatus}
                    type="confirm"
                    message={confirmStatus?.targetStatus === 1 ? c.confirm_activate_product_category : c.confirm_deactivate_product_category}
                    onConfirm={handleStatusConfirm}
                    onCancel={() => setConfirmStatus(null)}
                />

                <BottomModal
                    visible={filterVisible}
                    onHide={() => setFilterVisible(false)}
                    title={t?.filter || 'Filter'}
                    onSubmit={handleFilterSubmit}
                    onCancel={handleClearFilter}
                    submitLabel={c?.apply || 'Apply'}
                    cancelLabel={c?.clear || 'Clear'}
                >
                    <View style={{ paddingBottom: 8 }}>
                        <View style={{ marginBottom: 0 }}>
                            <Text style={[CommonStyles.fieldLabel, { fontSize: 13, marginBottom: 6 }]}>
                                {t?.active_status || 'Active Status'}
                            </Text>
                            <SegmentedControl
                                options={userActiveOptions}
                                value={filterActiveStatus}
                                onSelect={setFilterActiveStatus}
                                containerStyle={{ height: 38 }}
                            />
                        </View>
                    </View>
                </BottomModal>
            </View>
        </PermissionGuard>
    );
};

const styles = StyleSheet.create({
    screen: {
        ...CommonStyles.screenContainer,
    },
});

export default ProductCategoryScreen;
