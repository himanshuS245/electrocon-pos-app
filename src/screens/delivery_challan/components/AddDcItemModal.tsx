import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { View, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import SegmentedControl from '@components/SegmentedControl';
import SelectableItemCardForSO from '@/src/components/SelectableItemCardForSO';
import { theme } from '@theme';
import { AppDispatch, currentScreenLangData, setGlobalLoading, RootState } from '@store';
import { userTheme } from '@store/slices/themeSlice';
import { getAllProductCat, product_cats } from '../../product_category/product_category_slice';
import { GetProductByCategory, products_list } from '../../product/productSlice';
import { getAllVariantOfProduct, variants_list } from '../../product/Variant/variantSlice';
import { SearchChallanItems, dc_search_items } from '../delivery_challanSlice';
import { Utils } from '@/src/services';
import { addItemStyles as styles } from '@/src/styles/add-item-styles';

interface AddDcItemModalProps {
    visible: boolean;
    onClose: () => void;
    onSubmit: (items: any[]) => void;
    store_id: string;
    customer_id: string;
    title: string;
}

const AddDcItemModal: React.FC<AddDcItemModalProps> = ({
    visible,
    onClose,
    onSubmit,
    store_id,
    customer_id,
    title,
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData("delivery_challan"));
    const c = useSelector(currentScreenLangData("common"));
    const selectedTheme = useSelector(userTheme);

    const [currentTab, setCurrentTab] = useState('search');
    const [selected, setSelected] = useState<any[]>([]);

    const searchData = useSelector(dc_search_items) || [];
    const ProCat = useSelector(product_cats);
    const products = useSelector(products_list);
    const variants = useSelector(variants_list);

    const handleSearch = useCallback(async (values: any) => {
        if (!store_id || !customer_id) return;
        dispatch(setGlobalLoading(true));
        try {
            await dispatch(SearchChallanItems({
                store_id: store_id,
                customer_id: customer_id,
                searchValue: values?.searchValue || "",
                category_id: values?.category_id,
                product_id: values?.product_id,
                variant_id: values?.variant_id,
            } as any));
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [dispatch, store_id, customer_id]);

    const searchFormik = useFormik({
        enableReinitialize: true,
        initialValues: {
            searchValue: "",
            category_id: null,
            product_id: null,
            variant_id: null,
            store_id: store_id,
            customer_id: customer_id
        },
        onSubmit: (values) => handleSearch(values),
    });

    // Flow 1 — Initial Modal Open
    useEffect(() => {
        if (visible) {
            dispatch(getAllProductCat());
            handleSearch(searchFormik.values);
        }
    }, [visible, store_id, customer_id]);

    // Selection Synchronization (STRICT behavior from summary)
    useEffect(() => {
        if (!Array.isArray(searchData) || searchData.length === 0) {
            setSelected([]);
            return;
        }

        const availableIds = new Set(searchData.map((x: any) => x.so_item_id));

        setSelected((prev) =>
            prev.filter((s) => availableIds.has(s.so_item_id))
        );
    }, [searchData]);

    const handleCategoryChange = (value: any) => {
        searchFormik.setFieldValue('product_id', null);
        searchFormik.setFieldValue('variant_id', null);
        if (value) {
            dispatch(GetProductByCategory({ category_id: value, store_id: store_id }));
        }
    };

    const handleProductChange = (value: any) => {
        searchFormik.setFieldValue('variant_id', null);
        if (value) {
            dispatch(getAllVariantOfProduct(value));
        }
    };
    const handleSelectionChange = (nextSelected: any[]) => {
        const uniqueMap = new Map();
        (nextSelected || []).forEach((r) => {
            if (!uniqueMap.has(r.so_item_id)) {
                uniqueMap.set(r.so_item_id, r);
            }
        });
        setSelected(Array.from(uniqueMap.values()));
    };

    const handleSubmit = () => {
        if (selected.length === 0) return;
        onSubmit(selected);
        setSelected([]);
        onClose();
    };

    const handleCancel = () => {
        setSelected([]);
        searchFormik.resetForm();
        onClose();
    };

    return (
        <BottomModal
            visible={visible}
            onHide={handleCancel}
            title={title}
            submitLabel={`${c.submit} (${selected.length})`}
            onSubmit={handleSubmit}
            submitDisabled={selected.length === 0}
        >
            <View style={styles.container}>
                <SegmentedControl
                    options={[
                        { label: t.select_items || 'Search', value: 'search' },
                        { label: `${t.selected_items || 'Selected'} (${selected.length})`, value: 'selected' },
                    ]}
                    value={currentTab}
                    onSelect={(val) => setCurrentTab(val)}
                    containerStyle={styles.tabs}
                />

                {currentTab === 'search' ? (
                    <ScrollView style={styles.formScroll} showsVerticalScrollIndicator={false}>
                        <View style={styles.searchSection}>
                            <View style={styles.filterRow}>
                                <TextInput
                                    style={[styles.searchInput, { flex: 1 }]}
                                    placeholder={c.search_by_product}
                                    value={searchFormik.values.searchValue}
                                    onChangeText={(val) => searchFormik.setFieldValue('searchValue', val)}
                                    onSubmitEditing={() => searchFormik.handleSubmit()}
                                    returnKeyType="search"
                                />
                                {searchFormik.values.searchValue.length > 0 && (
                                    <TouchableOpacity
                                        onPress={() => searchFormik.setFieldValue('searchValue', '')}
                                        style={styles.clearIcon}
                                    >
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
                                        disabled={!store_id || !customer_id}
                                    >
                                        <Text style={styles.searchBtnText}>{c.search}</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>

                        <View style={styles.resultsHeader}>
                            <Text style={styles.sectionTitle}>{t.available_items || 'Available Items'}</Text>
                            <Text style={styles.resultCount}>{searchData.length} found</Text>
                        </View>

                        {searchData.length > 0 ? (
                            <SelectableItemCardForSO
                                items={searchData}
                                selectedItems={selected}
                                onSelectionChange={handleSelectionChange}
                                dataKey={'so_item_id'}
                                isItemSelectable={() => true}
                                getDisplay={(it) => ({
                                    title: `${it.product_variant_name || it.variant_name || ''}${it.hsn_code ? ` (${it.hsn_code})` : ''}`,
                                    gstRate: it.gst_rate,
                                    uom: it.uom_code || it.uom,
                                    vendor: it.vendor_name || it.vendor || '',
                                    price: it.price ?? it.selling_price ?? '',
                                    subtitle: `Avail: ${Number(it.available_quantity || 0)}`,
                                    available_quantity: it.available_quantity,
                                    ordered_quantity: it.ordered_quantity,
                                    so_number: it.so_number,
                                    unit_price: it.unit_price
                                })}
                                scrollEnabled={false}
                            />
                        ) : (
                            <View style={styles.emptyContainer}>
                                <Text style={styles.emptyText}>{c.items_not_available || 'No items available'}</Text>
                            </View>
                        )}
                    </ScrollView>
                ) : (
                    <View style={styles.selectedTab}>
                        <View style={styles.resultsHeader}>
                            <Text style={styles.sectionTitle}>{t.selected_items}</Text>
                            <TouchableOpacity onPress={() => setSelected([])}>
                                <Text style={{ color: theme.colors.error, fontWeight: '600' }}>{c.clear_all || 'Clear All'}</Text>
                            </TouchableOpacity>
                        </View>
                        {selected.length > 0 ? (
                            <SelectableItemCardForSO
                                items={selected}
                                selectedItems={selected}
                                onSelectionChange={handleSelectionChange}
                                dataKey={'so_item_id'}
                                isItemSelectable={() => true}
                                getDisplay={(it) => ({
                                    title: `${it.product_variant_name || it.variant_name || ''}${it.hsn_code ? ` (${it.hsn_code})` : ''}`,
                                    gstRate: it.gst_rate,
                                    uom: it.uom_code || it.uom,
                                    vendor: it.vendor_name || it.vendor || '',
                                    price: it.price ?? it.selling_price ?? '',
                                    subtitle: `Avail: ${Number(it.available_quantity || 0)}`,
                                    available_quantity: it.available_quantity,
                                    ordered_quantity: it.ordered_quantity,
                                    so_number: it.so_number,
                                    unit_price: it.unit_price
                                })}
                                scrollEnabled={true}
                            />
                        ) : (
                            <View style={styles.emptyContainer}>
                                <Text style={styles.emptyText}>{c.item_not_selected || 'No items selected'}</Text>
                            </View>
                        )}
                    </View>
                )}
            </View>
        </BottomModal>
    );
};

export default AddDcItemModal;
