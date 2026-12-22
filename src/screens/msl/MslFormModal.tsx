import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    View,
    StyleSheet,
    TouchableOpacity,
    ActivityIndicator,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { TextInput } from 'react-native-paper';
import Toast from 'react-native-toast-message';
import { AppDispatch, RootState, currentScreenLangData } from '@store';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import InputNumber from '@components/InputNumber';
import { theme } from '@theme';
import { fetchAllStores, selectStoresGrouped } from '../store/storeSlice';
import { getAllVendors, vendors_list } from '../vendor/vendorSlice';
import {
    getMslById,
    createMsl,
    updateMsl,
    clearMslSingle,
    searchVariantForMsl,
    clearMslVariantSearch,
    select_msl_single,
    select_msl_variant_search,
    select_msl_variant_search_loading,
} from './mslSlice';

interface MslFormModalProps {
    visible: boolean;
    onHide: (refreshed: boolean) => void;
    isEdit: boolean;
    mslId: string | number | null;
}

const MslFormModal: React.FC<MslFormModalProps> = ({ visible, onHide, isEdit, mslId }) => {
    const dispatch = useDispatch<AppDispatch>();

    const t = useSelector(currentScreenLangData('msl')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;

    const stores = useSelector(selectStoresGrouped) || [];
    const vendors = useSelector(vendors_list) || [];
    const singleMsl = useSelector(select_msl_single);
    const variantSuggestions = useSelector(select_msl_variant_search) || [];
    const variantSearchLoading = useSelector(select_msl_variant_search_loading);

    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    // ── Form fields ─────────────────────────────────────────────────────────
    const [storeId, setStoreId] = useState<any>(null);
    const [vendorId, setVendorId] = useState<any>(null);
    const [variantId, setVariantId] = useState<any>(null);
    const [storeStockId, setStoreStockId] = useState<any>(null);
    const [reorderLevel, setReorderLevel] = useState<string>('');
    const [reorderQty, setReorderQty] = useState<string>('');

    // ── Variant search ──────────────────────────────────────────────────────
    const [variantQuery, setVariantQuery] = useState('');
    const [selectedVariantName, setSelectedVariantName] = useState('');
    const [showVariantSuggestions, setShowVariantSuggestions] = useState(false);
    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // ── Store flat options ─────────────────────────────────────────────────
    const storeOptions = useMemo(() => {
        const flat: any[] = [];
        (stores || []).forEach((group: any) => {
            if (group.items && Array.isArray(group.items)) {
                group.items.forEach((item: any) => {
                    flat.push({
                        label: `${group.label} - ${item.store_name}`,
                        value: item.store_id,
                        company_id: item.company_id ?? group.company_id,
                    });
                });
            } else if (group.store_id) {
                flat.push({
                    label: group.store_name,
                    value: group.store_id,
                    company_id: group.company_id,
                });
            }
        });
        return flat;
    }, [stores]);

    const vendorOptions = useMemo(() =>
        (vendors || []).map((v: any) => ({ label: v.vendor_name, value: v.vendor_id })),
        [vendors]
    );

    // ── Load masters ───────────────────────────────────────────────────────
    useEffect(() => {
        dispatch(fetchAllStores());
        dispatch(getAllVendors());
    }, [dispatch]);

    // ── Load single MSL on edit ────────────────────────────────────────────
    useEffect(() => {
        if (visible && isEdit && mslId) {
            dispatch(getMslById(mslId));
        } else if (visible && !isEdit) {
            dispatch(clearMslSingle());
            resetForm();
        }
    }, [visible, isEdit, mslId, dispatch]);

    // ── Populate form when singleMsl loads ────────────────────────────────
    useEffect(() => {
        if (isEdit && singleMsl) {
            setStoreId(singleMsl.store_id ?? null);
            setVendorId(singleMsl.vendor_id ?? null);
            setVariantId(singleMsl.variant_id ?? null);
            setStoreStockId(singleMsl.store_stock_id ?? null);
            setReorderLevel(singleMsl.reorder_level != null ? String(Number(singleMsl.reorder_level)) : '');
            setReorderQty(singleMsl.reorder_qty != null ? String(Number(singleMsl.reorder_qty)) : '');
            const displayName = singleMsl.product_variant_name || singleMsl.variant_code || '';
            setSelectedVariantName(displayName);
            setVariantQuery(displayName);
        }
    }, [isEdit, singleMsl]);

    const resetForm = () => {
        setStoreId(null);
        setVendorId(null);
        setVariantId(null);
        setStoreStockId(null);
        setReorderLevel('');
        setReorderQty('');
        setVariantQuery('');
        setSelectedVariantName('');
        setErrors({});
        setShowVariantSuggestions(false);
        dispatch(clearMslVariantSearch());
    };

    // ── Variant search with debounce ───────────────────────────────────────
    const handleVariantSearch = (text: string) => {
        setVariantQuery(text);
        setSelectedVariantName('');
        setVariantId(null);
        setStoreStockId(null);
        if (errors.variant_id) setErrors(prev => ({ ...prev, variant_id: '' }));

        if (searchTimer.current) clearTimeout(searchTimer.current);

        if (!storeId || !text || text.trim().length < 1) {
            dispatch(clearMslVariantSearch());
            setShowVariantSuggestions(false);
            return;
        }

        searchTimer.current = setTimeout(async () => {
            await dispatch(searchVariantForMsl({
                searchValue: text.trim(),
                store_id: storeId,
                zeroStock: false,
                stock_mode: 1,
            }));
            setShowVariantSuggestions(true);
        }, 350);
    };

    const handleVariantSelect = (item: any) => {
        const displayName = item.product_variant_name || item.product_name || item.display_name || '';
        setVariantId(item.variant_id ?? null);
        setStoreStockId(item.store_stock_id ?? null);
        setSelectedVariantName(displayName);
        setVariantQuery(displayName);
        setShowVariantSuggestions(false);
        if (errors.variant_id) setErrors(prev => ({ ...prev, variant_id: '' }));

        // Auto-fill vendor if not already set
        if (item.vendor_id && !vendorId) {
            setVendorId(item.vendor_id);
            if (errors.vendor_id) setErrors(prev => ({ ...prev, vendor_id: '' }));
        }
        // Auto-fill reorder values if present
        if (item.reorder_level != null && !reorderLevel) {
            setReorderLevel(String(Number(item.reorder_level)));
        }
        if (item.reorder_qty != null && !reorderQty) {
            setReorderQty(String(Number(item.reorder_qty)));
        }

        dispatch(clearMslVariantSearch());
    };

    const authUser = useSelector((state: RootState) => state.auth.user);

    // ── Validation ─────────────────────────────────────────────────────────
    const validate = () => {
        const newErrors: Record<string, string> = {};
        if (!storeId) newErrors.store_id = t.store_required || 'Store is required';
        if (!vendorId) newErrors.vendor_id = t.vendor_required || 'Vendor is required';
        if (!variantId) newErrors.variant_id = t.variant_required || 'Product variant is required';
        if (reorderLevel === '' || reorderLevel === null) newErrors.reorder_level = t.reorder_level_required || 'Reorder level is required';
        if (!reorderQty || parseFloat(reorderQty) < 0.01) newErrors.reorder_qty = t.reorder_qty_required || 'Reorder qty must be at least 0.01';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // ── Submit ─────────────────────────────────────────────────────────────
    const handleSubmit = async () => {
        if (!validate()) return;
        setLoading(true);
        try {
            const selectedStore = storeOptions.find((s) => String(s.value) === String(storeId));
            const companyId = selectedStore?.company_id ?? singleMsl?.company_id ?? authUser?.default_company_id ?? authUser?.company_id ?? 0;

            const payload: any = {
                store_id: storeId,
                company_id: companyId,
                vendor_id: vendorId,
                variant_id: variantId,
                store_stock_id: storeStockId,
                reorder_level: parseFloat(reorderLevel),
                reorder_qty: parseFloat(reorderQty),
            };

            if (isEdit && mslId) {
                const res = await dispatch(updateMsl({ msl_id: mslId, data: payload }));
                if (updateMsl.fulfilled.match(res)) {
                    Toast.show({ type: 'success', text1: t.msl_updated_success || 'MSL updated successfully' });
                    onHide(true);
                } else {
                    Toast.show({ type: 'error', text1: (res.payload as string) || 'Failed to update MSL' });
                }
            } else {
                const res = await dispatch(createMsl(payload));
                if (createMsl.fulfilled.match(res)) {
                    Toast.show({ type: 'success', text1: t.msl_created_success || 'MSL created successfully' });
                    onHide(true);
                } else {
                    Toast.show({ type: 'error', text1: (res.payload as string) || 'Failed to create MSL' });
                }
            }
        } catch (err: any) {
            Toast.show({ type: 'error', text1: err?.message || 'An unexpected error occurred' });
        } finally {
            setLoading(false);
        }
    };

    const title = isEdit
        ? (t.edit_msl || 'Edit Minimum Stock Limit')
        : (t.add_msl || 'New Minimum Stock Limit');

    return (
        <BottomModal
            visible={visible}
            onHide={() => onHide(false)}
            onCancel={() => onHide(false)}
            onSubmit={handleSubmit}
            title={title}
            loading={loading}
            submitLabel={isEdit ? (c?.update || 'Update') : (c?.save || 'Save')}
            cancelLabel={c?.cancel || 'Cancel'}
        >
            <View style={styles.formContainer}>
                {/* ── Store ─────────────────────────────────────────── */}
                <View style={styles.field}>
                    <Text style={styles.label}>
                        {t.store || 'Store'} <Text style={styles.required}>*</Text>
                    </Text>
                    <CustomDropdown
                        placeholder={t.select_store || 'Select Store'}
                        options={storeOptions}
                        value={storeId}
                        onSelect={(val) => {
                            setStoreId(val);
                            // Clear variant if store changes
                            setVariantId(null);
                            setStoreStockId(null);
                            setVariantQuery('');
                            setSelectedVariantName('');
                            setShowVariantSuggestions(false);
                            dispatch(clearMslVariantSearch());
                            if (errors.store_id) setErrors(prev => ({ ...prev, store_id: '' }));
                        }}
                        searchable={true}
                        showClear={!isEdit}
                        disabled={isEdit}
                        error={errors.store_id}
                        style={[styles.dropdown, errors.store_id ? styles.inputError : undefined]}
                    />
                    {errors.store_id && <Text style={styles.errorText}>{errors.store_id}</Text>}
                </View>

                {/* ── Vendor ────────────────────────────────────────── */}
                <View style={styles.field}>
                    <Text style={styles.label}>
                        {t.vendor || 'Vendor (Supplier)'} <Text style={styles.required}>*</Text>
                    </Text>
                    <CustomDropdown
                        placeholder={t.select_vendor || 'Select Vendor'}
                        options={vendorOptions}
                        value={vendorId}
                        onSelect={(val) => {
                            setVendorId(val);
                            if (errors.vendor_id) setErrors(prev => ({ ...prev, vendor_id: '' }));
                        }}
                        searchable={true}
                        showClear={true}
                        error={errors.vendor_id}
                        style={[styles.dropdown, errors.vendor_id ? styles.inputError : undefined]}
                    />
                    {errors.vendor_id && <Text style={styles.errorText}>{errors.vendor_id}</Text>}
                </View>

                {/* ── Product Variant ──────────────────────────────── */}
                <View style={styles.field}>
                    <Text style={styles.label}>
                        {t.product_variant || 'Product Variant'} <Text style={styles.required}>*</Text>
                    </Text>
                    <TextInput
                        mode="outlined"
                        value={selectedVariantName || variantQuery}
                        onChangeText={handleVariantSearch}
                        placeholder={
                            !storeId
                                ? (t.select_store_first || 'Select store first')
                                : (t.search_by || 'Search product variant...')
                        }
                        editable={!isEdit && !!storeId}
                        style={[styles.searchInput, errors.variant_id ? { borderColor: '#EF4444' } : undefined]}
                        outlineStyle={{ borderRadius: 8, borderColor: errors.variant_id ? '#EF4444' : theme.colors.outline }}
                        dense
                        right={variantSearchLoading
                            ? <TextInput.Icon icon={() => <ActivityIndicator size={16} />} />
                            : (variantQuery || selectedVariantName) && !isEdit
                                ? <TextInput.Icon icon="close" onPress={() => {
                                    setVariantQuery('');
                                    setVariantId(null);
                                    setStoreStockId(null);
                                    setSelectedVariantName('');
                                    dispatch(clearMslVariantSearch());
                                    setShowVariantSuggestions(false);
                                }} />
                                : null
                        }
                    />
                    {errors.variant_id && <Text style={styles.errorText}>{errors.variant_id}</Text>}

                    {/* Inline Suggestions (cleanly nested in ScrollView without clipping) */}
                    {showVariantSuggestions && variantSuggestions.length > 0 && (
                        <View style={styles.suggestionList}>
                            {variantSuggestions.slice(0, 8).map((item: any, idx: number) => {
                                const displayName =
                                    item.product_variant_name || item.product_name || item.display_name || '';
                                return (
                                    <TouchableOpacity
                                        key={String(item.variant_id ?? idx)}
                                        style={styles.suggestionItem}
                                        activeOpacity={0.7}
                                        onPress={() => handleVariantSelect({
                                            ...item,
                                            product_variant_name: displayName,
                                        })}
                                    >
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.suggestionText} numberOfLines={1}>{displayName}</Text>
                                            {(item.variant_code || item.sku) && (
                                                <Text style={styles.suggestionSubText}>
                                                    {item.variant_code || item.sku}
                                                </Text>
                                            )}
                                        </View>
                                        {item.current_stock != null && (
                                            <Text style={styles.suggestionStockText}>
                                                Stock: {item.current_stock}
                                            </Text>
                                        )}
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    )}
                </View>

                {/* ── Reorder Level & Qty ───────────────────────────── */}
                <View style={styles.row}>
                    <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>
                            {t.reorder_level || 'Reorder Level'} <Text style={styles.required}>*</Text>
                        </Text>
                        <InputNumber
                            label=""
                            value={reorderLevel}
                            onChangeText={(val) => {
                                setReorderLevel(val);
                                if (errors.reorder_level) setErrors(prev => ({ ...prev, reorder_level: '' }));
                            }}
                            allowDecimal={true}
                            placeholder="e.g. 10"
                            dense
                            error={!!errors.reorder_level}
                        />
                        {errors.reorder_level && <Text style={styles.errorText}>{errors.reorder_level}</Text>}
                    </View>

                    <View style={{ width: 12 }} />

                    <View style={[styles.field, { flex: 1 }]}>
                        <Text style={styles.label}>
                            {t.reorder_qty || 'Reorder Qty'} <Text style={styles.required}>*</Text>
                        </Text>
                        <InputNumber
                            label=""
                            value={reorderQty}
                            onChangeText={(val) => {
                                setReorderQty(val);
                                if (errors.reorder_qty) setErrors(prev => ({ ...prev, reorder_qty: '' }));
                            }}
                            allowDecimal={true}
                            placeholder="e.g. 50"
                            dense
                            error={!!errors.reorder_qty}
                        />
                        {errors.reorder_qty && <Text style={styles.errorText}>{errors.reorder_qty}</Text>}
                    </View>
                </View>
            </View>
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    formContainer: {
        padding: 4,
        paddingBottom: 16,
    },
    field: {
        marginBottom: 12,
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
        color: theme.colors.onSurface,
        marginBottom: 4,
    },
    required: {
        color: '#EF4444',
    },
    dropdown: {
        width: '100%',
    },
    inputError: {
        borderColor: '#EF4444',
    },
    errorText: {
        fontSize: 11,
        color: '#EF4444',
        marginTop: 2,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    searchInput: {
        backgroundColor: '#fff',
    },
    suggestionList: {
        marginTop: 6,
        backgroundColor: '#fff',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: theme.colors.outline,
        maxHeight: 180,
    },
    suggestionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    suggestionText: {
        fontSize: 13,
        fontWeight: '500',
        color: theme.colors.onSurface,
    },
    suggestionSubText: {
        fontSize: 11,
        color: '#6B7280',
        marginTop: 2,
    },
    suggestionStockText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#059669',
        marginLeft: 8,
    },
});

export default MslFormModal;
