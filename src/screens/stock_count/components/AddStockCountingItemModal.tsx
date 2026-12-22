import React, { useEffect, useState, useRef, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import SegmentedControl from '@components/SegmentedControl';
import SelectableItemCards from '@components/SelectableItemCards';
import { theme } from '@theme';
import { currentScreenLangData, userTheme, setGlobalLoading, AppDispatch } from '@store';
import { getAllProductCat, product_cats } from '../../product_category/product_category_slice';
import { GetProductByCategory, products_list } from '../../product/productSlice';
import { getAllVariantOfProduct, variants_list } from '../../product/Variant/variantSlice';
import { fetchVariantByCode } from '../../purchaseOrder/purchaseOrderSlice';
import { GetSearchStock } from '../../product/Variant/variantSlice';
import { getVariantAllowUOM } from '../../product/Variant/variantSlice';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Utils } from '@/src/services';
import { addItemStyles as styles } from '@/src/styles/add-item-styles';

interface AddStockCountingItemModalProps {
    visible: boolean;
    onClose: () => void;
    onSubmit: (items: any[]) => void;
    store_id: any;
}

const AddStockCountingItemModal: React.FC<AddStockCountingItemModalProps> = ({
    visible,
    onClose,
    onSubmit,
    store_id,
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData("stock_counting")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;
    const selectedTheme = useSelector(userTheme);

    const [currentTab, setCurrentTab] = useState('search');
    const [items, setItems] = useState<any[]>([]);
    const [searchItems, setSearchItems] = useState<any[]>([]);
    const [selectedSearchItems, setSelectedSearchItems] = useState<any[]>([]);

    const [scanVariant, setScanVariant] = useState('');
    const [scanPurchase, setScanPurchase] = useState('');

    const ProCat = useSelector(product_cats) || [];
    const products = useSelector(products_list) || [];
    const variants = useSelector(variants_list) || [];

    // Keep selection in sync
    useEffect(() => {
        if (!searchItems || searchItems.length === 0) {
            setSelectedSearchItems([]);
            return;
        }
        const selectedIds = new Set(items.map((x) => x.store_stock_id));
        const preselected = searchItems.filter((s) => selectedIds.has(s.store_stock_id));
        setSelectedSearchItems(preselected);
    }, [searchItems, items]);


    const setDataInItems = (data: any[]) => {
        const dataArray = Array.isArray(data) ? data : [data];
        setItems((prevItems) => {
            let updatedItems = [...prevItems];

            dataArray.forEach((item) => {
                const index = updatedItems.findIndex((existingItem) => existingItem.store_stock_id === item.store_stock_id);
                if (index === -1) {
                    const newItem = {
                        ...item,
                        product_image: item.product_image,
                        variant_image: item.variant_image,
                        store_stock_id: item.store_stock_id,
                        product_variant_name: item.product_variant_name,
                        hsn_code: item.hsn_code,
                        purchase_price: item.purchase_price,
                        vendor_name: item.vendor_name,
                        uom_code: item.base_uom_code,
                        uom_id: item.base_uom_id,
                        uom_name: item.base_uom_name,
                        variant_id: item.variant_id,
                        vendor_id: item.vendor_id,
                        total_quantity: item.total_quantity,
                        quantity: item.quantity,
                        stock_qty: item.quantity, // For card display
                        physical_qty: 0,
                        converted_qty: 0,
                        difference: 0 - Number(item.quantity || 0),
                        item_remarks: ""
                    };
                    updatedItems.push(newItem);
                }
            });

            return updatedItems;
        });
    };

    const handleScan = async (code: string, isPurchaseCode: boolean) => {
        if (!code.trim()) return;
        const payload = {
            key: isPurchaseCode ? "purchase_code" : "variant_code",
            value: code.trim(),
            store_id: store_id,
        };

        const res = await dispatch(fetchVariantByCode(payload));
        if (fetchVariantByCode.fulfilled.match(res)) {
            const data = res.payload.data;
            isPurchaseCode ? setSearchItems(data) : setDataInItems(data);
        }
    };

    const handleSearchSelectionChange = (selectedRows: any[]) => {
        // Get the currently selected IDs
        const currentSelectedIds = new Set(selectedSearchItems.map(item => item.store_stock_id));
        const newSelectedIds = new Set(selectedRows.map(item => item.store_stock_id));

        // Find newly selected items (in new but not in current)
        const newlySelected = selectedRows.filter(item => !currentSelectedIds.has(item.store_stock_id));

        // Find newly deselected items (in current but not in new)
        const newlyDeselected = selectedSearchItems.filter(item => !newSelectedIds.has(item.store_stock_id));

        // Add newly selected items to the items table (unique by store_stock_id)
        if (newlySelected.length > 0) {
            // Prevent duplicates by store_stock_id regardless of price/vendor
            const uniqueToAdd = newlySelected.filter((it) => !items.some((x) => x.store_stock_id === it.store_stock_id));
            if (uniqueToAdd.length > 0) setDataInItems(uniqueToAdd);
        }

        // Remove newly deselected items from the items table
        if (newlyDeselected.length > 0) {
            setItems(prevItems => {
                return prevItems.filter(item =>
                    !newlyDeselected.some(deselected => deselected.store_stock_id === item.store_stock_id)
                );
            });
        }

        // Normalize selection unique by store_stock_id
        const uniqueSelectionMap = new Map();
        selectedRows.forEach((r) => { if (!uniqueSelectionMap.has(r.store_stock_id)) uniqueSelectionMap.set(r.store_stock_id, r); });
        setSelectedSearchItems(Array.from(uniqueSelectionMap.values()));
    };


    const handleSearch = async (values: any) => {
        let res = await dispatch(GetSearchStock(values));
        if (GetSearchStock.fulfilled.match(res)) {
            let data = res.payload.data;
            setSearchItems(data);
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
            dispatch(GetProductByCategory({ category_id: value, store_id: store_id }))
        }
    };

    const handleProductChange = (value: any) => {
        searchFormik.setFieldValue('variant_id', null);
        if (value) {
            dispatch(getAllVariantOfProduct(value));
        }
    };

    const handleSubmit = async () => {
        if (items.length === 0) return;
        dispatch(setGlobalLoading(true));
        try {
            const preparedItems = await Promise.all(
                items.map(async (item) => {
                    const res = await dispatch(getVariantAllowUOM(item.variant_id));
                    const allowUoms = getVariantAllowUOM.fulfilled.match(res) ? res.payload.data : [];
                    return {
                        ...item,
                        allowUoms: allowUoms || []
                    };
                })
            );
            onSubmit(preparedItems);
            onClose();
            setItems([]);
            setSearchItems([]);
            setSelectedSearchItems([]);
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    useEffect(() => {
        if (visible) {
            dispatch(getAllProductCat());
            searchFormik.handleSubmit();
        }
    }, [visible]);

    return (
        <BottomModal
            visible={visible}
            onHide={onClose}
            title={t.add_item || "Add Items"}
            submitLabel={`${c.submit} (${items.length})`}
            onSubmit={handleSubmit}
            submitDisabled={items.length === 0}
        >
            <View style={styles.container}>
                <SegmentedControl
                    options={[
                        { label: c.select_items || 'Search', value: 'search' },
                        { label: `${c.selected_items || 'Selected'} (${items.length})`, value: 'selected' },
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
                                        placeholder={t.scan_variant || 'Scan Barcode'}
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
                                        placeholder={t.scan_purchase || 'Scan Purchase Code'}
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
                                    style={styles.searchInput}
                                    placeholder={c.search_by_product}
                                    value={searchFormik.values.searchValue}
                                    onChangeText={(val) => searchFormik.setFieldValue('searchValue', val)}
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
                                    label={c.category}
                                    options={ProCat.map((x: any) => ({ label: x.category_name, value: x.category_id }))}
                                    value={searchFormik.values.category_id}
                                    onSelect={(val) => {
                                        searchFormik.setFieldValue('category_id', val);
                                        handleCategoryChange(val);
                                    }}
                                    containerStyle={styles.dropdown}
                                    searchable
                                    showClear
                                />
                                <CustomDropdown
                                    label={c.product}
                                    options={products.map((x: any) => ({ label: x.product_name, value: x.product_id }))}
                                    value={searchFormik.values.product_id}
                                    onSelect={(val) => {
                                        searchFormik.setFieldValue('product_id', val);
                                        handleProductChange(val);
                                    }}
                                    disabled={!searchFormik.values.category_id}
                                    containerStyle={styles.dropdown}
                                    searchable
                                    showClear
                                />
                            </View>

                            <View style={styles.dropdownGrid}>
                                <CustomDropdown
                                    label={c.variant}
                                    options={variants.map((x: any) => ({ label: x.product_variant_name, value: x.variant_id }))}
                                    value={searchFormik.values.variant_id}
                                    onSelect={(val) => searchFormik.setFieldValue('variant_id', val)}
                                    disabled={!searchFormik.values.product_id}
                                    containerStyle={styles.dropdown}
                                    searchable
                                    showClear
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
                            <Text style={styles.sectionTitle}>{c.results || 'Results'}</Text>
                            <Text style={styles.resultCount}>{searchItems.length} {c.found}</Text>
                        </View>

                        <SelectableItemCards
                            items={searchItems}
                            selectedItems={selectedSearchItems}
                            onSelectionChange={handleSearchSelectionChange}
                            dataKey={'store_stock_id'}
                            showPriceQty={true}
                            quantityKey={'quantity'}
                            isItemSelectable={(item) => {
                                const alreadyPicked = items.some((x) => x.store_stock_id === item.store_stock_id);
                                if (!alreadyPicked) return true;
                                return selectedSearchItems.some((s) => s.store_stock_id === item.store_stock_id);
                            }}
                            formatPrice={(val) => {
                                const num = Number(val);
                                if (Number.isNaN(num)) return '';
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
                    <View style={styles.formScroll}>
                        <View style={styles.resultsHeader}>
                            <Text style={styles.sectionTitle}>{t.selected_items || "Selected Items"}</Text>
                            <TouchableOpacity onPress={() => {
                                setItems([]);
                                setSelectedSearchItems([]);
                            }}>
                                <Text style={{ color: theme.colors.error, fontWeight: '700' }}>{c.clear_all}</Text>
                            </TouchableOpacity>
                        </View>
                        <SelectableItemCards
                            items={items}
                            selectedItems={items}
                            onSelectionChange={(next) => {
                                const nextIds = new Set((next || []).map((x) => x.store_stock_id));
                                setItems((prev) => prev.filter((p) => nextIds.has(p.store_stock_id)));
                                setSelectedSearchItems((prevSel) => prevSel.filter((s) => nextIds.has(s.store_stock_id)));
                            }}
                            dataKey={'store_stock_id'}
                            showPriceQty={true}
                            quantityKey={'quantity'}
                            isItemSelectable={() => true}
                            formatPrice={(val) => {
                                const num = Number(val);
                                if (Number.isNaN(num)) return '';
                                return Utils.RupeesDisplay(num);
                            }}
                            getDisplay={(it) => ({
                                title: `${it.product_variant_name || ''}${it.hsn_code ? ` (${it.hsn_code})` : ''}`,
                                gstRate: it.gst_rate,
                                uom: it.uom_code,
                                vendor: it.vendor_name || it.vendor || '',
                                price: it.price ?? it.purchase_price ?? it.po_price ?? it.selling_price ?? '',
                            })}
                            scrollEnabled={false}
                        />
                    </View>
                )}
            </View>
        </BottomModal>
    );
};

export default AddStockCountingItemModal;
