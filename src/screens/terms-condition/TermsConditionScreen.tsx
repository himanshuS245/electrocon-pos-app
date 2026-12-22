import React, { useState, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { router, useFocusEffect } from 'expo-router';

import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import CommonDataTable, { CardAction } from '@/src/components/CommonDataTable';
import ConfirmDialog from '@/src/components/ConfirmDialog';
import { theme as globalTheme } from '@theme';
import PageContainer from '@/src/components/PageContainer';
import PermissionGuard from '@/src/components/PermissionGuard';
import { permissionModule, permissionActions } from '@/src/constants/permission-constants';
import usePermission from '@/src/hooks/use-permission';
import { GRID_NAMES } from '@/src/constants/common-constants';
import { Utils } from '@/src/services';
import Toast from 'react-native-toast-message';

import {
    fetchTermsConditionList,
    termsConditionListData,
    termsConditionListLoading,
    termsConditionListRecords,
    removeTermsConditionAction,
    fetchSingleTermsCondition
} from './termsConditionSlice';
import TermsConditionEditModal from './components/TermsConditionEditModal';
import { CommonStyles } from '@/src/styles/common-styles';

const TermsConditionScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData('tearms_condition'));
    const c = useSelector(currentScreenLangData('common'));
    const { hasPermission } = usePermission();

    const totalRecords = useSelector(termsConditionListRecords);
    const isLoading = useSelector(termsConditionListLoading);
    const data = useSelector(termsConditionListData);

    const [pagination, setPagination] = useState({
        first: 0,
        pageSize: 10,
        pageIndex: 1,
        sortColumn: 'created_on',
        orderBy: 'desc',
        searchValue: '',
        is_active: '2',
    });

    const [modalVisible, setModalVisible] = useState(false);
    const [editId, setEditId] = useState<number | null>(null);
    const [editMode, setEditMode] = useState<string>("view");

    const loadData = useCallback(async () => {
        dispatch(setGlobalLoading(true));
        try {
            await dispatch(fetchTermsConditionList(pagination));
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [dispatch, pagination]);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

    const columns = [
        { sortable: true, field: "terms_name", header: t?.terms_name || 'Terms Name', required: true, isTitle: true },
        { sortable: true, field: "type", header: t?.type || 'Type', isSubtitle: true },
        { sortable: false, field: "created_name", header: t?.created_by || 'Created By' },
        {
            sortable: true,
            field: "created_on",
            header: t?.created_at || 'Created At',
            body: (r: any) => Utils.DateFormate(r.created_on)
        }
    ];

    const cardActions: CardAction[] = [];
    if (hasPermission(permissionModule.TEARMS_CONDITION, permissionActions.VIEW)) {
        cardActions.push({ key: 'view', label: c?.view || 'View', icon: 'eye-outline', color: globalTheme.colors.primary });
    }
    if (hasPermission(permissionModule.TEARMS_CONDITION, permissionActions.EDIT)) {
        cardActions.push({ key: 'edit', label: c?.edit || 'Edit', icon: 'pencil-outline', color: globalTheme.colors.primary });
    }
    if (hasPermission(permissionModule.TEARMS_CONDITION, permissionActions.DELETE)) {
        cardActions.push({ key: 'delete', label: c?.delete || 'Delete', icon: 'delete-outline', color: globalTheme.colors.error });
    }

    const handleCardAction = async (key: string, item: any) => {
        if (key === 'view') {
            setEditId(item.terms_id);
            setEditMode("view")
            await dispatch(fetchSingleTermsCondition(item.terms_id));
            setModalVisible(true);
        }
        else if (key === 'edit') {
            setEditId(item.terms_id);
            setEditMode("edit")
            await dispatch(fetchSingleTermsCondition(item.terms_id));
            setModalVisible(true);
        } else if (key === 'delete') {
            handleDelete(item.terms_id);
        }
    };

    const handleDelete = async (id: number) => {
        const res = await dispatch(removeTermsConditionAction(id));
        if (removeTermsConditionAction.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'Terms deleted successfully' });
            loadData();
        } else {
            const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to delete terms');
            Toast.show({ type: 'error', text1: errorMsg });
        }
    };

    return (
        <PermissionGuard resource={permissionModule.TEARMS_CONDITION}>
            <View style={CommonStyles.screenContainer}>
                <PageContainer title={t.terms_text}>
                    <CommonDataTable
                        gridName={GRID_NAMES.TERMS_CONDITION}
                        data={data}
                        gridColumns={columns}
                        loading={isLoading}
                        totalRecords={totalRecords}
                        pagination={pagination}
                        onPageChange={(page) => {
                            setPagination((prev) => ({ ...prev, pageIndex: page, first: (page - 1) * prev.pageSize }));
                        }}
                        onNewPress={hasPermission(permissionModule.TEARMS_CONDITION, permissionActions.ADD) ? () => {
                            setEditId(null);
                            setEditMode("add")
                            setModalVisible(true);
                        } : undefined}
                        newButtonLabel={t.new_terms_condition}
                        searchPlaceholder={c.search}
                        showFilter={false} // No filter bottom modal needed as per user request
                        onRefresh={loadData}
                        refreshing={isLoading}
                        cardActions={cardActions}
                        onActionPress={handleCardAction}
                        onSearchChange={(text) => {
                            setPagination((prev) => ({ ...prev, searchValue: text, pageIndex: 1 }));
                        }}
                        searchValue={pagination.searchValue}
                    />
                </PageContainer>

                <TermsConditionEditModal
                    visible={modalVisible}
                    isEdit={!!editId}
                    editMode={editMode}
                    editId={editId}
                    onHide={() => setModalVisible(false)}
                    onSuccess={() => {
                        setModalVisible(false);
                        loadData();
                    }}
                />

            </View>
        </PermissionGuard>
    );
};

const styles = StyleSheet.create({});

export default TermsConditionScreen;
