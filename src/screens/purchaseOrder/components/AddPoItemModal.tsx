import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import SegmentedControl from '@components/SegmentedControl';
import SelectableItemCards from '@components/SelectableItemCards';
import { theme } from '@theme';
import { currentScreenLangData } from '@store';
import { getAllProductCat, product_cats } from '../../product_category/product_category_slice';
import { GetProductByCategory, products_list } from '../../product/productSlice';
import { getAllVariantOfProduct, getVariantAllowUOM, variants_list, GetSearchVariantPO } from '../../product/Variant/variantSlice';
import { fetchVariantByCode, CheckUnassignedStockPO } from '../purchaseOrderSlice';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { setGlobalLoading, userTheme } from '@store/slices/themeSlice';
import { Utils } from '@/src/services';
import { addItemStyles as styles } from '@/src/styles/add-item-styles';
import UnassignedStockModal from '@/src/components/UnassignedStockModal';

interface AddPoItemModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (items: any[]) => void;
  store_id: any;
  title: string;
}

const AddPoItemModal: React.FC<AddPoItemModalProps> = ({
  visible,
  onClose,
  onSubmit,
  store_id,
  title,
}) => {
  const dispatch = useDispatch();
  const t = useSelector(currentScreenLangData("purchase_enquiry"));
  const c = useSelector(currentScreenLangData("common"));
  const selectedTheme = useSelector(userTheme);

  const [currentTab, setCurrentTab] = useState('search');
  const [items, setItems] = useState<any[]>([]);
  const [searchItems, setSearchItems] = useState<any[]>([]);
  const [selectedSearchItems, setSelectedSearchItems] = useState<any[]>([]);

  const [scanVariant, setScanVariant] = useState('');
  const [scanPurchase, setScanPurchase] = useState('');
  const [unassignedDialogVisible, setUnassignedDialogVisible] = useState(false);
  const [unassignedItems, setUnassignedItems] = useState<any[]>([]);
  const [pendingPreparedItems, setPendingPreparedItems] = useState<any[]>([]);

  // Keep selection in sync with current added items and latest search results
  useEffect(() => {
    if (!searchItems || searchItems.length === 0) {
      setSelectedSearchItems([]);
      return;
    }
    const selectedIds = new Set(items.map((x: any) => x.variant_id));
    const preselected = searchItems.filter((s: any) => selectedIds.has(s.variant_id));
    setSelectedSearchItems(preselected);
  }, [searchItems, items]);

  const ProCat = useSelector(product_cats);
  const products = useSelector(products_list);
  const variants = useSelector(variants_list);

  const setDataInItems = (data: any) => {
    const dataArray = Array.isArray(data) ? data : [data];

    setItems((prevItems) => {
      let updatedItems: any = [...prevItems];

      dataArray.forEach((item) => {
        const index = updatedItems.findIndex(
          (existingItem: any) => existingItem.variant_id === item.variant_id
        );

        if (index !== -1) {
          updatedItems[index] = {
            ...updatedItems[index],
            quantity: updatedItems[index].quantity + 1
          };
        } else {
          // Item doesn't exist, add new item with all data
          updatedItems = [
            ...updatedItems,
            {
              ...item, // Spread all item properties
              quantity: 1 // Set initial quantity to 1
            }
          ];
        }
      });

      return updatedItems;
    });
  };

  const handleScan = async (code: string, isPurchaseCode: boolean) => {
    let payload = {
      key: isPurchaseCode ? "purchase_code" : "variant_code",
      value: code.trim(),
      store_id: store_id,
    }

    if (code.trim()) {
      let res = await dispatch(fetchVariantByCode(payload) as any);
      if (fetchVariantByCode.fulfilled.match(res)) {
        let data = res.payload.data;
        isPurchaseCode ? setSearchItems(data) : setDataInItems(data);
      }
    }
  };

  const handleCancel = () => {
    setItems([]);
    setSearchItems([]);
    setSelectedSearchItems([]);
    searchFormik.resetForm();
    onClose();
  };

  const handleSearchSelectionChange = (selectedRows: any[]) => {
    // Get the currently selected IDs
    const currentSelectedIds = new Set(selectedSearchItems.map((item: any) => item.variant_id));
    const newSelectedIds = new Set(selectedRows.map((item: any) => item.variant_id));

    // Find newly selected items (in new but not in current)
    const newlySelected = selectedRows.filter((item: any) => !currentSelectedIds.has(item.variant_id));

    // Find newly deselected items (in current but not in new)
    const newlyDeselected = selectedSearchItems.filter((item: any) => !newSelectedIds.has(item.variant_id));

    // Add newly selected items to the items table (unique by variant_id)
    if (newlySelected.length > 0) {
      // Prevent duplicates by variant_id regardless of price/vendor
      const uniqueToAdd = newlySelected.filter((it: any) => !items.some((x) => x.variant_id === it.variant_id));
      if (uniqueToAdd.length > 0) setDataInItems(uniqueToAdd);
    }

    // Remove newly deselected items from the items table
    if (newlyDeselected.length > 0) {
      setItems(prevItems => {
        return prevItems.filter((item: any) =>
          !newlyDeselected.some(deselected => deselected.variant_id === item.variant_id)
        );
      });
    }

    // Normalize selection unique by variant_id
    const uniqueSelectionMap = new Map();
    selectedRows.forEach((r: any) => { if (!uniqueSelectionMap.has(r.variant_id)) uniqueSelectionMap.set(r.variant_id, r); });
    setSelectedSearchItems(Array.from(uniqueSelectionMap.values()));
  };

  const handleSearch = async (values: any) => {
    dispatch(setGlobalLoading(true));
    try {
      let res = await dispatch(GetSearchVariantPO(values) as any);
      if (GetSearchVariantPO.fulfilled.match(res)) {
        let data = res.payload.data;
        setSearchItems(data || []);
      }
    } finally {
      dispatch(setGlobalLoading(false));
    }
  };

  const searchFormik = useFormik({
    enableReinitialize: true,
    initialValues: {
      searchValue: "",
      category_id: null,
      store_id: store_id,
      product_id: null,
      variant_id: null
    },
    onSubmit: (values) => handleSearch(values),
  });

  const handleCategoryChange = (value: any) => {
    searchFormik.setFieldValue('product_id', null);
    searchFormik.setFieldValue('variant_id', null);
    if (value) {
      dispatch(GetProductByCategory({ category_id: value, store_id: store_id }) as any);
    }
  };

  const handleProductChange = (value: any) => {
    searchFormik.setFieldValue('variant_id', null);
    if (value) {
      dispatch(getAllVariantOfProduct(value) as any);
    }
  };

  const getAllowUOM = async (variant_id: any) => {
    const res = await dispatch(getVariantAllowUOM(variant_id) as any);
    if (getVariantAllowUOM.fulfilled.match(res)) {
      const data = res?.payload?.data;
      const allowUoms = (data || []).map((uom: any) => ({
        uom_id: uom?.uom_id,
        uom_code: uom?.uom_code,
        uom_name: uom?.uom_name,
        is_decimal_allow: uom?.is_decimal_allow
      }));
      return allowUoms;
    }
    return [];
  };

  const handleSubmit = async () => {
    if (items.length === 0) return;
    dispatch(setGlobalLoading(true));
    try {
      const dataItems = await Promise.all(
        items?.map(async (item) => {
          const allowUoms = await getAllowUOM(item?.variant_id);
          return {
            ...item,
            allowUoms: allowUoms || []
          };
        })
      );

      const variantIds = items.map(item => item.variant_id).filter(Boolean).join(',');

      if (store_id && variantIds) {
        const res: any = await dispatch(CheckUnassignedStockPO({ store_id, variant_ids: variantIds }) as any);
        if (CheckUnassignedStockPO.fulfilled.match(res)) {
          const unassignedData = res?.payload?.data || res?.payload || [];
          if (Array.isArray(unassignedData) && unassignedData.length > 0) {
            setUnassignedItems(unassignedData);
            setPendingPreparedItems(dataItems);
            setUnassignedDialogVisible(true);
            return;
          }
        }
      }

      onSubmit(dataItems);
      handleCancel();
    } catch (err) {
      console.error('Failed to prepare items', err);
    } finally {
      dispatch(setGlobalLoading(false));
    }
  };

  const handleConfirmUnassigned = () => {
    onSubmit(pendingPreparedItems);
    setUnassignedDialogVisible(false);
    setUnassignedItems([]);
    setPendingPreparedItems([]);
    handleCancel();
  };

  useEffect(() => {
    if (visible) {
      dispatch(getAllProductCat() as any);
      searchFormik.handleSubmit();
    }
  }, [visible]);

  return (
    <BottomModal
      visible={visible}
      onHide={onClose}
      title={title}
      submitLabel={`${c.submit} (${items.length})`}
      onSubmit={handleSubmit}
      submitDisabled={items.length === 0}
    >
      <View style={styles.container}>
        <SegmentedControl
          options={[
            { label: t.select_items || 'Search', value: 'search' },
            { label: `${t.selected_items || 'Selected'} (${items.length})`, value: 'selected' },
          ]}
          value={currentTab}
          onSelect={(val) => setCurrentTab(val)}
          containerStyle={styles.tabs}
        />

        {currentTab === 'search' ? (
          <View style={styles.formScroll}>
            <View style={styles.searchSection}>
              <View style={styles.scanRow}>
                <View style={styles.filterRow}>
                  <TextInput
                    style={styles.searchInput}
                    placeholder={t.scan_placeholder || 'Scan Barcode'}
                    value={scanVariant}
                    onChangeText={setScanVariant}
                    onSubmitEditing={(e) => {
                      handleScan(e.nativeEvent.text, false);
                      setScanVariant('');
                    }}
                    returnKeyType="search"
                  />
                  {scanVariant.length > 0 && (
                    <TouchableOpacity onPress={() => setScanVariant('')} style={styles.clearIcon}>
                      <MaterialCommunityIcons name="close-circle" size={18} color="#94A3B8" />
                    </TouchableOpacity>
                  )}
                </View>
                <View style={styles.filterRow}>
                  <TextInput
                    style={styles.searchInput}
                    placeholder={t.scan_purchase_code_placeholder || 'Scan Purchase Code'}
                    value={scanPurchase}
                    onChangeText={setScanPurchase}
                    onSubmitEditing={(e) => {
                      handleScan(e.nativeEvent.text, true);
                      setScanPurchase('');
                    }}
                    returnKeyType="search"
                  />
                  {scanPurchase.length > 0 && (
                    <TouchableOpacity onPress={() => setScanPurchase('')} style={styles.clearIcon}>
                      <MaterialCommunityIcons name="close-circle" size={18} color="#94A3B8" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <View style={styles.filterRow}>
                <TextInput
                  style={[styles.searchInput, { flex: 1 }]}
                  placeholder={c.search_by_product}
                  value={searchFormik.values.searchValue}
                  onChangeText={(val) => {
                    searchFormik.setFieldValue('searchValue', val);
                  }}
                  onSubmitEditing={() => searchFormik.handleSubmit()}
                  returnKeyType="search"
                />
                {searchFormik.values.searchValue.length > 0 && (
                  <TouchableOpacity onPress={() => searchFormik.setFieldValue('searchValue', '')} style={styles.clearIcon}>
                    <MaterialCommunityIcons name="close-circle" size={18} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.dropdownGrid}>
                <CustomDropdown
                  label={t.category}
                  options={ProCat.map((x: any) => ({ label: x.category_name, value: x.category_id }))}
                  value={searchFormik.values.category_id}
                  onSelect={(val) => {
                    searchFormik.setFieldValue('category_id', val);
                    handleCategoryChange(val);
                  }}
                  containerStyle={styles.dropdown}
                  showClear
                  searchable
                />
                <CustomDropdown
                  label={t.product}
                  options={products.map((x: any) => ({ label: x.product_name, value: x.product_id }))}
                  value={searchFormik.values.product_id}
                  onSelect={(val) => {
                    searchFormik.setFieldValue('product_id', val);
                    handleProductChange(val);
                  }}
                  disabled={!searchFormik.values.category_id}
                  containerStyle={styles.dropdown}
                  showClear
                  searchable
                />
              </View>
              <View style={styles.dropdownGrid}>
                <CustomDropdown
                  label={t.variant}
                  options={variants.map((x: any) => ({ label: x.product_variant_name, value: x.variant_id }))}
                  value={searchFormik.values.variant_id}
                  onSelect={(val) => {
                    searchFormik.setFieldValue('variant_id', val);
                  }}
                  disabled={!searchFormik.values.product_id}
                  containerStyle={styles.dropdown}
                  showClear
                  searchable
                />
                <View style={{ flex: 1, justifyContent: 'flex-end', paddingBottom: theme.spacing.s }}>
                  <TouchableOpacity
                    style={[styles.searchBtn, { backgroundColor: selectedTheme.primary }]}
                    onPress={() => searchFormik.handleSubmit()}
                  >
                    <Text style={styles.searchBtnText}>{c.search}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View style={styles.resultsHeader}>
              <Text style={styles.sectionTitle}>{t.select_items}</Text>
              <Text style={styles.resultCount}>{searchItems.length} found</Text>
            </View>

            <SelectableItemCards
              items={searchItems}
              selectedItems={selectedSearchItems}
              onSelectionChange={handleSearchSelectionChange}
              isItemSelectable={(item) => {
                const alreadyPicked = items.some((x) => x.variant_id === item.variant_id);
                if (!alreadyPicked) return true;
                return selectedSearchItems.some((s) => s.variant_id === item.variant_id);
              }}
              formatPrice={(val) => {
                const num = Number(val);
                if (Number.isNaN(num) || Number(num) === 0) return '';
                return Utils.RupeesDisplay(num);
              }}
              getDisplay={(it) => ({
                title: `${it.product_variant_name || ''}${it.hsn_code ? ` (${it.hsn_code})` : ''}`,
                gstRate: it.gst_rate,
                uom: it.base_uom_code,
                vendor: it.vendor_name || it.vendor || '',
                price: it.price ?? it.purchase_price ?? it.po_price ?? it.selling_price ?? '',
              })}
              scrollEnabled={false}
            />
          </View>
        ) : (
          <View style={styles.selectedTab}>
            <View style={styles.resultsHeader}>
              <Text style={styles.sectionTitle}>{t.selected_items}</Text>
              <TouchableOpacity onPress={() => {
                setItems([]);
              }}>
                <Text style={{ color: theme.colors.error, fontWeight: '600' }}>{c.clear_all || 'Clear All'}</Text>
              </TouchableOpacity>
            </View>
            <SelectableItemCards
              items={items}
              selectedItems={items}
              onSelectionChange={(next) => setItems(next)}
              showPriceQty
              scrollEnabled={false}
            />
          </View>
        )}
      </View>

      <UnassignedStockModal
        visible={unassignedDialogVisible}
        items={unassignedItems}
        onConfirm={handleConfirmUnassigned}
        onCancel={() => setUnassignedDialogVisible(false)}
      />
    </BottomModal>
  );
};

export default AddPoItemModal;
