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
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';

import { AppDispatch, currentScreenLangData, userTheme } from '@store';
import { theme } from '@theme';
import {
  fetchUomList,
  fetchSingleUom,
  removeUomAction,
  updateUomStatusAction,
  updateUomStatusLocally,
  importUomAction,
  uomListData,
  uomListLoading,
  uomListRecords,
} from './uomSlice';
import { setGlobalLoading } from '@store/slices/themeSlice';
import UomEditModal from './components/UomEditModal';
import UomConversionModal from './components/UomConversionModal';
import { Utils } from '@/src/services';
import BottomModal from '@/src/components/BottomModal';
import SegmentedControl from '@/src/components/SegmentedControl';
// @ts-ignore
import uomSample from '@assets/uom_import_sample.xlsx';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import { CommonStyles } from '@/src/styles/common-styles';

const INITIAL_PAGINATION = {
  ...DEFAULT_PAGINATION,
  sortColumn: 'created_at',
};

export default function UomScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const t = useSelector(currentScreenLangData('uom'));
  const c = useSelector(currentScreenLangData('common'));

  const [pagination, setPagination] = useState(INITIAL_PAGINATION);
  const [searchValue, setSearchValue] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [editVisible, setEditVisible] = useState(false);
  const [conversionVisible, setConversionVisible] = useState(false);
  const [selectedUom, setSelectedUom] = useState<any>(null);
  const [filterVisible, setFilterVisible] = useState(false);
  const [filterActiveStatus, setFilterActiveStatus] = useState<string>('2');
  const [filterSearchValue, setFilterSearchValue] = useState<string>('');
  const [refreshing, setRefreshing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<any>(null);
  const [confirmStatus, setConfirmStatus] = useState<any>(null);
  const [isEdit, setIsEdit] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);

  const uomData = useSelector(uomListData);
  const uomLoading = useSelector(uomListLoading);
  const totalRecords = useSelector(uomListRecords);
  const selectedTheme = useSelector(userTheme);

  // ─── Fetch list ───────────────────────────────────────────────────────────
  const loadList = useCallback(async (params = pagination) => {
    dispatch(setGlobalLoading(true));
    await dispatch(fetchUomList(params));
    dispatch(setGlobalLoading(false));
  }, [dispatch, pagination]);

  useEffect(() => {
    loadList(pagination);
  }, [pagination, loadList]);

  const uomColumns: GridField[] = [
    { field: 'uom_name', header: t.uom_name, required: true, isTitle: true },
    { field: 'uom_code', header: t.uom_code, required: true, isSubtitle: true },
    {
      field: 'active',
      header: t.active,
      isHeaderRight: true,
      body: (item: any) => (
        <AppSwitch
          value={item.is_active === 1}
          onValueChange={() => handleToggleStatus(item)}
          disabled={!hasPermission(permissionModule.UOM, permissionActions.ACTIVE)}
        />
      )
    },
    { field: 'created_name', header: t.created_by },
    {
      field: 'created_at',
      header: t.created_at,
      body: (item: any) => Utils.DateFormate(item.created_at),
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
  const activeOptions = [
    { label: t?.all || 'All', value: '2' },
    { label: t?.active || 'Active', value: '1' },
    { label: t?.inactive || 'Inactive', value: '0' },
  ];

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
      ...INITIAL_PAGINATION,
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
    setEditId(item.uom_id);
    await dispatch(fetchSingleUom(item.uom_id));
    setEditVisible(true);
  };

  // ─── Delete ───────────────────────────────────────────────────────────────
  const handleDelete = async (item: any) => {
    const res = await dispatch(removeUomAction(item.uom_id));
    if (removeUomAction.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: 'UOM deleted successfully' });
      loadList(pagination);
    } else {
      const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to delete UOM');
      Toast.show({ type: 'error', text1: errorMsg });
    }
  };

  // ─── Toggle Status ────────────────────────────────────────────────────────
  const handleStatusConfirm = async () => {
    if (!confirmStatus) return;
    const payload = { uom_id: confirmStatus.uom_id, is_active: confirmStatus.targetStatus };
    const res = await dispatch(updateUomStatusAction(payload));
    setConfirmStatus(null);
    if (updateUomStatusAction.fulfilled.match(res)) {
      dispatch(updateUomStatusLocally(payload));
      Toast.show({ type: 'success', text1: `UOM ${payload.is_active === 1 ? 'activated' : 'deactivated'} successfully` });
    } else {
      const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to update status');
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
    setPagination(INITIAL_PAGINATION);
    await dispatch(fetchUomList(INITIAL_PAGINATION));
    setRefreshing(false);
  };

  // ─── Card action handler ──────────────────────────────────────────────────
  const handleCardAction = (key: string, item: any) => {
    if (key === 'edit') handleEdit(item);
    else if (key === 'delete') handleDelete(item);
    else if (key === 'conversion') {
      setSelectedUom(item);
      setConversionVisible(true);
    }
  };

  const handleImportUom = async (values: any) => {
    try {
      const formData = new FormData();
      formData.append('excel', {
        uri: values.excel_file.uri,
        name: values.excel_file.name || 'import.xlsx',
        type: values.excel_file.mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      } as any);

      const res = await dispatch(importUomAction(formData));
      if (importUomAction.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'UOM imported successfully' });
        loadList(pagination);
        return true;
      } else {
        const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to import UOM');
        Toast.show({ type: 'error', text1: errorMsg });
        return false;
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error?.message || 'Failed to import UOM' });
      return false;
    }
  };

  const cardActions: CardAction[] = [
    {
      key: 'conversion',
      label: t?.conversions,
      icon: 'swap-horizontal',
      color: theme.colors.secondary,
      visible: () => hasPermission(permissionModule.UOM, permissionActions.EDIT),
    },
    {
      key: 'edit',
      label: t?.edit_uom,
      icon: 'pencil-outline',
      color: theme.colors.primary,
      visible: () => hasPermission(permissionModule.UOM, permissionActions.EDIT),
    },
    {
      key: 'delete',
      label: c?.delete,
      icon: 'delete-outline',
      color: theme.colors.error,
      visible: () => hasPermission(permissionModule.UOM, permissionActions.DELETE),
    },
  ];


  return (
    <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
      <PageContainer
        title={t?.uom}
      >
        <CommonDataTable
          gridName={GRID_NAMES.UOM}
          data={uomData}
          totalRecords={totalRecords}
          loading={uomLoading}
          gridColumns={uomColumns}
          keyExtractor={(item: any) => String(item.uom_id)}
          searchValue={searchValue}
          onSearchChange={(text) => {
            setSearchValue(text);
            setPagination((prev) => ({ ...prev, searchValue: text, pageIndex: 1 }));
          }}
          searchPlaceholder={t.search_by}
          showNewButton={hasPermission(permissionModule.UOM, permissionActions.ADD)}
          newButtonLabel={t.new_uom}
          onNewPress={handleNew}
          showFilter={true}
          onFilterPress={() => {
            setFilterSearchValue(searchValue);
            setFilterActiveStatus(pagination.is_active);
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
          showImportButton={hasPermission(permissionModule.UOM, permissionActions.ADD)}
          onImport={handleImportUom}
          sampleFileName="uom_import_sample.xlsx"
          sampleAsset={uomSample}
          importModalTitle={t.import_uom}
        />
      </PageContainer>

      {/* Add / Edit UOM */}
      <UomEditModal
        visible={editVisible}
        onHide={() => setEditVisible(false)}
        isEdit={isEdit}
        editId={editId}
        onSuccess={() => {
          setEditVisible(false);
          loadList(pagination);
        }}
      />

      {/* UOM Conversions Modal */}
      <UomConversionModal
        visible={conversionVisible}
        onHide={() => setConversionVisible(false)}
        selectedUom={selectedUom}
      />

      {confirmStatus && (
        <ConfirmDialog
          visible={!!confirmStatus}
          message={confirmStatus.targetStatus === 1 ? c?.activate_uom || 'Activate UOM?' : c?.deactivate_uom || 'Deactivate UOM?'}
          onConfirm={handleStatusConfirm}
          onCancel={() => setConfirmStatus(null)}
        />
      )}
      {/* Filter Sidebar */}
      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={t?.filter}
        onSubmit={handleFilterSubmit}
        onCancel={() => setFilterVisible(false)}
        submitLabel={c?.apply}
      >
        <View style={{ gap: 8 }}>
          <View style={{ marginBottom: 4 }}>
            <Text style={CommonStyles.fieldLabel}>
              {t?.search}
            </Text>
            <TextInput
              style={CommonStyles.filterInput}
              placeholder={t?.search_by}
              value={filterSearchValue}
              onChangeText={setFilterSearchValue}
            />
          </View>

          <View style={{ marginBottom: 0 }}>
            <Text style={CommonStyles.fieldLabel}>
              {t?.active_status}
            </Text>
            <SegmentedControl
              options={activeOptions}
              value={filterActiveStatus}
              onSelect={setFilterActiveStatus}
              containerStyle={{ height: 38 }}
            />
          </View>
        </View>
      </BottomModal>
    </View>
  );
}
