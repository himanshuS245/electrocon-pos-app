import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { View, StyleSheet, Switch } from 'react-native';
import CommonDataTable, { GridField, CardAction } from '@components/CommonDataTable';
import { useDispatch, useSelector } from 'react-redux';
import {
  AppDispatch,
  RootState,
  currentScreenLangData,
  userTheme,
  fetchStoreLocationsByStoreId,
  selectStoreLocationsByStoreId,
  selectStoreLocationsByStoreIdLoading,
  setDefaultLocationAction,
  updateDefaultLocationLocally,
  removeLocationAction,
  fetchSingleStore,
  selectSingleStore,
  clearSingleLocation,
} from '@store';
import { useFocusEffect, useRouter, useLocalSearchParams } from 'expo-router';
import ROUTES from '@constants/route-constants';
import { GRID_NAMES } from '@constants/common-constants';
import PageContainer from '@components/PageContainer';
import ConfirmDialog from '@components/ConfirmDialog';
import Toast from 'react-native-toast-message';
import { theme } from '@theme';
import usePermission from '@/src/hooks/use-permission';
import { permissionModule, permissionActions } from '@constants/permission-constants';
import { Utils } from '@/src/services';
import { AppText as Text } from '@/src/components/AppText';

const StoreLocationListScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { hasPermission } = usePermission();
  const selectedTheme: any = useSelector(userTheme);
  const t: any = useSelector(currentScreenLangData('store')) || {};
  const c: any = useSelector(currentScreenLangData('common')) || {};

  const locations = useSelector(selectStoreLocationsByStoreId) || [];
  const loading = useSelector(selectStoreLocationsByStoreIdLoading);
  const storeDetail = useSelector(selectSingleStore);

  const [confirmData, setConfirmData] = useState<{ id: any; action: 'default'; type?: string } | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const loadData = useCallback(() => {
    if (id) {
      dispatch(fetchStoreLocationsByStoreId({ id: id as string, isAll: true }));
    }
  }, [dispatch, id]);

  useEffect(() => {
    if (id) {
      dispatch(fetchSingleStore(id as string));
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onActionPress = (key: string, item: any) => {
    switch (key) {
      case 'edit':
        router.push(`${ROUTES.MAIN.STORE_LOCATION_FORM}?storeId=${id}&locationId=${item.location_id}` as any);
        break;
      case 'delete':
        handleDelete(item.location_id);
        break;
    }
  };

  const handleDelete = async (id: any) => {
    setIsActionLoading(true);
    try {
      const res = await dispatch(removeLocationAction(id));
      if (removeLocationAction.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Location deleted successfully' });
        loadData();
      } else {
        const errorMsg = (res.payload as any)?.message || String(res.payload || 'Deletion failed');
        Toast.show({ type: 'error', text1: errorMsg });
      }
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleDefaultToggle = (item: any) => {
    if (item.is_default === 1) return;
    setConfirmData({ id: item.location_id, action: 'default', type: item.type });
  };

  const confirmAction = async () => {
    if (!confirmData) return;

    setIsActionLoading(true);
    try {
      const payload = {
        location_id: confirmData.id,
        store_id: id as string,
        type: confirmData.type!
      };
      const res = await dispatch(setDefaultLocationAction(payload));
      if (setDefaultLocationAction.fulfilled.match(res)) {
        dispatch(updateDefaultLocationLocally({ location_id: confirmData.id, type: confirmData.type! }));
        Toast.show({ type: 'success', text1: `Default ${confirmData.type} location updated` });
      } else {
        const errorMsg = (res.payload as any)?.message || String(res.payload || 'Update failed');
        Toast.show({ type: 'error', text1: errorMsg });
      }
    } finally {
      setIsActionLoading(false);
      setConfirmData(null);
    }
  };

  const gridColumns: GridField[] = [
    { field: 'line1', header: t.add_1, isTitle: true, required: true },
    { field: 'line2', header: t.add_2, isSubtitle: true },
    { field: 'city', header: t.city, required: true },
    { field: 'state', header: t.state, required: true },
    { field: 'phone_no', header: t.phone_no },
    { field: "zipcode", header: t.zipcode },
    { field: 'type', header: t.address_type, body: (r) => <Text style={{ textTransform: 'capitalize', fontWeight: 'bold' }}>{r.type}</Text> },
    {
      field: 'is_default',
      header: t.default,
      isHeaderRight: true,
      body: (item: any) => (
        <Switch
          value={item.is_default === 1}
          onValueChange={() => handleDefaultToggle(item)}
          disabled={item.is_default === 1}
          trackColor={{ false: '#E5E7EB', true: `${selectedTheme.primary}50` }}
          thumbColor={item.is_default === 1 ? selectedTheme.primary : '#9CA3AF'}
          style={{ transform: [{ scale: 0.9 }] }}
        />
      )
    },
    { field: "created_name", header: t.created_by },
    { field: "created_on", header: t.created_at, body: (r) => Utils.DateFormate(r.created_on) }
  ];

  const cardActions: CardAction[] = useMemo(() => {
    const actions: CardAction[] = [];
    if (hasPermission(permissionModule.STORES, permissionActions.EDIT_ADDRESS)) {
      actions.push({ label: c.edit, icon: 'pencil-outline', key: 'edit' });
    }
    if (hasPermission(permissionModule.STORES, permissionActions.DELETE_ADDRESS)) {
      actions.push({
        label: c.delete,
        icon: 'delete-outline',
        key: 'delete',
        color: theme.colors.error,
        visible: (item: any) => item.is_default === 0
      });
    }
    return actions;
  }, [c, hasPermission]);
  const handleNewLocationPress = () => {
    dispatch(clearSingleLocation());
    router.push(`${ROUTES.MAIN.STORE_LOCATION_FORM}?storeId=${id}` as any)
  }
  return (
    <PageContainer title={storeDetail?.store_name ? `${storeDetail.store_name} ${t.name_location}` : 'Store Locations'}>
      <CommonDataTable
        gridName={GRID_NAMES.STORE_LOCATION}
        data={locations}
        loading={loading}
        totalRecords={locations.length}
        gridColumns={gridColumns}
        pagination={{ pageSize: 100, pageIndex: 1 }}
        newButtonLabel={t.add_location || 'Add Location'}
        onNewPress={handleNewLocationPress}
        showNewButton={hasPermission(permissionModule.STORES, permissionActions.ADD_ADDRESS)}
        cardActions={cardActions}
        onActionPress={onActionPress}
        onRefresh={() => loadData()}
        refreshing={loading}
      />

      {confirmData && (
        <ConfirmDialog
          visible={!!confirmData}
          message={`Are you sure you want to set this as default ${confirmData.type} location?`}
          onConfirm={confirmAction}
          onCancel={() => setConfirmData(null)}
          type="confirm"
          loading={isActionLoading}
        />
      )}
    </PageContainer>
  );
};

export default StoreLocationListScreen;
