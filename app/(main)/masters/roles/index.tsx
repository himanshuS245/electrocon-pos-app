import React, { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect } from 'expo-router';
import { AppDispatch, currentScreenLangData, userTheme, setGlobalLoading } from '@/src/store';
import { fetchRoleListPagination, deleteRole, role_pagi_loading, role_pagi_records, role_pagi } from '@/src/screens/role/roleSlice';
import CommonDataTable, { CardAction } from '@/src/components/CommonDataTable';
import BottomModal from '@/src/components/BottomModal';
import { TextInput } from 'react-native-paper';
import ConfirmDialog from '@/src/components/ConfirmDialog';
import { theme as globalTheme } from '@theme';
import PageContainer from '@/src/components/PageContainer';
import PermissionGuard from '@/src/components/PermissionGuard';
import { permissionModule, permissionActions } from '@/src/constants/permission-constants';
import usePermission from '@/src/hooks/use-permission';
import RoleEditModal from '@/src/screens/role/components/RoleEditModal';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@/src/constants/common-constants';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const RoleList = () => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData('role'));
    const c = useSelector(currentScreenLangData('common'));
    const selectedTheme = useSelector(userTheme);
    const { hasPermission } = usePermission();

    const totalRecords = useSelector(role_pagi_records)
    const isLoading = useSelector(role_pagi_loading)
    const data = useSelector(role_pagi)

    const [pagination, setPagination] = useState(DEFAULT_PAGINATION);

    const [filterVisible, setFilterVisible] = useState(false);
    const [tempFilters, setTempFilters] = useState({ searchValue: '' });
    const [modalVisible, setModalVisible] = useState(false);
    const [editId, setEditId] = useState<number | null>(null);


    const loadData = useCallback(async () => {
        dispatch(setGlobalLoading(true));
        await dispatch(fetchRoleListPagination(pagination));
        dispatch(setGlobalLoading(false));
    }, [pagination]);

    useEffect(() => {
        loadData();
    }, []);

    const columns = [
        { field: 'role_name', header: t.role_name, required: true }
    ];

    const cardActions: CardAction[] = [];
    if (hasPermission(permissionModule.ROLES, permissionActions.EDIT)) {
        cardActions.push({ key: 'edit', label: c.edit, icon: 'pencil-outline', color: globalTheme.colors.primary });
    }
    if (hasPermission(permissionModule.ROLES, permissionActions.DELETE)) {
        cardActions.push({ key: 'delete', label: c.delete, icon: 'delete-outline', color: globalTheme.colors.error });
    }

    const handleCardAction = (key: string, item: any) => {
        if (key === 'edit') {
            setEditId(item.role_id);
            setModalVisible(true);
        } else if (key === 'delete') {
            executeDelete(item.role_id);
        }
    };

    const executeDelete = async (roleId: number) => {
        try {
            await dispatch(deleteRole(roleId));
            loadData();
        } finally {
        }
    };

    const applyFilters = () => {
        setPagination((prev) => ({ ...prev, ...tempFilters, pageIndex: 1, first: 0 }));
        setFilterVisible(false);
    };

    const clearFilters = () => {
        setTempFilters({ searchValue: '' });
        setPagination((prev) => ({ ...prev, searchValue: '', pageIndex: 1, first: 0 }));
        setFilterVisible(false);
    };

    const isFilterActive = pagination.searchValue !== '';

    return (
        <PermissionGuard resource={permissionModule.ROLES}>
            <View style={styles.screenContainer}>
                <PageContainer title={t.roles}>
                    <CommonDataTable
                        gridName={GRID_NAMES.ROLES}
                        data={data}
                        gridColumns={columns}
                        loading={isLoading}
                        totalRecords={totalRecords}
                        onPageChange={(page) => {
                            setPagination((prev) => ({ ...prev, pageIndex: page, first: (page - 1) * prev.pageSize }));
                        }}
                        onNewPress={hasPermission(permissionModule.ROLES, permissionActions.ADD) ? () => {
                            setEditId(null);
                            setModalVisible(true);
                        } : undefined}
                        newButtonLabel={t.new_role}
                        searchPlaceholder={t.search_by}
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
                        keyExtractor={(item: any) => String(item.role_id)}
                        emptyMessage={t?.no_records_found}
                        showNewButton
                    />
                </PageContainer>

                <BottomModal
                    visible={filterVisible}
                    onHide={() => setFilterVisible(false)}
                    title={c.filter}
                    onSubmit={applyFilters}
                    onCancel={clearFilters}
                >
                    <View style={styles.filterContent}>
                        <TextInput
                            label={t.search_by}
                            value={tempFilters.searchValue}
                            onChangeText={(text) => setTempFilters({ ...tempFilters, searchValue: text })}
                            mode="outlined"
                        />
                    </View>
                </BottomModal>

                <RoleEditModal
                    visible={modalVisible}
                    id={editId}
                    onClose={() => setModalVisible(false)}
                    onSuccess={loadData}
                />
            </View>
        </PermissionGuard>
    );
};



export default RoleList;
