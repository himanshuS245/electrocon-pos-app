import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, RefreshControl } from 'react-native';
import AppSwitch from '@components/AppSwitch';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect, useRouter } from 'expo-router';
import { AppText as Text } from '@components/AppText';
import DataTableImage from '@/src/components/DataTableImage';
import ImagePreviewModal from '@/src/components/ImagePreviewModal';
import { useImagePreview } from '@/src/hooks/useImagePreview';
import useImageUpload from '@/src/hooks/useImageUpload';
import {
  fetchCustomerList,
  selectCustomers,
  selectCustomersLoading,
  selectCustomersRecords,
  deleteCustomer,
  toggleCustomerActive,
  updateCustomerStatusLocally,
  importCustomerAction,
  clearSingleCustomer,
  fetchSingleCustomer,
  clearSingleCustomerAddress,
  fetchCustomerAddresses,
} from './customerSlice';
import { AppDispatch, RootState, currentScreenLangData, userTheme, setGlobalLoading } from '@store';
import CommonDataTable, { GridField, CardAction } from '@components/CommonDataTable';
import { GRID_NAMES, DEFAULT_PAGINATION, activeOptions } from '@constants/common-constants';
import PageContainer from '@components/PageContainer';
import OutstandingReminderModal from '@components/OutstandingReminderModal';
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
// @ts-ignore
import customerSample from '@assets/customer_import_sample.xlsx';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const INITIAL_PAGINATION = {
  ...DEFAULT_PAGINATION,
  is_active: '2', // Default to 'All'
};

const CustomerListScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const selectedTheme = useSelector(userTheme);
  const t = useSelector(currentScreenLangData('customers'));
  const c = useSelector(currentScreenLangData('common'));
  const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();
  const { downloadImage, isDownloading } = useImageUpload('customer');

  const customers = useSelector(selectCustomers);
  const isLoading = useSelector(selectCustomersLoading);
  const totalRecords = useSelector(selectCustomersRecords);

  const [pagination, setPagination] = useState(INITIAL_PAGINATION);
  const [searchValue, setSearchValue] = useState('');
  const [filterVisible, setFilterVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [pendingActiveAction, setPendingActiveAction] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadList = useCallback(
    async (params = pagination) => {
      dispatch(setGlobalLoading(true));
      await dispatch(fetchCustomerList(params));
      dispatch(setGlobalLoading(false));
    },
    [dispatch]
  );

  useFocusEffect(
    useCallback(() => {
      loadList(pagination);
    }, [pagination, loadList])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    setSearchValue('');
    setPagination(INITIAL_PAGINATION);
    await dispatch(fetchCustomerList(INITIAL_PAGINATION));
    setRefreshing(false);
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

  const executeToggleActive = async () => {
    if (!pendingActiveAction) return;
    try {
      const { customer_id, targetStatus } = pendingActiveAction;
      const res = await dispatch(toggleCustomerActive({ customer_id, is_active: targetStatus }));
      if (toggleCustomerActive.fulfilled.match(res)) {
        dispatch(updateCustomerStatusLocally({ customer_id, is_active: targetStatus }));
        Toast.show({ type: 'success', text1: 'Customer status updated successfully' });
      } else {
        Toast.show({ type: 'error', text1: String(res.payload || 'Action failed') });
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
    } finally {
      setConfirmVisible(false);
      setPendingActiveAction(null);
    }
  };

  const handleDeleteConfirm = async (item: any) => {
    try {
      const res = await dispatch(deleteCustomer(item.customer_id));
      if (deleteCustomer.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Customer deleted successfully' });
        loadList(pagination);
      } else {
        Toast.show({ type: 'error', text1: String(res.payload || 'Delete failed') });
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
    }
  };

  const handleImport = async (values: any) => {
    setImportLoading(true);
    try {
      const formData = new FormData();
      formData.append('excel', {
        uri: values.excel_file.uri,
        name: values.excel_file.name || 'import.xlsx',
        type: values.excel_file.mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      } as any);

      const res = await dispatch(importCustomerAction(formData));
      if (importCustomerAction.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Customers imported successfully' });
        loadList(pagination);
        return true;
      } else {
        Toast.show({ type: 'error', text1: String(res.payload) || 'Import failed' });
        return false;
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
      return false;
    } finally {
      setImportLoading(false);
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
    setPagination(INITIAL_PAGINATION);
    filterFormik.setValues({
      searchValue: '',
      is_active: '2',
    });
    setFilterVisible(false);
  };

  const isFilterActive = pagination.searchValue !== '' || pagination.is_active !== '2';

  const columns: GridField[] = [
    {
      field: 'customer_image',
      header: t.customer_image || 'Image',
      isImage: true,
      body: (item) => (
        <DataTableImage
          images={item.customer_image}
          onPress={() => handleImageClick(item.customer_image)}
        />
      ),
    },
    { field: 'customer_name', header: t.customer_name, isTitle: true, required: true },
    { field: 'phone_no', header: t.customer_number, isSubtitle: true, required: true },
    {
      field: "entity_type",
      header: t.entity_type,
      body: (rowData) => <Text style={{ fontWeight: "500" }}>{rowData.entity_type == 'Individual' ? t.individual : (rowData.entity_type == 'Company' ? t.company : (rowData.entity_type || 'Individual'))}</Text>
    },
    { field: 'aadhar_no', header: t.aadhar_no },
    { field: 'gstin', header: t.gstin },
    { field: 'pan_no', header: t.pan_no },
    { field: 'msme_number', header: t.udyam_no || 'MSME/Udyam Registration Number' },
    { field: 'category_name', header: t.customer_category || 'Customer Category', body: (item: any) => item.category_name || '-' },
    {
      field: 'is_commission_person',
      header: t.commission_agent || 'Commission Agent',
      body: (item: any) => (item.is_commission_person === 1 ? 'Yes' : 'No'),
    },
    {
      field: 'commission_role',
      header: t.commission_role || 'Commission Role',
      body: (item: any) => item.commission_role || '-',
    },
    {
      field: 'commission_value',
      header: t.commission_percentage || 'Commission %',
      body: (item: any) => (item.commission_value !== undefined && item.commission_value !== null && item.commission_value !== '' ? `${item.commission_value}%` : '-'),
    },
    {
      field: 'discount',
      header: t.discount,
      body: (item: any) => (item.discount === 1 ? 'Yes' : item.discount === 0 ? 'No' : '-'),
    },
    { field: 'interval_name', header: c.due_date_interval || 'Interval' },
    {
      field: 'due_date_charges',
      header: c.due_date_charges || 'Charges',
      body: (item: any) => (item.due_date_charges ? `${item.due_date_charges}%` : '-'),
    },
    {
      field: 'is_compound_interest',
      header: c.compound_interest || 'Compound',
      body: (item: any) => (item.is_compound_interest === 1 ? 'Yes' : 'No'),
    },
    {
      field: "active",
      header: t.active,
      isHeaderRight: true,
      body: (rowData) => (
        <AppSwitch
          value={rowData.is_active === 1}
          onValueChange={() => handleToggleActive(rowData)}
          disabled={!hasPermission(permissionModule.CUSTOMERS, permissionActions.ACTIVE)}
        />
      ),
    },
    { field: 'created_name', header: t.created_by },
    {
      field: 'created_on',
      header: t.created_at,
      body: (item: any) => Utils.DateFormate(item.created_on),
    },
  ];

  const cardActions: CardAction[] = [
    {
      label: c.view,
      icon: 'eye-outline',
      key: 'view',
      visible: () => hasPermission(permissionModule.CUSTOMERS, permissionActions.VIEW_ADDRESS),
    },
    {
      label: c.edit,
      icon: 'pencil-outline',
      key: 'edit',
      visible: () => hasPermission(permissionModule.CUSTOMERS, permissionActions.EDIT),
    },
    {
      label: t.add_address,
      icon: 'plus',
      key: 'add_address',
      visible: () => hasPermission(permissionModule.CUSTOMERS, permissionActions.ADD_ADDRESS),
    },
    {
      label: c.send_reminder || 'Send Reminder',
      icon: 'bell-outline',
      key: 'send_reminder',
      visible: () => hasPermission(permissionModule.CUSTOMER_OUTSTANDING_REPORT, permissionActions.SUMMARY_VIEW),
    },
    {
      label: c.delete,
      icon: 'delete-outline',
      key: 'delete',
      color: theme.colors.error,
      visible: () => hasPermission(permissionModule.CUSTOMERS, permissionActions.DELETE),
    },
  ];

  const [reminderRow, setReminderRow] = useState<any>(null);

  const handleActionPress = async (key: string, item: any) => {
    switch (key) {
      case 'send_reminder':
        setReminderRow(item);
        break;
      case 'edit':
        dispatch(setGlobalLoading(true));
        try {
          dispatch(clearSingleCustomer());
          await dispatch(fetchSingleCustomer(item.customer_id));
          router.push({ pathname: ROUTES.MAIN.CUSTOMER_FORM, params: { id: item.customer_id } } as any);
        } finally {
          dispatch(setGlobalLoading(false));
        }
        break;
      case 'delete':
        handleDeleteConfirm(item);
        break;
      case 'view':
        dispatch(setGlobalLoading(true));
        try {
          dispatch(clearSingleCustomerAddress());
          await dispatch(fetchCustomerAddresses(item.customer_id));
          router.push({
            pathname: ROUTES.MAIN.CUSTOMER_ADDRESSES,
            params: { id: item.customer_id, name: item.customer_name }
          } as any);
        } finally {
          dispatch(setGlobalLoading(false));
        }
        break;
      case 'add_address':
        dispatch(clearSingleCustomerAddress());
        router.push({ pathname: ROUTES.MAIN.CUSTOMER_ADDRESS_FORM, params: { customerId: item.customer_id } } as any);
        break;
    }
  };

  return (
    <PageContainer title={t.customers}>
      <CommonDataTable
        gridName={GRID_NAMES.CUSTOMER}
        data={customers}
        gridColumns={columns}
        totalRecords={totalRecords}
        loading={isLoading}
        pagination={pagination}
        onPageChange={handlePageChange}
        searchValue={searchValue}
        searchPlaceholder={t.search_by}
        onSearchChange={handleSearchChange}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        onFilterPress={() => {
          filterFormik.setValues({
            searchValue: pagination.searchValue,
            is_active: pagination.is_active,
          });
          setFilterVisible(true);
        }}
        showFilter
        filterActive={isFilterActive}
        onClearFilter={handleClearFilter}
        showNewButton={hasPermission(permissionModule.CUSTOMERS, permissionActions.ADD)}
        onNewPress={() => {
          dispatch(clearSingleCustomer());
          router.push(ROUTES.MAIN.CUSTOMER_FORM as any);
        }}
        newButtonLabel={t.new_customer}
        showImportButton={hasPermission(permissionModule.CUSTOMERS, permissionActions.IMPORT)}
        onImport={handleImport}
        importModalTitle={c.import_customer}
        sampleAsset={customerSample}
        sampleFileName="customer_import_sample.xlsx"
        cardActions={cardActions}
        onActionPress={handleActionPress}
        importLoading={importLoading}
      />

      {/* Filter Bottom Modal */}
      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={t.filter}
        onSubmit={filterFormik.handleSubmit}
        submitLabel={c.apply || 'Apply'}
      >
        <View style={{ paddingBottom: 8 }}>
          <View style={{ marginBottom: 8 }}>
            <Text style={[styles.fieldLabel, { fontSize: 13, marginBottom: 3 }]}>{t.search}</Text>
            <TextInput
              mode="outlined"
              placeholder={t.search_by}
              value={filterFormik.values.searchValue}
              onChangeText={filterFormik.handleChange('searchValue')}
              style={[styles.input, { height: 38, fontSize: 13, marginBottom: 0 }]}
              outlineStyle={{ borderRadius: 10 }}
              dense
            />
          </View>
          <View style={{ marginBottom: 0 }}>
            <Text style={[styles.fieldLabel, { fontSize: 13, marginBottom: 6 }]}>{t.active_status}</Text>
            <SegmentedControl
              options={activeOptions(t)}
              value={filterFormik.values.is_active}
              onSelect={(val: any) => filterFormik.setFieldValue('is_active', val)}
              containerStyle={{ height: 38 }}
            />
          </View>
        </View>
      </BottomModal>

      {/* Confirm Toggle Active Dialog */}
      <ConfirmDialog
        visible={confirmVisible}
        message={
          pendingActiveAction?.targetStatus === 1
            ? c.confirm_activate_customer
            : c.confirm_deactivate_customer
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
      <OutstandingReminderModal partyType="customer" row={reminderRow} onHide={() => setReminderRow(null)} />
    </PageContainer>
  );
};



export default CustomerListScreen;
