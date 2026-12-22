import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Switch } from 'react-native';
import { AppText as Text } from '@/src/components/AppText';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect, useRouter } from 'expo-router';
import { AppDispatch, currentScreenLangData, userTheme, setGlobalLoading } from '@/src/store';
import {
    fetchPermissionTemplatesPagination,
    selectPermissionTemplatePagi,
    activePermissionTemplate,
    deletePermissionTemplate,
} from '@/src/screens/permission_template/permissionTemplateSlice';
import CommonDataTable, { CardAction } from '@/src/components/CommonDataTable';
import { ROUTES } from '@/src/constants/route-constants';
import { Utils } from '@/src/constants/utils';
import { activeOptions, DEFAULT_PAGINATION, GRID_NAMES } from '@/src/constants/common-constants';
import BottomModal from '@/src/components/BottomModal';
import { TextInput } from 'react-native-paper';
import SegmentedControl from '@/src/components/SegmentedControl';
import ConfirmDialog from '@/src/components/ConfirmDialog';
import { theme as globalTheme } from '@theme';
import PageContainer from '@/src/components/PageContainer';
import { CommonStyles } from '@/src/styles/common-styles';
import usePermission from '@/src/hooks/use-permission';
import { permissionModule, permissionActions } from '@/src/constants/permission-constants';

const PermissionTemplateList = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();
    const t = useSelector(currentScreenLangData('permission_templates'));
    const c = useSelector(currentScreenLangData('common'));
    const selectedTheme = useSelector(userTheme);

    const { data, isLoading, totalRecords } = useSelector(selectPermissionTemplatePagi);

    const [pagination, setPagination] = useState(DEFAULT_PAGINATION);

    const [filterVisible, setFilterVisible] = useState(false);
    const [tempFilters, setTempFilters] = useState({
        searchValue: '',
        is_active: '2',
    });

    const [confirmDialog, setConfirmDialog] = useState<{
        visible: boolean;
        data: any;
    }>({
        visible: false,
        data: null,
    });

    const loadData = useCallback(async () => {
        dispatch(setGlobalLoading(true));
        try {
            await dispatch(fetchPermissionTemplatesPagination(pagination));
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [dispatch, pagination]);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

    const handleToggleStatus = (item: any) => {
        setConfirmDialog({
            visible: true,
            data: item,
        });
    };

    const executeToggleStatus = async () => {
        const item = confirmDialog.data;
        const newStatus = item.is_active === 1 ? 0 : 1;
        await dispatch(activePermissionTemplate({ id: item.id, payload: { is_active: newStatus } }));
        setConfirmDialog({ visible: false, data: null });
        loadData();
    };

    const executeDelete = async (item: any) => {
        await dispatch(deletePermissionTemplate(item.id));
        loadData();
    };

    const columns = [
        { field: 'template_name', header: t.template_name, isTitle: true, required: true },
        { field: 'created_name', header: t.created_by },
        {
            field: 'is_active',
            header: t.active,
            isHeaderRight: true,
            body: (item: any) => (
                <Switch
                    value={item.is_active === 1}
                    disabled={!hasPermission(permissionModule.PERMISSION_TEMPLATE, permissionActions.ACTIVE)}
                    onValueChange={() => handleToggleStatus(item)}
                    trackColor={{ false: '#E5E7EB', true: `${selectedTheme.primary}50` }}
                    thumbColor={item.is_active === 1 ? selectedTheme.primary : '#9CA3AF'}
                />
            ),
        },
        {
            field: 'created_on',
            header: t.created_at,
            body: (item: any) => Utils.DateFormate(item.created_on),
        },
    ];

    const cardActions: CardAction[] = [
        {
            key: 'edit',
            label: c.edit,
            icon: 'pencil-outline',
            color: globalTheme.colors.primary,
            visible: () => hasPermission(permissionModule.PERMISSION_TEMPLATE, permissionActions.EDIT),
        },
        {
            key: 'delete',
            label: c.delete,
            icon: 'delete-outline',
            color: globalTheme.colors.error,
            visible: () => hasPermission(permissionModule.PERMISSION_TEMPLATE, permissionActions.DELETE),
        },
    ];

    const handleCardAction = (key: string, item: any) => {
        if (key === 'edit') {
            router.push(`${ROUTES.MAIN.PERMISSION_TEMPLATE_FORM}?id=${item.id}` as any);
        } else if (key === 'delete') {
            executeDelete(item);
        }
    };

    const applyFilters = () => {
        setPagination((prev) => ({
            ...DEFAULT_PAGINATION,
            ...tempFilters,
            pageIndex: 1,
            first: 0,
        }));
        setFilterVisible(false);
    };

    const clearFilters = () => {
        const defaultFilters = { searchValue: '', is_active: '2' };
        setTempFilters(defaultFilters);
        setPagination(DEFAULT_PAGINATION);
        setFilterVisible(false);
    };

    const isFilterActive = pagination.searchValue !== '' || pagination.is_active !== '2';

    return (
        <View style={CommonStyles.screenContainer}>
            <PageContainer title={t.permission_templates}>
                <CommonDataTable
                    gridName={GRID_NAMES.PERMISSIONTEMPLATE}
                    data={data}
                    gridColumns={columns}
                    loading={isLoading}
                    totalRecords={totalRecords}
                    onPageChange={(page) => {
                        setPagination((prev) => ({
                            ...prev,
                            pageIndex: page,
                            first: (page - 1) * prev.pageSize,
                        }));
                    }}
                    searchPlaceholder={t.search_by}
                    showNewButton={hasPermission(permissionModule.PERMISSION_TEMPLATE, permissionActions.ADD)}
                    onNewPress={() => router.push(ROUTES.MAIN.PERMISSION_TEMPLATE_FORM as any)}
                    newButtonLabel={t.new_permission_template}
                    showFilter={true}
                    onFilterPress={() => setFilterVisible(true)}
                    showRefresh={false}
                    refreshing={isLoading}
                    onRefresh={loadData}
                    filterActive={isFilterActive}
                    onClearFilter={clearFilters}
                    cardActions={cardActions}
                    onActionPress={handleCardAction}
                    onSearchChange={(text) => {
                        setPagination((prev) => ({ ...prev, searchValue: text, pageIndex: 1 }));
                    }}
                    searchValue={pagination.searchValue}
                    pagination={pagination}
                    rowsPerPage={pagination.pageSize}
                    keyExtractor={(item: any) => String(item.id)}
                    emptyMessage={t?.no_records_found}
                />
            </PageContainer>

            <BottomModal
                visible={filterVisible}
                onHide={() => setFilterVisible(false)}
                title={t.filter}
                onSubmit={applyFilters}
                onCancel={() => clearFilters()}
            >
                <View style={styles.filterContent}>
                    <TextInput
                        label={t.search_by}
                        value={tempFilters.searchValue}
                        onChangeText={(text) => setTempFilters({ ...tempFilters, searchValue: text })}
                        mode="outlined"
                        style={CommonStyles.input}
                    />
                    <View>
                        <Text style={CommonStyles.fieldLabel}>
                            {t.active}
                        </Text>
                        <SegmentedControl
                            options={activeOptions(t)}
                            value={tempFilters.is_active}
                            onSelect={(val) => setTempFilters({ ...tempFilters, is_active: val })}
                        />
                    </View>
                </View>
            </BottomModal>

            <ConfirmDialog
                visible={confirmDialog.visible}
                message={confirmDialog.data?.is_active === 1 ? c.confirm_deactivate_permission_template : c.confirm_activate_permission_template}
                onConfirm={executeToggleStatus}
                onCancel={() => setConfirmDialog({ visible: false, data: null })}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    filterContent: {
        ...CommonStyles.filterContent,
        gap: globalTheme.spacing.m,
    },
});

export default PermissionTemplateList;
