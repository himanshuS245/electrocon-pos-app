import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, Switch, RefreshControl } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { AppText as Text } from '@components/AppText';
import {
  fetchCustomerAddresses,
  selectCustomerAddresses,
  selectCustomerAddressesLoading,
  addressDefaultChange,
  deleteAddress,
  clearSingleCustomerAddress,
  fetchSingleAddress,
} from './customerSlice';
import { AppDispatch, RootState, currentScreenLangData, userTheme, setGlobalLoading } from '@store';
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

const CustomerAddressListScreen = () => {
  const { id } = useLocalSearchParams();
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const selectedTheme = useSelector(userTheme);
  const t = useSelector(currentScreenLangData('customers'));
  const c = useSelector(currentScreenLangData('common'));

  const addresses = useSelector(selectCustomerAddresses);
  const isLoading = useSelector(selectCustomerAddressesLoading);

  const [refreshing, setRefreshing] = useState(false);
  const [confirmDefault, setConfirmDefault] = useState<any>(null);

  const loadAddresses = useCallback(async () => {
    if (id) {
      dispatch(setGlobalLoading(true));
      try {
        await dispatch(fetchCustomerAddresses(id as string));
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
      await dispatch(fetchCustomerAddresses(id as string));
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
        customer_address_id: confirmDefault.customer_address_id,
        customer_id: id,
        type: confirmDefault.type,
      };
      const res = await dispatch(addressDefaultChange(payload));
      if (addressDefaultChange.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Default address updated successfully' });
        loadAddresses();
      } else {
        Toast.show({ type: 'error', text1: String(res.payload || 'Action failed') });
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
    } finally {
      setConfirmDefault(null);
    }
  };

  const handleDeleteConfirm = async (item: any) => {
    try {
      const res = await dispatch(deleteAddress(item.customer_address_id));
      if (deleteAddress.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Address deleted successfully' });
        loadAddresses();
      } else {
        Toast.show({ type: 'error', text1: String(res.payload || 'Delete failed') });
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
    }
  };

  const columns: GridField[] = [
    { field: 'street', header: t.street, isTitle: true, required: true },
    { field: 'street_line2', header: t.street_line2, isSubtitle: true },
    {
      field: 'is_default',
      header: t.default,
      isHeaderRight: true,
      body: (rowData) => (
        <Switch
          value={rowData.is_default === 1}
          onValueChange={() => handleToggleDefault(rowData)}
          disabled={rowData.is_default === 1}
          trackColor={{ false: '#E5E7EB', true: `${selectedTheme.primary}50` }}
          thumbColor={rowData.is_default === 1 ? selectedTheme.primary : '#9CA3AF'}
          style={{ transform: [{ scale: 0.9 }] }}
        />
      ),
    },
    { field: 'state', header: t.state, required: true },
    { field: 'city', header: t.city, required: true },
    { field: 'pincode', header: t.pincode },
    { field: 'type', header: t.type },
    { field: 'created_name', header: t.created_by },
    {
      field: 'address_created_on',
      header: t.created_at,
      body: (item: any) => Utils.DateFormate(item.address_created_on),
    },
  ];

  const cardActions: CardAction[] = [
    {
      label: c.edit,
      icon: 'pencil-outline',
      key: 'edit',
      visible: () => hasPermission(permissionModule.CUSTOMERS, permissionActions.EDIT_ADDRESS),
    },
    {
      label: c.delete,
      icon: 'delete-outline',
      key: 'delete',
      color: theme.colors.error,
      visible: (item: any) => hasPermission(permissionModule.CUSTOMERS, permissionActions.DELETE_ADDRESS) && item.is_default === 0,
    },
  ];

  const handleActionPress = async (key: string, item: any) => {
    switch (key) {
      case 'edit':
        dispatch(setGlobalLoading(true));
        try {
          dispatch(clearSingleCustomerAddress());
          await dispatch(fetchSingleAddress(item.customer_address_id));
          router.push({
            pathname: ROUTES.MAIN.CUSTOMER_ADDRESS_FORM,
            params: { id: item.customer_address_id, customerId: id },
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

  return (
    <PageContainer title={t.address}>
      <CommonDataTable
        gridName={GRID_NAMES.CUSTOMER_ADDRESS_LIST}
        data={addresses}
        gridColumns={columns}
        totalRecords={addresses.length}
        loading={isLoading}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        showFilter={false}
        showNewButton={hasPermission(permissionModule.CUSTOMERS, permissionActions.ADD_ADDRESS)}
        onNewPress={() => {
          dispatch(clearSingleCustomerAddress());
          router.push({ pathname: ROUTES.MAIN.CUSTOMER_ADDRESS_FORM, params: { customerId: id } } as any);
        }}
        newButtonLabel={t.new_address}
        cardActions={cardActions}
        onActionPress={handleActionPress}
      />


      {/* Confirm Default Dialog */}
      <ConfirmDialog
        visible={!!confirmDefault}
        message={c.confirm_default_address || 'Are you sure you want to set this as the default address?'}
        onConfirm={handleToggleDefaultConfirm}
        onCancel={() => setConfirmDefault(null)}
        type="confirm"
      />
    </PageContainer>
  );
};

const styles = StyleSheet.create({});

export default CustomerAddressListScreen;
