import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { View, TouchableOpacity, TextInput } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import SegmentedControl from '@components/SegmentedControl';
import SelectableItemCards from '@components/SelectableItemCards';
import { theme } from '@theme';
import { AppDispatch, currentScreenLangData } from '@store';
import { getAllProductCat, product_cats } from '../../product_category/product_category_slice';
import { GetProductByCategory, products_list } from '../../product/productSlice';
import { getAllVariantOfProduct, getVariantAllowUOM, variants_list, GetSearchVariantPOReturn } from '../../product/Variant/variantSlice';
import { fetchVariantByCode } from '@store';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { setGlobalLoading, userTheme } from '@store/slices/themeSlice';
import { Utils } from '@/src/services';
import { addItemStyles as styles } from '@/src/styles/add-item-styles';
import { CommonStyles } from '@/src/styles/common-styles';

interface AddPOReturnModalProps {
    visible: boolean;
    onClose: () => void;
    onSubmit: (items: any[]) => void;
    store_id: any;
    vendor_id: any;
    po_id: any;
    title: string;
}

const AddPOReturnModal: React.FC<AddPOReturnModalProps> = ({
    visible,
    onClose,
    onSubmit,
    store_id,
    vendor_id,
    po_id,
    title,
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData("purchase_return"));
    const c = useSelector(currentScreenLangData("common"));
    const selectedTheme = useSelector(userTheme);

    const [currentTab, setCurrentTab] = useState('search');
    const [items, setItems] = useState<any[]>([]);
    const [searchItems, setSearchItems] = useState<any[]>([]);
    const [selectedSearchItems, setSelectedSearchItems] = useState<any[]>([]);

    const [scanVariant, setScanVariant] = useState('');
    const [scanPurchase, setScanPurchase] = useState('');

    // Keep selection in sync with current added items and latest search results
    useEffect(() => {
        if (visible) {
            dispatch(getAllProductCat());
            const defaultValues = {
                searchValue: "",
                category_id: null,
                store_id: store_id,
                product_id: null,
                variant_id: null,
                po_id: po_id,
                vendor_id: vendor_id
            };
            handleSearch(defaultValues);
        }
    }, [visible, dispatch, store_id, po_id, vendor_id]);

    useEffect(() => {
        if (!searchItems || searchItems.length === 0) {
            setSelectedSearchItems([]);
            return;
        }
        const selectedUids = new Set(items.map((x) => x.__uid));
        const preselected = searchItems.filter((s) => selectedUids.has(s.__uid));
        setSelectedSearchItems(preselected);
    }, [searchItems, items]);

    const ProCat = useSelector(product_cats);
    const products = useSelector(products_list);
    const variants = useSelector(variants_list);

    const setDataInItems = (data: any) => {
        const dataArray = Array.isArray(data) ? data : [data];
        setItems((prevItems) => {
            let updatedItems = [...prevItems];
            dataArray.forEach((item) => {
                const uid = item.__uid || `${item.grn_item_id ?? 0}_${item.variant_id}`;
                const index = updatedItems.findIndex(
                    (existingItem) => existingItem.__uid === uid
                );
                if (index === -1) {
                    updatedItems = [
                        ...updatedItems,
                        {
                            ...item,
                            __uid: uid,
                            quantity: 0,
                            unit_price: Number(item.unit_price) || 0,
                            gst_rate: Number(item.cgst_rate || 0) + Number(item.sgst_rate || 0) + Number(item.igst_rate || 0)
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
        searchFormik.resetForm();
        onClose();
    }

    const handleSearchSelectionChange = (selectedRows: any[]) => {
        const currentSelectedUids = new Set(selectedSearchItems.map((item: any) => item.__uid));
        const newSelectedUids = new Set(selectedRows.map((item: any) => item.__uid));

        const newlySelected = selectedRows.filter((item: any) => !currentSelectedUids.has(item.__uid));
        const newlyDeselected = selectedSearchItems.filter((item: any) => !newSelectedUids.has(item.__uid));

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
        const map = new Map();
        selectedRows.forEach((r) => { if (!map.has(r.__uid)) map.set(r.__uid, r); });
        setSelectedSearchItems(Array.from(map.values()));
    };
    const getAllowUOM = async (variant_id: any) => {
        const res = await dispatch(getVariantAllowUOM(variant_id));
        if (getVariantAllowUOM.fulfilled.match(res)) {
            const data = res?.payload?.data;
            const allowUoms = data.map((uom: any) => ({
                uom_id: uom?.uom_id,
                uom_code: uom?.uom_code,
                uom_name: uom?.uom_name,
                is_decimal_allow: uom?.is_decimal_allow
            }));
            return allowUoms;
        }
    }
    const handleSubmit = async () => {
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
        }
    }

    const handleCategoryChange = (value: any) => {
        searchFormik.setFieldValue('product_id', null);
        searchFormik.setFieldValue('variant_id', null);
        if (value) {
            dispatch(GetProductByCategory({ category_id: value, store_id: store_id }));
        }
    }

    const handleProductChange = (value: any) => {
        searchFormik.setFieldValue('variant_id', null);
        if (value) {
            dispatch(getAllVariantOfProduct(value));
        }
    }

    const handleSearch = async (values: any) => {
        let res = await dispatch(GetSearchVariantPOReturn(values));
        if (GetSearchVariantPOReturn.fulfilled.match(res)) {
            let data = res.payload.data || [];
            const dataWithUid = data.map((d: any, i: number) => ({
                __uid: `${d.grn_item_id ?? 0}_${d.variant_id}_${i}`,
                ...d,
                gst_rate: Number(d.cgst_rate || 0) + Number(d.sgst_rate || 0) + Number(d.igst_rate || 0)
            }));
            setSearchItems(dataWithUid);
        }
    }

    const searchFormik = useFormik({
        enableReinitialize: true,
        initialValues: {
            searchValue: "",
            category_id: null,
            store_id: store_id,
            product_id: null,
            variant_id: null,
            po_id: po_id,
            vendor_id: vendor_id
        },
        onSubmit: (values) => handleSearch(values),
    });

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
                                <View style={[CommonStyles.flex1, { justifyContent: 'flex-end', paddingBottom: theme.spacing.s }]}>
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
                            <Text style={styles.sectionTitle}>{t.select_items || 'Select Items'}</Text>
                            <Text style={styles.resultCount}>{searchItems.length} {c.found || 'found'}</Text>
                        </View>

                        <SelectableItemCards
                            items={searchItems}
                            selectedItems={selectedSearchItems}
                            onSelectionChange={handleSearchSelectionChange}
                            dataKey={'__uid'}
                            isItemSelectable={(item) => {
                                const alreadyPicked = items.some((x) => x.__uid === item.__uid);
                                if (!alreadyPicked) return true;
                                return selectedSearchItems.some((s) => s.__uid === item.__uid);
                            }}
                            formatPrice={(val) => {
                                const num = Number(val);
                                if (Number.isNaN(num)) return '';
                                return Utils.RupeesDisplay(num);
                            }}
                            getDisplay={(it) => ({
                                title: `${it.product_variant_name || ''}${it.hsn_code ? ` (${it.hsn_code})` : ''}`,
                                gstRate: it.gst_rate,
                                uom: it.uom_code,
                                vendor: it.grn_number ? `GRN: ${it.grn_number}` : (it.vendor_name || it.vendor || ''),
                                price: it.unit_price,
                            })}
                            scrollEnabled={false}
                        />
                    </View>
                ) : (
                    <View style={styles.selectedTab}>
                        <View style={styles.resultsHeader}>
                            <Text style={styles.sectionTitle}>{t.selected_items || 'Selected Items'}</Text>
                            <TouchableOpacity onPress={() => {
                                setItems([]);
                            }}>
                                <Text style={[CommonStyles.errorText, { marginTop: 0 }]}>{c.clear_all || 'Clear All'}</Text>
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
                            dataKey={'__uid'}
                            formatPrice={(val) => {
                                const num = Number(val);
                                if (Number.isNaN(num)) return '';
                                return Utils.RupeesDisplay(num);
                            }}
                            getDisplay={(it) => ({
                                title: `${it.product_variant_name || ''}${it.hsn_code ? ` (${it.hsn_code})` : ''}`,
                                gstRate: it.gst_rate,
                                uom: it.uom_code,
                                vendor: it.grn_number ? `GRN: ${it.grn_number}` : (it.vendor_name || it.vendor || ''),
                                price: it.unit_price,
                            })}
                            scrollEnabled={false}
                        />
                    </View>
                )}
            </View>
        </BottomModal>
    );
};

export default AddPOReturnModal;
