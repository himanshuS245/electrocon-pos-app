import React, { useCallback, useEffect, useState, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import { getAllProductGstRevisedPagination, deleteProductGstRevisedById, productGstRevised_pagi, productGstRevised_pagi_records, productGstRevised_pagi_loading } from './productGstRevisedSlice';
import { GRID_NAMES, DEFAULT_PAGINATION } from '@constants/common-constants';
import CommonDataTable, { CardAction, GridField } from '@components/CommonDataTable';
import { theme } from '@theme';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import ProductGstRevisedEditModal from './components/ProductGstRevisedEditModal';
import { Utils } from '@/src/services';
import PageContainer from '@/src/components/PageContainer';
import { AppText as Text } from '@components/AppText';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const ProductGstRevisedScreen = () => {
  const t = useSelector(currentScreenLangData('product_gst_revised'));
  const dispatch = useDispatch<AppDispatch>();
  const { hasPermission } = usePermission();

  const data = useSelector(productGstRevised_pagi);
  const totalRecords = useSelector(productGstRevised_pagi_records);
  const isLoading = useSelector(productGstRevised_pagi_loading);

  const [pagination, setPagination] = useState({
    ...DEFAULT_PAGINATION,
    sortColumn: 'created_on',
    orderBy: 'desc',
    is_executed: 2, // 0: Pending, 1: Executed, 2: All
  });

  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editData, setEditData] = useState<any>(null);
  const [searchValue, setSearchValue] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchData = useCallback(async (params = pagination) => {
    dispatch(setGlobalLoading(true));
    try {
      await dispatch(getAllProductGstRevisedPagination(params));
    } finally {
      dispatch(setGlobalLoading(false));
    }
  }, [dispatch, pagination]);

  useEffect(() => {
    fetchData(pagination);
  }, [pagination]);

  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, pageIndex: page }));
  };

  const handleSearch = (val: string) => {
    setSearchValue(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPagination((prev) => ({ ...prev, searchValue: val, pageIndex: 1 }));
    }, 500);
  };

  const handleCardAction = (key: string, item: any) => {
    if (key === 'edit') {
      setEditData(item);
      setIsModalVisible(true);
    } else if (key === 'delete') {
      handleDeleteConfirm(item.product_gst_revised_id);
    }
  };

  const handleDeleteConfirm = (id: string) => {
    dispatch(deleteProductGstRevisedById(id)).then((resultAction) => {
      if (deleteProductGstRevisedById.fulfilled.match(resultAction)) {
        Toast.show({ type: 'success', text1: t.delete_success || 'Deleted successfully' });
        fetchData();
      } else {
        Toast.show({ type: 'error', text1: 'Failed to delete' });
      }
    });
  };

  const gridColumns: GridField[] = [
    { field: 'product_name', header: t.product_name, required: true, isTitle: true },
    {
      field: 'gst_rate',
      header: t.new_gst_rate,
      isSubtitle: true,
      body: (item: any) => `${item.gst_rate}%`,
    },
    {
      field: 'old_gst_rate',
      header: t.old_gst_rate,
      // isSubtitle: true,
      body: (item: any) => `${item.old_gst_rate}%`,
    },
    {
      field: 'execute_date',
      header: t.execute_date,
      body: (item: any) => Utils.DateFormate(item.execute_date),
    },
    {
      field: 'is_executed',
      header: t.status,
      isHeaderRight: true,
      body: (item: any) => (
        <Text style={[styles.statusBadge, item.is_executed === 1 ? styles.statusExecuted : styles.statusPending]}>
          {item.is_executed === 1 ? t.executed : t.pending}
        </Text>
      ),
    },
  ];

  const cardActions: CardAction[] = [
    {
      key: 'edit',
      label: t.edit,
      icon: 'pencil-outline',
      color: theme.colors.primary,
      visible: (item: any) => item.is_executed === 0 && hasPermission(permissionModule.PRODUCT_GST_REVISED, permissionActions.EDIT),
    },
    {
      key: 'delete',
      label: t.delete,
      icon: 'delete-outline',
      color: theme.colors.error,
      visible: (item: any) => item.is_executed === 0 && hasPermission(permissionModule.PRODUCT_GST_REVISED, permissionActions.DELETE),
    },
  ];

  return (
    <View style={styles.screenContainer}>
      <PageContainer title={t.gst_revision}>
        <CommonDataTable
          gridName={GRID_NAMES.PRODUCT_GST_REVISED}
          data={data}
          gridColumns={gridColumns}
          loading={isLoading}
          totalRecords={totalRecords}
          pagination={pagination}
          onPageChange={handlePageChange}
          searchValue={searchValue}
          onSearchChange={handleSearch}
          searchPlaceholder={t.search_by}
          onRefresh={() => fetchData()}
          showNewButton={hasPermission(permissionModule.PRODUCT_GST_REVISED, permissionActions.ADD)}
          newButtonLabel={t.new_revision}
          onNewPress={() => {
            setEditData(null);
            setIsModalVisible(true);
          }}
          // filterComponent={
          //   <View style={styles.filterWrap}>
          //     <SegmentedControl
          //       options={[
          //         { label: t.all, value: 2 },
          //         { label: t.pending, value: 0 },
          //         { label: t.executed, value: 1 },
          //       ]}
          //       value={pagination.is_executed}
          //       onSelect={handleStatusChange}
          //     />
          //   </View>
          // }
          cardActions={cardActions}
          onActionPress={handleCardAction}
        />
      </PageContainer>

      <ProductGstRevisedEditModal
        visible={isModalVisible}
        onHide={() => setIsModalVisible(false)}
        onSuccess={fetchData}
        editData={editData}
      />

    </View>
  );
};



export default ProductGstRevisedScreen;
