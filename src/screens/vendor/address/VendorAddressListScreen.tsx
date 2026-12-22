import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, Switch } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter, useLocalSearchParams } from 'expo-router';

import {
  GetvendorInfoList,
  vendors_info_list_pagi,
  vendors_info_list_pagi_loading,
  DeletevendorInfo,
  clearSingleVendorAddress,
  setDefaultVendorAddressAction,
  GetSinglevendorInfo,
  getSingleVendor,
} from '../vendorSlice';
import { AppDispatch, currentScreenLangData, fetchStates, userTheme, setGlobalLoading } from '@store';
import CommonDataTable, { GridField, CardAction } from '@components/CommonDataTable';
import { GRID_NAMES } from '@constants/common-constants';
import PageContainer from '@components/PageContainer';
import { theme } from '@theme';
import Toast from 'react-native-toast-message';
import ConfirmDialog from '@components/ConfirmDialog';
import { permissionModule, permissionActions } from '@constants/permission-constants';
import { hasPermission } from '@/src/helpers/permission-helper';
import ROUTES from '@constants/route-constants';
import Utils from '@constants/utils';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const VendorAddressListScreen = () => {
  const { id, name } = useLocalSearchParams();
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const selectedTheme = useSelector(userTheme);
  const t = useSelector(currentScreenLangData('vendors'));
  const c = useSelector(currentScreenLangData('common'));

  const addresses = useSelector(vendors_info_list_pagi);
  const isLoading = useSelector(vendors_info_list_pagi_loading);

  const [refreshing, setRefreshing] = useState(false);
  const [confirmDefault, setConfirmDefault] = useState<any>(null);

  const loadAddresses = useCallback(async () => {
    if (id) {
      dispatch(setGlobalLoading(true));
      try {
        await dispatch(GetvendorInfoList(id as any));
      } finally {
        dispatch(setGlobalLoading(false));
      }
    }
  }, [dispatch, id]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const handleRefresh = async () => {
    setRefreshing(true);
    if (id) {
      await dispatch(GetvendorInfoList(id as any));
    }
    setRefreshing(false);
  };

  const handleToggleDefault = (rowData: any) => {
    if (rowData.is_default === 1) return;
    setConfirmDefault(rowData);
  };

  const handleToggleDefaultConfirm = async () => {
    if (!confirmDefault) return;
    try {
      const payload = {
        vendor_info_id: confirmDefault.vendor_info_id as any,
        vendor_id: id as any,
      };
      const res: any = await dispatch(setDefaultVendorAddressAction(payload));
      if (setDefaultVendorAddressAction.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Default address updated successfully' });
        loadAddresses();
      } else {
        const error = typeof (res?.payload) === 'string' ? res?.payload : (res?.payload?.message || 'Action failed');
        Toast.show({ type: 'error', text1: String(error) });
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
    } finally {
      setConfirmDefault(null);
    }
  };

  const handleDeleteConfirm = async (item: any) => {
    try {
      const res: any = await dispatch(DeletevendorInfo(item.vendor_info_id));
      if (DeletevendorInfo.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Address deleted successfully' });
        loadAddresses();
      } else {
        const error = typeof (res?.payload) === 'string' ? res?.payload : (res?.payload?.message || 'Delete failed');
        Toast.show({ type: 'error', text1: String(error) });
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
    }
  };

  const gridColumns: GridField[] = [
    { field: 'line1', header: t.add_1, isTitle: true, required: true },
    { field: 'line2', header: t.add_2, isSubtitle: true },
    {
      field: 'is_default',
      header: t.default,
      isHeaderRight: true,
      body: (rowData) => (
        <Switch
          value={rowData.is_default === 1}
          onValueChange={() => handleToggleDefault(rowData)}
          disabled={rowData.is_default === 1 || !hasPermission(permissionModule.VENDORS, permissionActions.ACTIVE)}
          trackColor={{ false: '#E5E7EB', true: `${selectedTheme.primary}50` }}
          thumbColor={rowData.is_default === 1 ? selectedTheme.primary : '#9CA3AF'}
          style={{ transform: [{ scale: 0.9 }] }}
        />
      ),
    },
    { field: 'state', header: t.state, required: true },
    { field: 'city', header: t.city, required: true },
    { field: 'zipcode', header: t.zipcode },
    { field: 'phone_no', header: t.phone_no },
    { field: 'created_name', header: t.created_by },
    {
      field: 'created_on',
      header: t.created_at,
      body: (item: any) => Utils.DateFormate(item.created_on),
    },
  ];

  const cardActions: CardAction[] = [
    {
      label: c.edit,
      icon: 'pencil-outline',
      key: 'edit',
      visible: () => hasPermission(permissionModule.VENDORS, permissionActions.EDIT_ADDRESS),
    },
    {
      label: c.delete,
      icon: 'delete-outline',
      key: 'delete',
      color: theme.colors.error,
      visible: (item: any) => hasPermission(permissionModule.VENDORS, permissionActions.DELETE_ADDRESS) && item.is_default === 0,
    },
  ];

  const handleActionPress = async (key: string, item: any) => {
    switch (key) {
      case 'edit':
        dispatch(setGlobalLoading(true));
        try {
          await dispatch(fetchStates());
          await dispatch(getSingleVendor(item.vendor_id as any));
          await dispatch(GetSinglevendorInfo(item.vendor_info_id as any));
          router.push({
            pathname: ROUTES.MAIN.VENDOR_ADDRESS_FORM,
            params: { id: item.vendor_info_id, vendorId: id },
          } as any);
        } finally {
          dispatch(setGlobalLoading(false));
        }
        break;
      case 'delete':
        handleDeleteConfirm(item);
        break;
    }
  };

  const handleNewPress = () => {
    dispatch(fetchStates());
    dispatch(getSingleVendor(id as any));
    dispatch(clearSingleVendorAddress());
    router.push({ pathname: ROUTES.MAIN.VENDOR_ADDRESS_FORM, params: { vendorId: id } } as any);
  };

  return (
    <PageContainer title={`${t.vendor_info} - ${name || ''}`}>
      <View style={styles.screenContainer}>
        <CommonDataTable
          gridName={GRID_NAMES.VENDOR_ADDRESS}
          data={addresses}
          gridColumns={gridColumns}
          totalRecords={addresses.length}
          loading={isLoading}
          onRefresh={handleRefresh}
          refreshing={refreshing}
          showFilter={false}
          showNewButton={hasPermission(permissionModule.VENDORS, permissionActions.ADD_ADDRESS)}
          onNewPress={handleNewPress}
          newButtonLabel={t.add_vendor_info}
          cardActions={cardActions}
          onActionPress={handleActionPress}
        />


        <ConfirmDialog
          visible={!!confirmDefault}
          message={c.confirm_default_address || 'Are you sure you want to set this as the default address?'}
          onConfirm={handleToggleDefaultConfirm}
          onCancel={() => setConfirmDefault(null)}
          type="confirm"
        />
      </View>
    </PageContainer>
  );
};

export default VendorAddressListScreen;
