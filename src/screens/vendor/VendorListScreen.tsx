import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import AppSwitch from '@components/AppSwitch';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect, useRouter } from 'expo-router';
import { AppText as Text } from '@components/AppText';
import DataTableImage from '@/src/components/DataTableImage';
import ImagePreviewModal from '@/src/components/ImagePreviewModal';
import { useImagePreview } from '@/src/hooks/useImagePreview';
import useImageUpload from '@/src/hooks/useImageUpload';
import {
  getAllVendorsPagination,
  vendors_list_pagi,
  vendors_list_pagi_loading,
  vendors_list_pagi_record,
  removeVendor,
  activeVendor,
  updateVendorlist,
  importVendorAsyncThunk,
  clearVendorAddresses,
  GetvendorInfoList,
  getAllVendors,
  vendors_list,
  vendors_list_loading,
  clearSingleVendor,
  clearSingleVendorAddress,
  getSingleVendor,
  approveVendor,
  approveVendorLocally,
} from './vendorSlice';
import { AppDispatch, RootState, currentScreenLangData, fetchStates, fetchTermsConditionByType, userTheme, setGlobalLoading } from '@store';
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
import vendorSample from '@assets/vendor_import_sample.xlsx';
import CustomDropdown from '@/src/components/CustomDropdown';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const INITIAL_PAGINATION = {
  ...DEFAULT_PAGINATION,
  is_active: '2',
  vendor_number: '',
};

const VendorListScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const selectedTheme = useSelector(userTheme);
  const t = useSelector(currentScreenLangData('vendors'));
  const c = useSelector(currentScreenLangData('common'));
  const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();
  const { downloadImage, isDownloading } = useImageUpload('vendor');

  const vendors = useSelector(vendors_list_pagi);
  const isLoading = useSelector(vendors_list_pagi_loading);
  const totalRecords = useSelector(vendors_list_pagi_record);
  const importLoading = useSelector((state: RootState) => state.vendor.vendors.isLoading); // vendorSlice doesn't have explicit importLoading, using generic loading

  const allVendors = useSelector(vendors_list);
  const allVendorsLoading = useSelector(vendors_list_loading);

  const [pagination, setPagination] = useState(INITIAL_PAGINATION);
  const [searchValue, setSearchValue] = useState('');
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [pendingActiveAction, setPendingActiveAction] = useState<any>(null);
  const [filterVisible, setFilterVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadList = useCallback(
    async (params = pagination) => {
      dispatch(setGlobalLoading(true));
      try {
        await dispatch(getAllVendorsPagination(params));
      } finally {
        dispatch(setGlobalLoading(false));
      }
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
    try {
      await dispatch(getAllVendorsPagination(INITIAL_PAGINATION));
    } finally {
      setRefreshing(false);
    }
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
      const { vendor_id, targetStatus } = pendingActiveAction;
      const res: any = await dispatch(activeVendor({ vendor_id, is_active: targetStatus }));
      if (activeVendor.fulfilled.match(res)) {
        dispatch(updateVendorlist({ vendor_id, is_active: targetStatus }));
        Toast.show({ type: 'success', text1: 'Vendor status updated successfully' });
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

  const handleDelete = async (item: any) => {
    try {
      const res: any = await dispatch(removeVendor(item.vendor_id));
      if (removeVendor.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Vendor deleted successfully' });
        loadList(pagination);
      } else {
        const error = typeof (res?.payload) === 'string' ? res?.payload : (res?.payload?.message || 'Delete failed');
        Toast.show({ type: 'error', text1: String(error) });
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
    }
  };

  const handleApprove = async (rowData: any) => {
    try {
      const res: any = await dispatch(approveVendor(rowData.vendor_id));
      if (approveVendor.fulfilled.match(res)) {
        dispatch(approveVendorLocally(res.payload.data));
        Toast.show({ type: 'success', text1: 'Vendor Approved Successfully' });
      } else {
        const error = typeof (res?.payload) === 'string' ? res?.payload : (res?.payload?.message || 'Action failed');
        Toast.show({ type: 'error', text1: String(error) });
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
    }
  };

  const handleImport = async (values: any) => {
    try {
      const formData = new FormData();
      formData.append('excel', {
        uri: values.excel_file.uri,
        name: values.excel_file.name || 'import.xlsx',
        type: values.excel_file.mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      } as any);

      const res: any = await dispatch(importVendorAsyncThunk(formData));
      if (importVendorAsyncThunk.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Vendors imported successfully' });
        loadList(pagination);
        return true;
      } else {
        const error = typeof (res?.payload) === 'string' ? res?.payload : (res?.payload?.message || 'Import failed');
        Toast.show({ type: 'error', text1: String(error) });
        return false;
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
      return false;
    }
  };

  const filterFormik = useFormik({
    initialValues: {
      searchValue: pagination.searchValue,
      is_active: pagination.is_active,
      vendor_number: pagination.vendor_number,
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
      vendor_number: '',
    });
    setFilterVisible(false);
  };

  const isFilterActive = pagination.searchValue !== '' || pagination.is_active !== '2' || pagination.vendor_number !== '';

  const gridColumns: GridField[] = [
    {
      field: 'vendor_image',
      header: t.vendor_image || 'Image',
      isImage: true,
      body: (item) => (
        <DataTableImage
          images={item.vendor_image}
          onPress={() => handleImageClick(item.vendor_image)}
        />
      ),
    },
    { field: 'vendor_number', header: t.vendor_number, isTitle: true, required: true },
    { field: 'vendor_name', header: t.name, isSubtitle: true, required: true },
    {
      field: "entity_type",
      header: t.entity_type,
      body: (rowData) => <Text style={{ fontWeight: "600" }}>{rowData.entity_type === 'Individual' ? t.individual : (rowData.entity_type === 'Company' ? t.company : (rowData.entity_type || 'Individual'))}</Text>
    },
    { field: 'vendor_email', header: t.email },
    { field: 'gstin', header: t.gstin },
    { field: 'pan_no', header: t.pan_no },
    { field: 'msme_number', header: t.udyam_no || 'MSME/Udyam Registration Number' },
    { field: 'bank_name', header: t.bank_name },
    { field: 'bank_account_no', header: t.bank_account_no },
    { field: 'ifsc_code', header: t.ifsc_code },
    { field: 'terms_name', header: t.terms_condition },
    { field: 'credit_limit', header: t.credit_limit },
    {
      field: "active",
      header: t.active,
      isHeaderRight: true,
      body: (rowData) => (
        <AppSwitch
          value={rowData.is_active === 1}
          onValueChange={() => handleToggleActive(rowData)}
          disabled={!hasPermission(permissionModule.VENDORS, permissionActions.ACTIVE)}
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
      visible: () => hasPermission(permissionModule.VENDORS, permissionActions.VIEW_ADDRESS),
    },
    {
      label: c.edit,
      icon: 'pencil-outline',
      key: 'edit',
      visible: () => hasPermission(permissionModule.VENDORS, permissionActions.EDIT),
    },
    {
      label: t.add_info,
      icon: 'plus',
      key: 'add_address',
      visible: () => hasPermission(permissionModule.VENDORS, permissionActions.ADD_ADDRESS),
    },
    {
      label: c.send_reminder || 'Send Reminder',
      icon: 'bell-outline',
      key: 'send_reminder',
      visible: () => hasPermission(permissionModule.VENDOR_OUTSTANDING_REPORT, permissionActions.SUMMARY_VIEW),
    },
    {
      label: c.delete,
      icon: 'delete-outline',
      key: 'delete',
      color: theme.colors.error,
      visible: () => hasPermission(permissionModule.VENDORS, permissionActions.DELETE),
    },
    {
      label: c.approve,
      icon: 'check-circle-outline',
      key: 'approve',
      color: '#10b981',
      visible: (item: any) => !item.approved_at && hasPermission(permissionModule.VENDORS, permissionActions.APPROVE_VENDOR),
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
          await Promise.all([
            dispatch(getSingleVendor(item.vendor_id as any)),
            dispatch(fetchTermsConditionByType("Vendor"))
          ]);
          router.push({ pathname: ROUTES.MAIN.VENDOR_FORM, params: { id: item.vendor_id } } as any);
        } finally {
          dispatch(setGlobalLoading(false));
        }
        break;
      case 'delete':
        handleDelete(item);
        break;
      case 'view':
        dispatch(setGlobalLoading(true));
        try {
          dispatch(clearVendorAddresses());
          await dispatch(GetvendorInfoList(item.vendor_id));
          router.push({
            pathname: ROUTES.MAIN.VENDOR_ADDRESSES,
            params: { id: item.vendor_id, name: item.vendor_name }
          } as any);
        } finally {
          dispatch(setGlobalLoading(false));
        }
        break;
      case 'add_address':
        dispatch(setGlobalLoading(true));
        try {
          await dispatch(fetchStates());
          dispatch(clearSingleVendorAddress());
          router.push({ pathname: ROUTES.MAIN.VENDOR_ADDRESS_FORM, params: { vendorId: item.vendor_id } } as any);
        } finally {
          dispatch(setGlobalLoading(false));
        }
        break;
      case 'approve':
        handleApprove(item);
        break;
    }
  };

  const openFilterModal = () => {
    filterFormik.setValues({
      searchValue: pagination.searchValue,
      is_active: pagination.is_active,
      vendor_number: pagination.vendor_number,
    });
    setFilterVisible(true);
    dispatch(getAllVendors());
  };

  const handleNewPress = () => {
    dispatch(clearSingleVendor());
    dispatch(fetchTermsConditionByType("Vendor"));
    router.push(ROUTES.MAIN.VENDOR_FORM as any);
  }

  const renderDropdownItem = (item: any) => (
    <View style={styles.dropdownItemContent}>
      <Text style={styles.codeText}>{item.label}</Text>
      <Text style={styles.nameText}>{item.vendor_name}</Text>
    </View>
  );
  return (
    <PageContainer title={t.vendors}>
      <CommonDataTable
        gridName={GRID_NAMES.VENDOR}
        data={vendors}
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
        showNewButton={hasPermission(permissionModule.VENDORS, permissionActions.ADD)}
        onNewPress={handleNewPress}
        newButtonLabel={t.new_vendor}
        showImportButton={hasPermission(permissionModule.VENDORS, permissionActions.IMPORT)}
        onImport={handleImport}
        importModalTitle={t.import_vendor}
        sampleAsset={vendorSample}
        sampleFileName="vendor_import_sample.xlsx"
        cardActions={cardActions}
        onActionPress={handleActionPress}
        importLoading={importLoading}
      />

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={t.filter}
        onSubmit={filterFormik.handleSubmit}
        submitLabel={c.apply || 'Apply'}
      >
        <View style={{ paddingBottom: 8 }}>
          <View style={{ marginBottom: 8 }}>
            <Text style={styles.fieldLabel}>{t.vendor_number}</Text>
            <CustomDropdown
              options={(allVendors || []).map((item: any) => ({
                value: item.vendor_number,
                label: item.vendor_number,
                vendor_name: item.vendor_name,
              }))}
              value={filterFormik.values.vendor_number}
              placeholder={t.select_vendor_number}
              onSelect={(val: any) => filterFormik.setFieldValue('vendor_number', val)}
              loading={allVendorsLoading}
              searchable
              showClear
              renderItem={renderDropdownItem}
              dense
              containerStyle={{ marginVertical: 0 }}
            />
          </View>
          <View style={{ marginBottom: 0 }}>
            <Text style={styles.fieldLabel}>{t.active_status}</Text>
            <SegmentedControl
              options={activeOptions(t)}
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
            ? t.activate_vendor
            : t.deactivate_vendor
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
      <OutstandingReminderModal partyType="vendor" row={reminderRow} onHide={() => setReminderRow(null)} />
    </PageContainer>
  );
};


export default VendorListScreen;
