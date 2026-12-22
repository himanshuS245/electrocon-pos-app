import React, { useEffect, useState, useMemo } from 'react';
import { View, TouchableOpacity, ScrollView, TextInput, StyleSheet } from 'react-native';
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
import { getAllVariantOfProduct, variants_list, GetSearchVariantGRN } from '../../product/Variant/variantSlice';
import { fetchPOSearchGRN, fetchPoItemsByPoId, selectGrnSearchResults } from '../../purchaseOrder/purchaseOrderSlice';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { setGlobalLoading, userTheme } from '@store/slices/themeSlice';
import { Utils } from '@/src/services';
import { addItemStyles as styles } from '@/src/styles/add-item-styles';

interface AddGRNItemModalProps {
    visible: boolean;
    onClose: () => void;
    onSubmit: (items: any[]) => void;
    vendor_id: any;
    store_id: any;
    grn_id: any;
    title: string;
}

const AddGRNItemModal: React.FC<AddGRNItemModalProps> = ({
    visible,
    onClose,
    onSubmit,
    vendor_id,
    store_id,
    grn_id,
    title,
}) => {
    const dispatch = useDispatch();
    const t = useSelector(currentScreenLangData("grn"));
    const c = useSelector(currentScreenLangData("common"));
    const selectedTheme = useSelector(userTheme);

    const [currentTab, setCurrentTab] = useState('search');
    const [items, setItems] = useState<any[]>([]);
    const [searchItems, setSearchItems] = useState<any[]>([]);
    const [selectedSearchItems, setSelectedSearchItems] = useState<any[]>([]);
    const [poSearchValue, setPoSearchValue] = useState('');
    const [showPoSuggestions, setShowPoSuggestions] = useState(false);

    const grnSearchResults = useSelector(selectGrnSearchResults);
    const ProCat = useSelector(product_cats);
    const products = useSelector(products_list);
    const variants = useSelector(variants_list);

    // Sync selection with main items list
    useEffect(() => {
        if (!searchItems || searchItems.length === 0) {
            setSelectedSearchItems([]);
            return;
        }
        const selectedUids = new Set(items.map((x: any) => x.__uid));
        const preselected = searchItems.filter((s: any) => selectedUids.has(s.__uid));
        setSelectedSearchItems(preselected);
    }, [searchItems, items]);

    const setDataInItems = (data: any[]) => {
        const dataArray = Array.isArray(data) ? data : [data];
        setItems((prevItems) => {
            let updatedItems = [...prevItems];
            dataArray.forEach((item) => {
                const uid = item.__uid || `${item.po_id ?? 0}_${item.variant_id}`;
                const index = updatedItems.findIndex(
                    (existingItem) => existingItem.__uid === uid
                );
                if (index === -1) {
                    updatedItems = [
                        ...updatedItems,
                        {
                            ...item,
                            __uid: uid,
                            discount_type: item.discount_type || 'percent',
                            quantity: item.quantity || (item.remaining_qty > 0 ? parseFloat(item.remaining_qty).toFixed(2) : 1),
                            received_quantity: item.received_quantity !== undefined ? parseFloat(item.received_quantity).toFixed(2) : 0,
                            remaining_qty: item.remaining_qty !== undefined ? parseFloat(item.remaining_qty).toFixed(2) : 0,
                            unit_price: Number(item.unit_price) || 0,
                            po_price: Number(item.unit_price) || 0,
                            gst_rate: Number(item.gst_rate) || 0
                        }
                    ];
                }
            });

            return updatedItems;
        });
    };

    const handleCancel = () => {
        setItems([]);
        setSearchItems([]);
        setSelectedSearchItems([]);
        setPoSearchValue('');
        setShowPoSuggestions(false);
        searchFormik.resetForm();
        onClose();
    };

    const handleSearchSelectionChange = (selectedRows: any[]) => {
        const currentSelectedUids = new Set(selectedSearchItems.map(item => item.__uid));
        const newSelectedUids = new Set(selectedRows.map(item => item.__uid));

        const newlySelected = selectedRows.filter(item => !currentSelectedUids.has(item.__uid));
        const newlyDeselected = selectedSearchItems.filter(item => !newSelectedUids.has(item.__uid));

        if (newlySelected.length > 0) {
            const uniqueToAdd = newlySelected.filter((it) => !items.some((x) => x.__uid === it.__uid));
            if (uniqueToAdd.length > 0) setDataInItems(uniqueToAdd);
        }

        if (newlyDeselected.length > 0) {
            setItems(prevItems => {
                return prevItems.filter(item =>
                    !newlyDeselected.some(deselected => deselected.__uid === item.__uid)
                );
            });
        }

        const uniqueSelectionMap = new Map();
        selectedRows.forEach((r) => { if (!uniqueSelectionMap.has(r.__uid)) uniqueSelectionMap.set(r.__uid, r); });
        setSelectedSearchItems(Array.from(uniqueSelectionMap.values()));
    };

    const handleSubmit = () => {
        onSubmit(items);
        handleCancel();
    };

    const handleSearch = async (values: any) => {
        dispatch(setGlobalLoading(true));
        try {
            let res = await dispatch(GetSearchVariantGRN(values) as any);
            if (GetSearchVariantGRN.fulfilled.match(res)) {
                let data = res.payload.data || [];
                const dataWithUid = data.map((d: any, i: number) => ({
                    __uid: `${d.po_id ?? 0}_${d.variant_id}_${i}`,
                    ...d
                }));
                setSearchItems(dataWithUid);
                setShowPoSuggestions(false);
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handlePoSearch = (val: string) => {
        setPoSearchValue(val);
        if (val.length > 1) {
            dispatch(fetchPOSearchGRN({ query: val, vendor_id, store_id }) as any);
            setShowPoSuggestions(true);
        } else {
            setShowPoSuggestions(false);
        }
    };

    const onSelectPO = async (selectedPO: any) => {
        setPoSearchValue(selectedPO.po_number);
        setShowPoSuggestions(false);
        dispatch(setGlobalLoading(true));
        try {
            let res = await dispatch(fetchPoItemsByPoId(selectedPO.po_id) as any);
            if (fetchPoItemsByPoId.fulfilled.match(res)) {
                let data = res.payload.data || [];
                const dataWithUid = data.map((d: any, i: number) => ({
                    __uid: `${d.po_id ?? 0}_${d.variant_id}_${i}`,
                    ...d
                }));
                setSearchItems(dataWithUid);
                setSelectedSearchItems([]); // reset selection for fresh PO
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
            grn_id: grn_id,
            vendor_id: vendor_id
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

    useEffect(() => {
        if (visible) {
            dispatch(getAllProductCat() as any);
            const defaultValues = {
                searchValue: "",
                category_id: null,
                store_id: store_id,
                product_id: null,
                variant_id: null,
                grn_id: grn_id,
                vendor_id: vendor_id
            };
            handleSearch(defaultValues);
        }
    }, [visible]);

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

                {currentTab === 'search' ? (
                    <View style={styles.formScroll}>
                        <View style={styles.searchSection}>
                            {/* PO Search Section */}
                            <View style={styles.filterRow}>
                                <TextInput
                                    style={[styles.searchInput, { flex: 1 }]}
                                    placeholder={t.search_po || "Search Purchase Order"}
                                    value={poSearchValue}
                                    onChangeText={handlePoSearch}
                                />
                                {poSearchValue.length > 0 && (
                                    <TouchableOpacity onPress={() => { setPoSearchValue(''); setShowPoSuggestions(false); }} style={styles.clearIcon}>
                                        <MaterialCommunityIcons name="close-circle" size={18} color="#94A3B8" />
                                    </TouchableOpacity>
                                )}
                            </View>

                            {showPoSuggestions && grnSearchResults && grnSearchResults.length > 0 && (
                                <View style={localStyles.suggestionsContainer}>
                                    <ScrollView nestedScrollEnabled style={{ maxHeight: 200 }}>
                                        {grnSearchResults.map((item: any) => (
                                            <TouchableOpacity
                                                key={item.po_id}
                                                style={localStyles.suggestionItem}
                                                onPress={() => onSelectPO(item)}
                                            >
                                                <Text style={localStyles.suggestionTitle}>{item.po_number}</Text>
                                                {item.vendor_name && <Text style={localStyles.suggestionSubtitle}>{item.vendor_name}</Text>}
                                            </TouchableOpacity>
                                        ))}
                                    </ScrollView>
                                </View>
                            )}

                            <View style={localStyles.orContainer}>
                                <View style={localStyles.orLine} />
                                <Text style={localStyles.orText}>{t.or || 'OR'}</Text>
                                <View style={localStyles.orLine} />
                            </View>

                            {/* Catalog Search Section */}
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
                                const alreadyPicked = items.some((x) => x.__uid === item.__uid);
                                if (!alreadyPicked) return true;
                                return selectedSearchItems.some((s) => s.__uid === item.__uid);
                            }}
                            formatPrice={(val) => {
                                const num = Number(val);
                                if (Number.isNaN(num) || num === 0) return '';
                                return Utils.RupeesDisplay(num);
                            }}
                            getDisplay={(it) => ({
                                title: `${it.product_variant_name || ''}${it.hsn_code ? ` (${it.hsn_code})` : ''}`,
                                gstRate: it.gst_rate,
                                uom: it.uom_code || it.base_uom_code,
                                vendor: it.po_number ? `PO: ${it.po_number}` : (it.vendor_name || it.vendor || ''),
                                price: it.unit_price || it.purchase_price || it.price || '',
                            })}
                            scrollEnabled={false}
                        />
                    </View>
                ) : (
                    <View style={styles.selectedTab}>
                        <View style={styles.resultsHeader}>
                            <Text style={styles.sectionTitle}>{t.selected_items}</Text>
                            <TouchableOpacity onPress={() => setItems([])}>
                                <Text style={{ color: theme.colors.error, fontWeight: '600' }}>{c.clear_all || 'Clear All'}</Text>
                            </TouchableOpacity>
                        </View>
                        <SelectableItemCards
                            items={items}
                            selectedItems={items}
                            onSelectionChange={(next) => {
                                const nextIds = new Set((next || []).map((x) => x.__uid));
                                setItems((prev) => prev.filter((p) => nextIds.has(p.__uid)));
                                setSelectedSearchItems((prevSel) => prevSel.filter((s) => nextIds.has(s.__uid)));
                            }}
                            showPriceQty
                            scrollEnabled={false}
                        />
                    </View>
                )}
            </View>
        </BottomModal>
    );
};

const localStyles = StyleSheet.create({
    orContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: theme.spacing.m,
        gap: 10,
    },
    orLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#E2E8F0',
    },
    orText: {
        fontSize: 12,
        color: '#64748B',
        fontWeight: '600',
    },
    suggestionsContainer: {
        position: 'absolute',
        top: 60,
        left: 0,
        right: 0,
        backgroundColor: '#fff',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        zIndex: 1000,
    },
    suggestionItem: {
        padding: theme.spacing.m,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    suggestionTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1E293B',
    },
    suggestionSubtitle: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 2,
    },
});

export default AddGRNItemModal;
