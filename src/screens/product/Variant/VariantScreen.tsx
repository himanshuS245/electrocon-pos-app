import React, { useState, useCallback, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, Image } from 'react-native';
import AppSwitch from '@components/AppSwitch';
import CommonDataTable, { GridField, CardAction } from '@components/CommonDataTable';
import { useDispatch, useSelector } from 'react-redux';
import {
  AppDispatch,
  currentScreenLangData,
  userTheme,
  variants_list,
  variants_list_loading,
  activeVariant,
  removeVariantAction,
  updateVariantStatusLocally,
  getAllVariantOfProduct,
  fetchVariantPrint,
  getSingleVariant,
  fetchUomDD,
  clearSingleVariant,
  setGlobalLoading,
} from '@store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import ROUTES from '@constants/route-constants';
import { GRID_NAMES, DEFAULT_PAGINATION } from '@constants/common-constants';
import { permissionModule, permissionActions } from '@constants/permission-constants';
import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import ConfirmDialog from '@components/ConfirmDialog';
import Breadcrumb from '@components/Breadcrumb';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { theme } from '@theme';
import usePermission from '@/src/hooks/use-permission';
import { Utils } from '@/src/services';
import DataTableImage from '@/src/components/DataTableImage';
import ImagePreviewModal from '@/src/components/ImagePreviewModal';
import { useImagePreview } from '@/src/hooks/useImagePreview';
import useImageUpload from '@/src/hooks/useImageUpload';
import { printProducts, shareProductsPdf } from '../components/ProductPrint';
import { CommonStyles } from '@/src/styles/common-styles';

const VariantScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { id, name } = useLocalSearchParams();
  const { hasPermission } = usePermission();

  const selectedTheme: any = useSelector(userTheme);
  const tv: any = useSelector(currentScreenLangData('variants')) || {};
  const t: any = useSelector(currentScreenLangData('products')) || {};
  const c: any = useSelector(currentScreenLangData('common')) || {};
  const l: any = useSelector(currentScreenLangData('layout')) || {};

  const variants = useSelector(variants_list);
  const loading = useSelector(variants_list_loading);

  const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();
  const { downloadImage, isDownloading } = useImageUpload('variant');

  const [pagination, setPagination] = useState(DEFAULT_PAGINATION);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRows, setSelectedRows] = useState<any[]>([]);

  const [confirmData, setConfirmData] = useState<{ id: any; action: 'status'; targetStatus?: number } | null>(null);

  const loadData = useCallback(async (page = pagination.pageIndex) => {
    if (!id) return;
    dispatch(setGlobalLoading(true));
    try {
      await dispatch(getAllVariantOfProduct(id));
    } finally {
      dispatch(setGlobalLoading(false));
    }
  }, [dispatch, id, pagination.pageIndex]);

  React.useEffect(() => {
    loadData();
  }, [id]);

  const onActionPress = async (key: string, item: any) => {
    switch (key) {
      case 'edit':
        dispatch(setGlobalLoading(true));
        try {
          await Promise.all([
            dispatch(fetchUomDD()),
            dispatch(getSingleVariant(item.variant_id as string))
          ]);
          router.push(`${ROUTES.MAIN.PRODUCT_VARIANT_FORM}?id=${item.variant_id}&productId=${id}` as any);
        } finally {
          dispatch(setGlobalLoading(false));
        }
        break;
      case 'delete':
        handleDelete(item.variant_id);
        break;
    }
  };
  const handleNewVariantClick = async () => {
    dispatch(setGlobalLoading(true));
    try {
      await dispatch(fetchUomDD());
      dispatch(clearSingleVariant());
      router.push(`${ROUTES.MAIN.PRODUCT_VARIANT_FORM}?productId=${id}` as any);
    } finally {
      dispatch(setGlobalLoading(false));
    }
  };
  const handleDelete = async (id: any) => {
    const res = await dispatch(removeVariantAction(id));
    if (removeVariantAction.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: 'Variant deleted successfully' });
      loadData();
    } else {
      const errorMsg = (res.payload as any)?.message || 'Variant deletion failed';
      Toast.show({ type: 'error', text1: errorMsg });
    }
  };

  const handleStatusToggle = (item: any) => {
    const newStatus = item.is_active === 1 ? 0 : 1;
    setConfirmData({ id: item.variant_id, action: 'status', targetStatus: newStatus });
  };

  const confirmAction = async () => {
    if (!confirmData) return;

    const res = await dispatch(activeVariant({ variant_id: confirmData.id, is_active: confirmData.targetStatus! }));
    if (activeVariant.fulfilled.match(res)) {
      dispatch(updateVariantStatusLocally({ variant_id: confirmData.id, is_active: confirmData.targetStatus! }));
      Toast.show({ type: 'success', text1: 'Variant status updated successfully' });
    } else {
      const errorMsg = (res.payload as any)?.message || String(res.payload || 'Variant status update failed');
      Toast.show({ type: 'error', text1: errorMsg });
    }
    loadData();
    setConfirmData(null);
  };


  const gridColumns: GridField[] = [
    {
      field: "image",
      header: t.product_image,
      isImage: true,
      body: (item) => (
        <DataTableImage
          images={item.variant_image}
          onPress={() => handleImageClick(item.variant_image)}
        />
      ),
    },
    { field: "variant_code", header: tv.variant_code, required: true, isSubtitle: true },
    { field: "selling_code", header: tv.selling_code, required: true },
    { field: "purchase_code", header: tv.purchase_code },
    { field: "is_include_gst", header: tv.include_gst, body: (rowData) => <Text>{rowData.is_include_gst ? "Yes" : "No"}</Text> },
    { field: "description", header: tv.description, isTitle: true },
    { field: "details", header: tv.details, },
    { field: "selling_price", header: tv.selling_price, body: (rowData) => <Text>{rowData.selling_price && rowData.selling_price != "0" && rowData.selling_price != "0.00" ? Utils.RupeesDisplay(rowData.selling_price) : "-"}</Text> },
    { field: "mrp", header: tv.mrp, body: (rowData) => <Text>{rowData.mrp && rowData.mrp != "0" && rowData.mrp != "0.00" ? Utils.RupeesDisplay(rowData.mrp) : "-"}</Text> },
    { field: "wholesale_price", header: tv.wholesale_price, body: (rowData) => <Text>{rowData.wholesale_price && rowData.wholesale_price != "0" && rowData.wholesale_price != "0.00" ? Utils.RupeesDisplay(rowData.wholesale_price) : "-"}</Text> },
    { field: "retail_price", header: tv.retail_price, body: (rowData) => <Text>{rowData.retail_price && rowData.retail_price != "0" && rowData.retail_price != "0.00" ? Utils.RupeesDisplay(rowData.retail_price) : "-"}</Text> },
    { field: "special_price", header: tv.special_price, body: (rowData) => <Text>{rowData.special_price && rowData.special_price != "0" && rowData.special_price != "0.00" ? Utils.RupeesDisplay(rowData.special_price) : "-"}</Text> },
    { field: "low_stock_limit", header: tv.stock_limit },
    { field: "reorder_level", header: tv.reorder_level },
    { field: "reorder_qty", header: tv.reorder_qty },
    { field: "base_uom_code", header: t.uom, },
    { field: "created_name", header: t.created_by },
    { field: "created_on", header: t.created_at, body: (r) => <Text>{Utils.DateFormate(r.created_on)}</Text> },
    {
      field: "active",
      header: tv.active,
      isHeaderRight: true,
      body: (item: any) => (
        <AppSwitch
          value={item.is_active === 1}
          onValueChange={() => handleStatusToggle(item)}
          disabled={!hasPermission(permissionModule.PRODUCTS, permissionActions.ACTIVE)}
        />
      )
    }
  ];

  const cardActions: CardAction[] = useMemo(() => {
    const actions: CardAction[] = [];
    if (hasPermission(permissionModule.PRODUCTS, permissionActions.EDIT_VARIANT)) {
      actions.push({ label: c.edit, icon: 'pencil-outline', key: 'edit' });
    }
    if (hasPermission(permissionModule.PRODUCTS, permissionActions.DELETE_VARIANT)) {
      actions.push({ label: c.delete, icon: 'delete-outline', key: 'delete', color: theme.colors.error });
    }
    return actions;
  }, [c, hasPermission]);

  const breadcrumbPaths = [
    { label: l.master, route: ROUTES.MAIN.DASHBOARD },
    { label: t.products, route: ROUTES.MAIN.PRODUCT },
    { label: name || tv.product_variant },
  ];

  const handleRefresh = async () => {
    setRefreshing(true);
    setPagination(DEFAULT_PAGINATION);
    await loadData(1);
    setRefreshing(false);
  };

  const handlePrint = async () => {
    if (selectedRows.length === 0) return;
    try {
      const ids = selectedRows?.map(p => p.variant_id).join(",");
      let res = await dispatch(fetchVariantPrint(ids));
      if (fetchVariantPrint.fulfilled.match(res)) {
        printProducts(res?.payload || []);
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Print error' });
    }
  };

  const handleShare = async () => {
    if (selectedRows.length === 0) return;
    try {
      const ids = selectedRows?.map(p => p.variant_id).join(",");
      let res = await dispatch(fetchVariantPrint(ids));
      if (fetchVariantPrint.fulfilled.match(res)) {
        await shareProductsPdf(res?.payload || []);
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Share error' });
    }
  };

  return (
    <PageContainer title={tv.product_variant}>
      <View style={{ paddingHorizontal: 16 }}>
        <Breadcrumb paths={breadcrumbPaths} />
      </View>

      <CommonDataTable
        gridName={GRID_NAMES.PRODUCT_VARIANT}
        data={variants}
        totalRecords={0}
        loading={loading}
        gridColumns={gridColumns}
        refreshing={refreshing || loading}
        onRefresh={handleRefresh}
        pagination={pagination}
        onNewPress={() => handleNewVariantClick()}
        newButtonLabel={t.add_variant}
        showNewButton={hasPermission(permissionModule.PRODUCTS, permissionActions.ADD_VARIANT)}
        cardActions={cardActions}
        onActionPress={onActionPress}
        isSelectable={true}
        selectedRows={selectedRows}
        onSelectionChange={setSelectedRows}
        headerRight={
          selectedRows.length > 0 && hasPermission(permissionModule.PRODUCTS, permissionActions.PRINT) ? (
            <View style={CommonStyles.actionIconRow}>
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
        />
      )}
    </PageContainer>
  );
};

const styles = StyleSheet.create({});

export default VariantScreen;
