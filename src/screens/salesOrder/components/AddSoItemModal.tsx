import React, { useEffect, useState, useCallback } from 'react';
import { View, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import SegmentedControl from '@components/SegmentedControl';
import SelectableItemCards from '@components/SelectableItemCards';
import { theme } from '@theme';
import { currentScreenLangData, AppDispatch } from '@store';
import { getAllProductCat, product_cats } from '../../product_category/product_category_slice';
import { GetProductByCategory, products_list } from '../../product/productSlice';
import { getAllVariantOfProduct, getVariantAllowUOM, variants_list, GetSearchVariant } from '../../product/Variant/variantSlice';
import { fetchItemDataBySKU } from '../salesOrderSlice';
import { fetchVariantByCode } from '../../purchaseOrder/purchaseOrderSlice';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { setGlobalLoading, userTheme } from '@store/slices/themeSlice';
import { Utils } from '@/src/services';
import { addItemStyles as styles } from '@/src/styles/add-item-styles';
import { DEFAULT_PRICE_TYPE } from '@/src/constants/priceType';

interface AddSoItemModalProps {
    visible: boolean;
    onClose: () => void;
    onSubmit: (items: any[]) => void;
    store_id: any;
    title: string;
    zeroStock?: number | boolean;
    stock_mode?: number;
    price_type?: string;
}

const AddSoItemModal: React.FC<AddSoItemModalProps> = ({
    visible,
    onClose,
    onSubmit,
    store_id,
    title,
    zeroStock = false,
    stock_mode = 2,
    price_type = DEFAULT_PRICE_TYPE,
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData("sales")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;
    const selectedTheme = useSelector(userTheme);

    const [currentTab, setCurrentTab] = useState('search');
    const [items, setItems] = useState<any[]>([]);
    const [searchItems, setSearchItems] = useState<any[]>([]);
    const [selectedSearchItems, setSelectedSearchItems] = useState<any[]>([]);

    const [code, setCode] = useState("");

    const ProCat = useSelector(product_cats);
    const products = useSelector(products_list);
    const variants = useSelector(variants_list);

    // Flow 1: Initialization
    useEffect(() => {
        if (visible) {
            dispatch(getAllProductCat());
            searchFormik.handleSubmit();
        }
    }, [visible, dispatch]);

    const getItemKey = (item: any) => item?.store_stock_id ? `ss_${item.store_stock_id}` : `var_${item?.variant_id}_${item?.store_id || 0}`;

    // Flow 6: Selection Synchronization
    useEffect(() => {
        if (!searchItems || searchItems.length === 0) {
            setSelectedSearchItems([]);
            return;
        }
        const selectedKeys = new Set(items.map((x: any) => getItemKey(x)));
        const preselected = searchItems.filter((s: any) => selectedKeys.has(getItemKey(s)));
        setSelectedSearchItems(preselected);
    }, [searchItems, items]);

    const setDataInItems = (data: any) => {
        const dataList = Array.isArray(data) ? data : [data];

        setItems(prevItems => {
            let updatedItems = [...prevItems];

            dataList.forEach((data) => {
                const alreadyAddedIndex = updatedItems.findIndex(
                    (item) => getItemKey(item) === getItemKey(data)
                );

                if (alreadyAddedIndex === -1) {
                    const gst_rate = Number(data.gst_rate || 0);
                    const selling_price = Number((data[price_type] ?? data.selling_price) || 0);

                    const newItem = {
                        product_image: data.product_image,
                        variant_image: data.variant_image,
                        store_stock_id: data.store_stock_id || null,
                        store_id: data.store_id || null,
                        store_name: data.store_name || '',
                        company_id: data.company_id || null,
                        company_name: data.company_name || data.company || '',
                        product_variant_name: data.product_variant_name,
                        hsn_code: data.hsn_code,
                        vendor_name: data.vendor_name,
                        uom_code: data.uom_code,
                        uom_id: data.uom_id,
                        variant_id: data.variant_id,
                        vendor_id: data.vendor_id,
                        selling_price,
                        store_stock_quantity: Number(data.quantity ?? 0),
                        quantity: 1,
                        gst_rate,
                        base_uom_code: data.base_uom_code,
                        base_uom_id: data.base_uom_id,
                        purchase_price: data.purchase_price,
                        is_include_gst: data.is_include_gst,
                    };
                    updatedItems.push(newItem);
                }
            });

            return updatedItems;
        });
    };

    // Flow 2: SKU Scan
    const handleScan = async (sku_number: string) => {
        if (sku_number) {
            try {
                const res = await dispatch(fetchItemDataBySKU(sku_number));
                if (fetchItemDataBySKU.fulfilled.match(res)) {
                    const data = res.payload.data[0];
                    if (data) setDataInItems(data);
                }
            } finally {
            }
        }
    };

    // Flow 3: Selling Code Search
    const handleCodeSearch = async (val: string) => {
        let payload = {
            key: "selling_code",
            value: val,
            store_id: store_id,
            zeroStock: zeroStock,
            stock_mode: stock_mode,
        };
        try {
            const response = await dispatch(fetchVariantByCode(payload));
            if (fetchVariantByCode.fulfilled.match(response)) {
                let data = response.payload.data;
                setSearchItems(data || []);
            }
        } finally {
            setCode("");
        }
    };

    // Flow 4: Text Search
    const handleSearch = async (values: any) => {
        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(GetSearchVariant(values));
            if (GetSearchVariant.fulfilled.match(res)) {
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
            variant_id: null,
            zeroStock: zeroStock,
            stock_mode: stock_mode,
        },
        onSubmit: (values) => handleSearch(values),
    });

    // Flow 5: Category -> Product -> Variant
    const handleCategoryChange = (value: any) => {
        searchFormik.setFieldValue('product_id', null);
        searchFormik.setFieldValue('variant_id', null);
        dispatch(GetProductByCategory({ category_id: value, store_id: store_id || 0 }));
    };

    const handleProductChange = (value: any) => {
        searchFormik.setFieldValue('variant_id', null);
        dispatch(getAllVariantOfProduct(value));
    };

    const handleSearchSelectionChange = (selectedRows: any[]) => {
        const currentSelectedKeys = new Set(selectedSearchItems.map(item => getItemKey(item)));
        const newSelectedKeys = new Set(selectedRows.map(item => getItemKey(item)));

        const newlySelected = selectedRows.filter(item => !currentSelectedKeys.has(getItemKey(item)));
        const newlyDeselected = selectedSearchItems.filter(item => !newSelectedKeys.has(getItemKey(item)));

        if (newlySelected.length > 0) {
            const uniqueToAdd = newlySelected.filter((it) => !items.some((x) => getItemKey(x) === getItemKey(it)));
            if (uniqueToAdd.length > 0) setDataInItems(uniqueToAdd);
        }

        if (newlyDeselected.length > 0) {
            setItems(prevItems => {
                return prevItems.filter(item =>
                    !newlyDeselected.some(deselected => getItemKey(deselected) === getItemKey(item))
                );
            });
        }

        const map = new Map();
        selectedRows.forEach((r) => {
            const k = getItemKey(r);
            if (!map.has(k)) map.set(k, r);
        });
        setSelectedSearchItems(Array.from(map.values()));
    };

    const getAllowUOM = async (variant_id: any) => {
        const res = await dispatch(getVariantAllowUOM(variant_id));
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

    // Flow 7: Submit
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
            onSubmit(dataItems);
            handleCancel();
        } catch (err) {
            console.error('Failed to prepare items', err);
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleCancel = () => {
        setItems([]);
        setSearchItems([]);
        setSelectedSearchItems([]);
        searchFormik.resetForm();
        setCode("");
        onClose();
    };

    return (
        <BottomModal
            visible={visible}
            onHide={handleCancel}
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

                <ScrollView style={styles.formScroll} keyboardShouldPersistTaps="handled">
                    {currentTab === 'search' ? (
                        <View style={styles.searchSection}>
                            <View style={styles.scanRow}>
                                <View style={styles.filterRow}>
                                    <TextInput
                                        style={styles.searchInput}
                                        placeholder={t.scan_sku}
                                        onSubmitEditing={(e) => handleScan(e.nativeEvent.text)}
                                        returnKeyType="search"
                                        placeholderTextColor="#94A3B8"
                                    />
                                </View>
                                <View style={styles.filterRow}>
                                    <TextInput
                                        style={styles.searchInput}
                                        placeholder={t.scan_selling_code}
                                        value={code}
                                        onChangeText={setCode}
                                        onSubmitEditing={() => handleCodeSearch(code)}
                                        returnKeyType="search"
                                        placeholderTextColor="#94A3B8"
                                    />
                                    {code.length > 0 && (
                                        <TouchableOpacity onPress={() => setCode('')} style={styles.clearIcon}>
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
                                    onChangeText={(val) => searchFormik.setFieldValue('searchValue', val)}
                                    onSubmitEditing={() => searchFormik.handleSubmit()}
                                    returnKeyType="search"
                                    placeholderTextColor="#94A3B8"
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
                                        <Text style={styles.searchBtnText}>{c.search || 'Search'}</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <View style={styles.resultsHeader}>
                                <Text style={styles.sectionTitle}>{t.select_items}</Text>
                                <Text style={styles.resultCount}>{searchItems.length} found</Text>
                            </View>

                            {searchItems && searchItems.length > 0 ? (
                                <SelectableItemCards
                                    items={searchItems}
                                    showGst={true}
                                    selectedItems={selectedSearchItems}
                                    onSelectionChange={handleSearchSelectionChange}
                                    getItemKey={getItemKey}
                                    showPriceQty={true}
                                    quantityKey={'quantity'}
                                    isItemSelectable={(item) => {
                                        const key = getItemKey(item);
                                        const alreadyPicked = items.some((x) => getItemKey(x) === key);
                                        if (!alreadyPicked) return true;
                                        return selectedSearchItems.some((s) => getItemKey(s) === key);
                                    }}
                                    getDisplay={(it) => ({
                                        title: `${it.product_variant_name || ''}${it.hsn_code ? ` (${it.hsn_code})` : ''}`,
                                        gstRate: it.gst_rate,
                                        uom: it.base_uom_code,
                                        vendor: it.vendor_name || it.vendor || (it.store_name ? `${it.store_name}${it.company_name ? ` • ${it.company_name}` : ''}` : it.company_name || ''),
                                        price: it[price_type] ?? it.selling_price,
                                        isIncludeGst: it.is_include_gst,
                                    })}
                                    scrollEnabled={false}
                                />
                            ) : (
                                <View style={styles.emptyContainer}>
                                    <Text style={styles.emptyText}>{c.items_not_available}</Text>
                                </View>
                            )}
                        </View>
                    ) : (
                        <View style={styles.selectedTab}>
                            <View style={styles.resultsHeader}>
                                <Text style={styles.sectionTitle}>{t.selected_items}</Text>
                                <TouchableOpacity onPress={() => {
                                    setItems([]);
                                    setSelectedSearchItems([]);
                                }}>
                                    <Text style={{ color: theme.colors.error, fontWeight: '600' }}>{c.clear_all || 'Clear All'}</Text>
                                </TouchableOpacity>
                            </View>
                            {items && items.length > 0 ? (
                                <SelectableItemCards
                                    items={items}
                                    selectedItems={items}
                                    showGst={true}
                                    onSelectionChange={(next) => {
                                        const nextKeys = new Set((next || []).map((x) => getItemKey(x)));
                                        setItems((prev) => prev.filter((p) => nextKeys.has(getItemKey(p))));
                                        setSelectedSearchItems((prevSel) => prevSel.filter((s) => nextKeys.has(getItemKey(s))));
                                    }}
                                    getItemKey={getItemKey}
                                    showPriceQty={true}
                                    quantityKey={'quantity'}
                                    formatPrice={(val) => {
                                        const num = Number(val);
                                        if (Number.isNaN(num)) return '';
                                        return Utils.RupeesDisplay(num);
                                    }}
                                    getDisplay={(it) => ({
                                        title: `${it.product_variant_name || ''}${it.hsn_code ? ` (${it.hsn_code})` : ''}`,
                                        gstRate: it.gst_rate,
                                        uom: it.base_uom_code,
                                        vendor: it.vendor_name || it.vendor || (it.store_name ? `${it.store_name}${it.company_name ? ` • ${it.company_name}` : ''}` : it.company_name || ''),
                                        price: it[price_type] ?? it.selling_price,
                                        isIncludeGst: it.is_include_gst,
                                    })}
                                    scrollEnabled={false}
                                />
                            ) : (
                                <View style={styles.emptyContainer}>
                                    <Text style={styles.emptyText}>{c.item_not_selected}</Text>
                                </View>
                            )}
                        </View>
                    )}
                </ScrollView>
            </View>
        </BottomModal>
    );
};

export default AddSoItemModal;
