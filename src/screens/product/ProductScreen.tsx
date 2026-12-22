import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { View, StyleSheet, Image, TouchableOpacity, ScrollView, TextInput as RNTextInput } from 'react-native';
import AppSwitch from '@components/AppSwitch';
import CommonDataTable, { GridField, CardAction } from '@components/CommonDataTable';
import { useDispatch, useSelector } from 'react-redux';
import {
  AppDispatch,
  RootState,
  currentScreenLangData,
  userTheme,
  getAllProductsPagination,
  products_list_pagi,
  products_list_pagi_loading,
  products_list_pagi_records,
  activeProduct,
  removeProduct,
  importProductAsyncThunk,
  updateProductStatusLocally,
  getAllProductCat,
  fetchCompanies,
  companiesList as selectCompaniesList,
  getAllProductCatPagination,
  product_cats_pagi,
  fetchProductPrint,
  getSingleProduct,
  fetchUomDD,
  getDefaultCompany,
  clearSingleProduct,
  setGlobalLoading
} from '@store';
import { useFocusEffect, useRouter } from 'expo-router';
import ROUTES from '@constants/route-constants';
import { GRID_NAMES, DEFAULT_PAGINATION, activeOptions } from '@constants/common-constants';
import PageContainer from '@components/PageContainer';
import ConfirmDialog from '@components/ConfirmDialog';
import Toast from 'react-native-toast-message';
import BottomModal from '@components/BottomModal';
import { theme } from '@theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { permissionModule, permissionActions } from '@constants/permission-constants';
import usePermission from '@/src/hooks/use-permission';
import { Utils } from '@/src/services';
import CustomDropdown from '@/src/components/CustomDropdown';
import SegmentedControl from '@/src/components/SegmentedControl';
import DataTableImage from '@/src/components/DataTableImage';
import ImagePreviewModal from '@/src/components/ImagePreviewModal';
import { useImagePreview } from '@/src/hooks/useImagePreview';
import useImageUpload from '@/src/hooks/useImageUpload';
import { printProducts, shareProductsPdf } from './components/ProductPrint';
import { AppText as Text } from '@/src/components/AppText';
import { CommonStyles } from '@/src/styles/common-styles';
// @ts-ignore
import productSample from '@assets/product_import_sample.xlsx';
const ProductScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const searchDebounceRef = React.useRef<any>(null);
  const router = useRouter();
  const { hasPermission } = usePermission();
  const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();
  const { downloadImage, isDownloading } = useImageUpload('product');
  const selectedTheme: any = useSelector(userTheme);
  const t: any = useSelector(currentScreenLangData('products')) || {};
  const c: any = useSelector(currentScreenLangData('common')) || {};
  const userStatusOptions = activeOptions(t);

  const products = useSelector(products_list_pagi);
  const loading = useSelector(products_list_pagi_loading);
  const totalRecords = useSelector(products_list_pagi_records);

  const categories = useSelector(product_cats_pagi);

  const companies = useSelector(selectCompaniesList) || [];

  const [pagination, setPagination] = useState(DEFAULT_PAGINATION);
  const [filterVisible, setFilterVisible] = useState(false);
  const [filters, setFilters] = useState({ searchValue: "", category_id: null, is_active: '2', company_id: null });

  const [isDataImportLoading, setIsDataImportLoading] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [selectedRows, setSelectedRows] = useState<any[]>([]);

  // Confirmation states
  const [confirmData, setConfirmData] = useState<{ id: any; action: 'status'; targetStatus?: number } | null>(null);

  const loadData = useCallback(async (page = pagination.pageIndex, search = filters.searchValue, currentFilters = filters) => {
    dispatch(setGlobalLoading(true));
    await dispatch(getAllProductsPagination({
      ...DEFAULT_PAGINATION,
      pageIndex: page,
      searchValue: search,
      category_id: currentFilters.category_id,
      is_active: currentFilters.is_active,
      company_id: currentFilters.company_id,
    }));
    dispatch(setGlobalLoading(false));
  }, [dispatch, pagination.pageSize]);

  useFocusEffect(
    useCallback(() => {
      dispatch(fetchCompanies());
      loadData();
    }, [loadData, dispatch])
  );

  const handleRecordFilter = (type: string, val: string) => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

    searchDebounceRef.current = setTimeout(async () => {
      const pagination = {
        pageSize: 50,
        pageIndex: 1,
        searchValue: val,
        module: '',
        status: '',
      };

      await dispatch(getAllProductCatPagination(pagination));

    }, 500);
  }
  const handleSearch = (val: string) => {
    setFilters({ ...filters, searchValue: val });
    loadData(1, val);
  };

  const handlePageChange = (page: number) => {
    setPagination(prev => ({ ...prev, pageIndex: page }));
    loadData(page);
  };

  const onActionPress = async (key: string, item: any) => {
    switch (key) {
      case 'view':
        router.push({
          pathname: ROUTES.MAIN.PRODUCT_VARIANT,
          params: { id: item.product_id, name: item.product_name }
        } as any);
        break;
      case 'edit':
        dispatch(setGlobalLoading(true));
        try {
          await dispatch(getSingleProduct(item.product_id));
          await dispatch(fetchUomDD());
          await dispatch(getAllProductCat());
          await dispatch(getDefaultCompany());
          router.push(`${ROUTES.MAIN.PRODUCT_FORM}?id=${item.product_id}` as any);
        } finally {
          dispatch(setGlobalLoading(false));
        }
        break;
      case 'add_variant':
        router.push(`${ROUTES.MAIN.PRODUCT_VARIANT_FORM}?productId=${item.product_id}` as any);
        break;
      case 'delete':
        handleDelete(item.product_id);
        break;
    }
  };

  const handleDelete = async (id: any) => {
    setIsActionLoading(true);
    try {
      const res = await dispatch(removeProduct(id));
      if (removeProduct.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Product deleted successfully' });
        loadData();
      } else {
        const errorMsg = (res.payload as any)?.message || String(res.payload || 'Product deletion failed');
        Toast.show({ type: 'error', text1: errorMsg });
      }
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleStatusToggle = (item: any) => {
    const newStatus = item.is_active === 1 ? 0 : 1;
    setConfirmData({ id: item.product_id, action: 'status', targetStatus: newStatus });
  };

  const confirmAction = async () => {
    if (!confirmData) return;

    setIsActionLoading(true);
    try {
      const res = await dispatch(activeProduct({ product_id: confirmData.id, is_active: confirmData.targetStatus! }));
      if (activeProduct.fulfilled.match(res)) {
        dispatch(updateProductStatusLocally({ product_id: confirmData.id, is_active: confirmData.targetStatus! }));
        Toast.show({ type: 'success', text1: 'Product status updated successfully' });
      } else {
        const errorMsg = (res.payload as any)?.message || String(res.payload || 'Product status update failed');
        Toast.show({ type: 'error', text1: errorMsg });
      }
    } finally {
      setIsActionLoading(false);
      setConfirmData(null);
    }
  };


  const gridColumns: GridField[] = [
    {
      field: 'product_image',
      header: t.product_image,
      isImage: true,
      body: (item) => (
        <DataTableImage
          images={item.product_image}
          onPress={() => handleImageClick(item.product_image)}
        />
      ),
    },
    { field: 'product_name', header: t.product_name, isTitle: true, required: true },
    { field: "description", header: t.product_description },
    { field: 'product_code', header: t.product_code, isSubtitle: true, required: true },
    { field: 'category_name', header: t.category },
    { field: "hsn_code", header: t.hsn, },
    { field: "gst_rate", header: t.gst_rate, body: (rowData) => rowData.gst_rate ? <Text>{rowData.gst_rate + "%"}</Text> : "-" },
    { field: 'company_name', header: t.company },
    { field: "base_uom_code", header: t.uom, },
    {
      field: 'is_active',
      header: t.active,
      isHeaderRight: true,
      body: (item: any) => (
        <AppSwitch
          value={item.is_active === 1}
          onValueChange={() => handleStatusToggle(item)}
          disabled={!hasPermission(permissionModule.PRODUCTS, permissionActions.ACTIVE)}
        />
      )
    },
    { field: "created_name", header: t.created_by },
    { field: "created_on", header: t.created_at, body: (r) => Utils.DateFormate(r.created_on) }
  ];

  const cardActions: CardAction[] = useMemo(() => {
    const actions: CardAction[] = [];
    if (hasPermission(permissionModule.PRODUCTS, permissionActions.VIEW)) {
      actions.push({ label: c.view, icon: 'eye-outline', key: 'view' });
    }
    if (hasPermission(permissionModule.PRODUCTS, permissionActions.EDIT)) {
      actions.push({ label: c.edit, icon: 'pencil-outline', key: 'edit' });
    }
    if (hasPermission(permissionModule.PRODUCTS, permissionActions.ADD_VARIANT)) {
      actions.push({ label: t.add_variant || 'Add Variant', icon: 'plus-circle-outline', key: 'add_variant' });
    }
    if (hasPermission(permissionModule.PRODUCTS, permissionActions.DELETE)) {
      actions.push({ label: c.delete, icon: 'delete-outline', key: 'delete', color: theme.colors.error });
    }
    return actions;
  }, [c, t, filters, hasPermission]);

  const categoryOptions = useMemo(() => [
    { label: c.all, value: null },
    ...categories.map((cat: any) => ({ label: cat.category_name, value: cat.category_id }))
  ], [categories, c]);

  const companyOptions = useMemo(() => [
    { label: c.all, value: null },
    ...companies.map((comp: any) => ({ label: comp.company_name, value: comp.company_id }))
  ], [companies, c]);

  const applyFilters = () => {
    setPagination(prev => ({ ...prev, pageSize: 10, pageIndex: 1 }));
    loadData(1, '', filters);
    setFilterVisible(false);
  };

  const clearFilters = () => {
    const initial = { searchValue: '', category_id: null, is_active: '2', company_id: null };
    setFilters(initial);
    setPagination(prev => ({ ...prev, pageIndex: 1 }));
    loadData(1, '', initial);
    setFilterVisible(false);
  };

  const handleNewProductClick = async () => {
    dispatch(setGlobalLoading(true));
    try {
      await dispatch(clearSingleProduct());
      await dispatch(fetchUomDD());
      await dispatch(getAllProductCat());
      await dispatch(getDefaultCompany());
      router.push(ROUTES.MAIN.PRODUCT_FORM as any)
    } finally {
      dispatch(setGlobalLoading(false));
    }
  }
  const handlePrint = async () => {
    if (selectedRows.length === 0) return;
    try {
      const ids = selectedRows?.map(p => p.product_id).join(",");
      let res = await dispatch(fetchProductPrint(ids));
      if (fetchProductPrint.fulfilled.match(res)) {
        await printProducts(res.payload);
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Print error' });
    }
  };

  const handleShare = async () => {
    if (selectedRows.length === 0) return;
    try {
      const ids = selectedRows?.map(p => p.product_id).join(",");
      let res = await dispatch(fetchProductPrint(ids));
      if (fetchProductPrint.fulfilled.match(res)) {
        await shareProductsPdf(res?.payload || []);
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Failed to share product' });
    }
  };

  const openFilter = async () => {
    await dispatch(getAllProductCatPagination(pagination));
    await dispatch(fetchCompanies());
    setFilterVisible(true);
  }

  const handleImportProduct = async (values: any) => {
    setIsDataImportLoading(true)
    try {
      let formData = new FormData()
      formData.append('excel', values.excel_file)
      formData.append('company_id', values.company_id)
      const response = await dispatch(importProductAsyncThunk(formData))
      if (importProductAsyncThunk.fulfilled.match(response)) {
        Toast.show({
          type: 'success',
          text1: 'Products imported successfully',
        });
        await dispatch(getAllProductsPagination(pagination));
        return true;
      } else {
        const error = response?.payload as any;
        const errorMsg = typeof error === 'string' ? error : (Array.isArray(error) ? error[0] : (error?.message || 'Check your excel file'));
        Toast.show({
          type: 'error',
          text1: errorMsg
        });
        return false;
      }
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: error?.message || 'Error occurred while importing products',
      });
      return false;

    } finally {
      setIsDataImportLoading(false)
    }
  }

  const isFilterActive = useMemo(() => {
    return filters.searchValue !== '' || filters.category_id !== null || filters.is_active !== '2' || filters.company_id !== null;
  }, [filters]);

  return (
    <PageContainer title={t.products || 'Products'}>
      <CommonDataTable
        gridName={GRID_NAMES.PRODUCT}
        data={products}
        totalRecords={totalRecords}
        loading={loading}
        gridColumns={gridColumns}
        searchPlaceholder={t.search_by}
        searchValue={filters.searchValue}
        onSearchChange={handleSearch}
        pagination={pagination}
        onPageChange={handlePageChange}
        showNewButton={hasPermission(permissionModule.PRODUCTS, permissionActions.ADD)}
        onNewPress={handleNewProductClick}
        newButtonLabel={t.new_product}
        showFilter
        onFilterPress={openFilter}
        filterActive={isFilterActive}
        onClearFilter={clearFilters}
        cardActions={cardActions}
        onActionPress={onActionPress}
        showImportButton={hasPermission(permissionModule.PRODUCTS, permissionActions.IMPORT)}
        onImport={handleImportProduct}
        sampleAsset={productSample}
        sampleFileName="product_import_sample.xlsx"
        importLoading={isDataImportLoading}
        importModalTitle={t.import_product || 'Import Products'}
        isShowCompanyDD={true}
        isSelectable={true}
        selectedRows={selectedRows}
        onSelectionChange={setSelectedRows}
        refreshing={loading}
        onRefresh={() => loadData(1)}
        headerRight={
          selectedRows.length > 0 && hasPermission(permissionModule.PRODUCTS, permissionActions.PRINT) ? (
            <View style={styles.headerActionRow}>
              <TouchableOpacity style={CommonStyles.iconBtn} onPress={handleShare}>
                <MaterialCommunityIcons name="share-variant" size={20} color={selectedTheme.primary} />
              </TouchableOpacity>
              <TouchableOpacity style={CommonStyles.iconBtn} onPress={handlePrint}>
                <MaterialCommunityIcons name="printer" size={20} color={selectedTheme.primary} />
              </TouchableOpacity>
            </View>
          ) : null
        }
      />

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={c.filter}
        onSubmit={applyFilters}
        onCancel={clearFilters}
      >
        <View style={{ paddingBottom: 8 }}>
          <View style={{ marginBottom: 12 }}>
            <Text style={CommonStyles.fieldLabel}>{t.category}</Text>
            <CustomDropdown
              options={categoryOptions}
              searchable={true}
              onSearch={(val) => handleRecordFilter('category', val)}
              value={filters.category_id}
              onSelect={(val) => setFilters({ ...filters, category_id: val })}
              placeholder={t.category}
              containerStyle={{ marginVertical: 0 }}
            />
          </View>

          <View style={{ marginBottom: 12 }}>
            <Text style={CommonStyles.fieldLabel}>{t.company}</Text>
            <CustomDropdown
              options={companyOptions}
              value={filters.company_id}
              onSelect={(val) => setFilters({ ...filters, company_id: val })}
              placeholder={t.company}
              containerStyle={{ marginVertical: 0 }}
            />
          </View>

          <View style={{ marginBottom: 0 }}>
            <Text style={CommonStyles.fieldLabel}>{t.active_status}</Text>
            <SegmentedControl
              options={userStatusOptions}
              value={filters.is_active}
              onSelect={(val) => setFilters({ ...filters, is_active: val })}
            />
          </View>
        </View>
      </BottomModal>

      <ImagePreviewModal
        visible={imagePreview.visible}
        images={imagePreview.images}
        currentIndex={imagePreview.index}
        onClose={closeImagePreview}
        onDownload={downloadImage}
        isDownloading={isDownloading}
      />

      {confirmData && (
        <ConfirmDialog
          visible={!!confirmData}
          message={confirmData.targetStatus === 1 ? c.activate_product : c.deactivate_product}
          onConfirm={confirmAction}
          onCancel={() => setConfirmData(null)}
          type="confirm"
          loading={isActionLoading}
        />
      )}
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  filterGroup: {
    ...CommonStyles.filterContent,
    paddingTop: 0,
  },
  filterLabel: {
    ...CommonStyles.fieldLabel,
    marginBottom: 8,
  },
  filterInput: {
    ...CommonStyles.filterInput,
    paddingHorizontal: 12,
  },
  headerActionRow: {
    ...CommonStyles.actionIconRow,
    gap: 4,
  },
});

export default ProductScreen;
