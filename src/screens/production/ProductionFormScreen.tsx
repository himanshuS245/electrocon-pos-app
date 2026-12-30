import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    TextInput as RNTextInput,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Surface, Checkbox } from 'react-native-paper';
import moment from 'moment';
import Toast from 'react-native-toast-message';

import PageContainer from '@components/PageContainer';
import PermissionGuard from '@components/PermissionGuard';
import CustomDropdown from '@components/CustomDropdown';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import InputNumber from '@components/InputNumber';
import AddSoItemModal from '@/src/screens/salesOrder/components/AddSoItemModal';
import AddPoItemModal from '@/src/screens/purchaseOrder/components/AddPoItemModal';
import SaleSerialCodeScannerModal from '@components/SaleSerialCodeScannerModal';
import SerialCodeScannerModal from '@components/SerialCodeScannerModal';
import { AppText as Text } from '@components/AppText';
import { ROUTES } from '@constants/route-constants';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { hasPermission } from '@/src/helpers/permission-helper';
import { Utils } from '@/src/services';
import {
    AppDispatch,
    currentScreenLangData,
    fetchAllStores,
    getVariantAllowUOM,
    selectStoresGrouped,
    userTheme,
} from '@store';
import {
    completeProduction,
    createProduction,
    deleteProduction,
    getBomLoadDataForProduction,
    getProductionById,
    getReservedBomsForProduction,
    updateProduction,
} from '@/src/services/productionService';

const isIntegerQty = (qty: number) => {
    const num = Number(qty);
    if (!Number.isFinite(num) || num <= 0) return false;
    return Math.abs(num - Math.round(num)) < 1e-9;
};

interface ProductionFormScreenProps {
    isNew?: boolean;
}

const ProductionFormScreen: React.FC<ProductionFormScreenProps> = ({ isNew = false }) => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const params = useLocalSearchParams<{ id?: string; mode?: string }>();
    const id = params?.id ? String(params.id) : '';

    const [mode, setMode] = useState<'new' | 'edit' | 'view'>(
        isNew ? 'new' : params?.mode === 'edit' ? 'edit' : 'view'
    );
    const isReadOnly = mode === 'view';

    const t = useSelector(currentScreenLangData('production')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;
    const selectedTheme = useSelector(userTheme);
    const stores = useSelector(selectStoresGrouped);

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [productionData, setProductionData] = useState<any>(null);
    const [reservedBoms, setReservedBoms] = useState<any[]>([]);
    const [releaseRemainingBom, setReleaseRemainingBom] = useState(false);

    const [storeId, setStoreId] = useState<string>('');
    const [bomId, setBomId] = useState<string>('');
    const [productionDate, setProductionDate] = useState(moment().format('YYYY-MM-DD'));
    const [additionalCost, setAdditionalCost] = useState('0');
    const [remarks, setRemarks] = useState('');
    const [inputs, setInputs] = useState<any[]>([]);
    const [outputs, setOutputs] = useState<any[]>([]);

    const [inModalVisible, setInModalVisible] = useState(false);
    const [outModalVisible, setOutModalVisible] = useState(false);
    const [inScannerIdx, setInScannerIdx] = useState<number | null>(null);
    const [outScannerIdx, setOutScannerIdx] = useState<number | null>(null);

    useEffect(() => {
        dispatch(fetchAllStores());
    }, [dispatch]);

    const storeOptions = useMemo(() => {
        const flat: { label: string; value: string }[] = [];
        (stores || []).forEach((g: any) => {
            (g.items || []).forEach((s: any) => {
                flat.push({ label: `${g.label} - ${s.store_name}`, value: s.store_id });
            });
        });
        return flat;
    }, [stores]);

    useEffect(() => {
        if (isNew && !storeId && storeOptions.length > 0) {
            setStoreId(storeOptions[0].value);
        }
    }, [isNew, storeId, storeOptions]);

    useEffect(() => {
        if (isReadOnly) return;
        (async () => {
            try {
                const res = await getReservedBomsForProduction(storeId ? { store_id: storeId } : {});
                setReservedBoms(Array.isArray(res?.data) ? res.data : []);
            } catch {
                setReservedBoms([]);
            }
        })();
    }, [storeId, isReadOnly]);

    const fetchAllowUOM = useCallback(
        async (variantId: string) => {
            if (!variantId) return [];
            try {
                const res = await dispatch(getVariantAllowUOM(variantId));
                if (getVariantAllowUOM.fulfilled.match(res)) {
                    return (res.payload?.data || []).map((u: any) => ({
                        uom_id: u.uom_id,
                        uom_code: u.uom_code,
                        is_decimal_allow: u.is_decimal_allow,
                    }));
                }
            } catch {
                // ignore
            }
            return [];
        },
        [dispatch]
    );

    const loadProduction = useCallback(async () => {
        if (isNew || !id) return;
        setLoading(true);
        try {
            const res = await getProductionById(id);
            const data = res?.data;
            if (!data) {
                Toast.show({ type: 'error', text1: t.not_found || 'Production not found.' });
                router.back();
                return;
            }
            setProductionData(data);
            setStoreId(data.store_id || '');
            setBomId(data.bom_id || '');
            setProductionDate(data.production_date ? moment(data.production_date).format('YYYY-MM-DD') : moment().format('YYYY-MM-DD'));
            setAdditionalCost(String(Number(data.additional_cost || 0)));
            setRemarks(data.remarks || '');

            const loadedInputs = await Promise.all(
                (data.inputs || []).map(async (it: any) => {
                    const allowUoms = await fetchAllowUOM(it.variant_id);
                    return {
                        ...it,
                        qty: String(Number(it.qty || 0)),
                        unit_cost: Number(it.unit_cost || 0),
                        serial_codes: Array.isArray(it.serial_codes) ? it.serial_codes : [],
                        allowUoms: allowUoms.length > 0 ? allowUoms : [{ uom_id: it.uom_id, uom_code: it.uom_code, is_decimal_allow: it.is_decimal_allow ?? 0 }],
                    };
                })
            );
            const loadedOutputs = await Promise.all(
                (data.outputs || []).map(async (ot: any) => {
                    const allowUoms = await fetchAllowUOM(ot.variant_id);
                    return {
                        ...ot,
                        qty: String(Number(ot.qty || 0)),
                        unit_cost: String(Number(ot.unit_cost || 0)),
                        serial_codes: Array.isArray(ot.serial_codes) ? ot.serial_codes : [],
                        allowUoms: allowUoms.length > 0 ? allowUoms : [{ uom_id: ot.uom_id, uom_code: ot.uom_code, is_decimal_allow: ot.is_decimal_allow ?? 0 }],
                    };
                })
            );
            setInputs(loadedInputs);
            setOutputs(loadedOutputs);
        } catch (err: any) {
            Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Failed to load production.' });
        } finally {
            setLoading(false);
        }
    }, [id, isNew, fetchAllowUOM, router, t]);

    useEffect(() => {
        if (!isNew && id) loadProduction();
    }, [id, isNew, loadProduction]);

    const handleLoadFromBom = async (selectedBomId: string) => {
        setBomId(selectedBomId || '');
        if (!selectedBomId) return;
        setLoading(true);
        try {
            const res = await getBomLoadDataForProduction(selectedBomId);
            const payload = res?.data || {};
            if (payload.bom?.store_id) setStoreId(payload.bom.store_id);

            const loadedInputs = await Promise.all(
                (payload.inputs || []).map(async (it: any) => {
                    const allowUoms = await fetchAllowUOM(it.variant_id);
                    return {
                        ...it,
                        production_item_id: null,
                        qty: String(Number(it.qty || 0)),
                        unit_cost: Number(it.unit_cost || 0),
                        serial_codes: Array.isArray(it.serial_codes) ? it.serial_codes : [],
                        allowUoms: allowUoms.length > 0 ? allowUoms : [{ uom_id: it.uom_id, uom_code: it.uom_code, is_decimal_allow: it.is_decimal_allow ?? 0 }],
                    };
                })
            );
            const loadedOutputs = await Promise.all(
                (payload.suggested_outputs || []).map(async (ot: any) => {
                    const allowUoms = await fetchAllowUOM(ot.variant_id);
                    return {
                        production_item_id: null,
                        variant_id: ot.variant_id,
                        product_variant_name: ot.product_variant_name || '-',
                        uom_id: ot.uom_id || allowUoms?.[0]?.uom_id || '',
                        uom_code: ot.uom_code || allowUoms?.[0]?.uom_code || '',
                        is_decimal_allow: ot.is_decimal_allow ?? 0,
                        qty: String(Number(ot.qty || 1)),
                        unit_cost: '0',
                        serial_codes: [],
                        allowUoms: allowUoms.length > 0 ? allowUoms : ot.uom_id ? [{ uom_id: ot.uom_id, uom_code: ot.uom_code, is_decimal_allow: ot.is_decimal_allow ?? 0 }] : [],
                    };
                })
            );
            setInputs(loadedInputs);
            setOutputs(loadedOutputs);
            Toast.show({ type: 'success', text1: t.bom_loaded || 'Reserved BOM materials loaded.' });
        } catch (err: any) {
            Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Failed to load BOM.' });
        } finally {
            setLoading(false);
        }
    };

    const handleAddInputs = async (data: any) => {
        const list = Array.isArray(data) ? data : data ? [data] : [];
        const next = [...inputs];
        for (const opt of list) {
            if (!opt?.store_stock_id || !opt?.variant_id) continue;
            const idx = next.findIndex((r) => r.store_stock_id === opt.store_stock_id);
            if (idx >= 0) {
                next[idx] = { ...next[idx], qty: String(Number(next[idx].qty || 0) + 1) };
            } else {
                const allowUoms = await fetchAllowUOM(opt.variant_id);
                const defUomId = opt.uom_id || opt.base_uom_id || allowUoms?.[0]?.uom_id || '';
                const defUom = allowUoms.find((u: any) => u.uom_id === defUomId) || allowUoms?.[0] || null;
                next.push({
                    production_item_id: null,
                    bom_item_id: null,
                    store_stock_id: opt.store_stock_id,
                    variant_id: opt.variant_id,
                    product_variant_name: opt.product_variant_name || opt.product_name || '-',
                    vendor_name: opt.vendor_name || '',
                    uom_id: defUomId,
                    uom_code: defUom?.uom_code || opt.base_uom_code || '',
                    is_decimal_allow: defUom?.is_decimal_allow ?? 0,
                    qty: '1',
                    available_qty: Number(opt.quantity ?? opt.store_stock_quantity ?? 0),
                    unit_cost: Number(opt.purchase_price || 0),
                    serial_codes: [],
                    allowUoms: allowUoms.length > 0 ? allowUoms : defUomId ? [{ uom_id: defUomId, uom_code: opt.base_uom_code || '', is_decimal_allow: 0 }] : [],
                });
            }
        }
        setInputs(next);
    };

    const handleAddOutputs = async (data: any) => {
        const list = Array.isArray(data) ? data : data ? [data] : [];
        const next = [...outputs];
        let blockedSelf = false;
        for (const opt of list) {
            if (!opt?.variant_id) continue;
            if (inputs.some((inp) => inp.variant_id === opt.variant_id)) {
                blockedSelf = true;
                continue;
            }
            const idx = next.findIndex((r) => r.variant_id === opt.variant_id);
            if (idx >= 0) {
                next[idx] = { ...next[idx], qty: String(Number(next[idx].qty || 0) + 1) };
            } else {
                const allowUoms = await fetchAllowUOM(opt.variant_id);
                const defUomId = opt.base_uom_id || opt.uom_id || allowUoms?.[0]?.uom_id || '';
                const defUom = allowUoms.find((u: any) => u.uom_id === defUomId) || allowUoms?.[0] || null;
                next.push({
                    production_item_id: null,
                    variant_id: opt.variant_id,
                    product_variant_name: opt.product_variant_name || opt.product_name || '-',
                    uom_id: defUomId,
                    uom_code: defUom?.uom_code || opt.base_uom_code || '',
                    is_decimal_allow: defUom?.is_decimal_allow ?? opt.is_decimal_allow ?? 0,
                    qty: '1',
                    unit_cost: '0',
                    serial_codes: [],
                    allowUoms: allowUoms.length > 0 ? allowUoms : defUomId ? [{ uom_id: defUomId, uom_code: opt.base_uom_code || '', is_decimal_allow: opt.is_decimal_allow ?? 0 }] : [],
                });
            }
        }
        setOutputs(next);
        if (blockedSelf) {
            Toast.show({ type: 'info', text1: t.same_variant_error || 'Same variant cannot be in both Input and Output.' });
        }
    };

    const totalInputCost = useMemo(
        () => inputs.reduce((sum, it) => sum + Number(it.qty || 0) * Number(it.unit_cost || 0), 0),
        [inputs]
    );
    const grandTotalCost = useMemo(
        () => totalInputCost + Number(additionalCost || 0),
        [totalInputCost, additionalCost]
    );
    const totalOutputQty = useMemo(
        () => outputs.reduce((sum, ot) => sum + Number(ot.qty || 0), 0),
        [outputs]
    );
    const autoUnitCost = totalOutputQty > 0 ? Number((grandTotalCost / totalOutputQty).toFixed(2)) : 0;

    const isCompleted = productionData?.status === 'COMPLETED';
    const canEdit = !isNew && !isCompleted && hasPermission(permissionModule.PRODUCTION, permissionActions.EDIT);
    const canDelete = !isNew && !isCompleted && hasPermission(permissionModule.PRODUCTION, permissionActions.DELETE);
    const canComplete = !isNew && !isCompleted && hasPermission(permissionModule.PRODUCTION, permissionActions.APPROVE);

    const hasInvalidInput = inputs.some((it) => !it.store_stock_id || !it.variant_id || !it.uom_id || Number(it.qty || 0) <= 0);
    const hasInvalidOutput = outputs.some((ot) => !ot.variant_id || !ot.uom_id || Number(ot.qty || 0) <= 0 || inputs.some((inp) => inp.variant_id === ot.variant_id));
    const isSubmitDisabled = saving || loading || !storeId || !productionDate || inputs.length === 0 || outputs.length === 0 || hasInvalidInput || hasInvalidOutput;

    const handleSubmit = async () => {
        if (isSubmitDisabled) return;
        setSaving(true);
        const payload = {
            store_id: storeId,
            bom_id: bomId || null,
            production_date: productionDate,
            additional_cost: Number(additionalCost || 0),
            remarks: remarks.trim() || null,
            inputs: inputs.map((it) => ({
                production_item_id: it.production_item_id || null,
                bom_item_id: it.bom_item_id || null,
                store_stock_id: it.store_stock_id,
                variant_id: it.variant_id,
                uom_id: it.uom_id,
                qty: Number(it.qty),
                serial_codes: (it.serial_codes || []).map((sc: any) => (typeof sc === 'object' ? sc.code : sc)),
            })),
            outputs: outputs.map((ot) => ({
                production_item_id: ot.production_item_id || null,
                variant_id: ot.variant_id,
                uom_id: ot.uom_id,
                qty: Number(ot.qty),
                unit_cost: outputs.length === 1 ? autoUnitCost : Number(ot.unit_cost || autoUnitCost),
                serial_codes: (ot.serial_codes || []).map((sc: any) => (typeof sc === 'object' ? sc.code : sc)),
            })),
        };
        try {
            if (isNew) {
                const res = await createProduction(payload);
                const newId = res?.data?.production_id;
                Toast.show({ type: 'success', text1: t.created_success || 'Production saved as Draft.' });
                if (newId) {
                    router.replace({ pathname: ROUTES.MAIN.PRODUCTION_FORM as any, params: { id: newId, mode: 'view' } });
                } else {
                    router.back();
                }
            } else {
                await updateProduction(id, payload);
                Toast.show({ type: 'success', text1: t.updated_success || 'Production updated.' });
                setMode('view');
                await loadProduction();
            }
        } catch (err: any) {
            Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Save failed.' });
        } finally {
            setSaving(false);
        }
    };

    const confirmAction = (type: 'delete' | 'complete') => {
        const msg =
            type === 'delete'
                ? (t.confirm_delete || 'Are you sure you want to delete this Draft production?')
                : (t.confirm_complete || 'Complete this production? Raw materials will be deducted and finished goods added to stock. This cannot be undone.');
        Alert.alert(productionData?.production_number || 'Production', msg, [
            { text: c?.cancel || 'Cancel', style: 'cancel' },
            {
                text: type === 'delete' ? (c?.delete || 'Delete') : (t.complete_production || 'Complete'),
                style: type === 'delete' ? 'destructive' : 'default',
                onPress: async () => {
                    try {
                        if (type === 'delete') {
                            await deleteProduction(id);
                            Toast.show({ type: 'success', text1: t.deleted_success || 'Production deleted.' });
                            router.replace(ROUTES.MAIN.PRODUCTIONS as any);
                        } else {
                            await completeProduction(id, { release_remaining_bom: releaseRemainingBom });
                            Toast.show({ type: 'success', text1: t.completed_success || 'Production completed and added to stock.' });
                            await loadProduction();
                        }
                    } catch (err: any) {
                        Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Operation failed.' });
                    }
                },
            },
        ]);
    };

    const bomOptions = useMemo(
        () =>
            reservedBoms.map((b) => ({
                label: `${b.bom_number}${b.project_number ? ` · ${b.project_number}` : ''}`,
                value: b.bom_id,
            })),
        [reservedBoms]
    );

    const activeInRow = inScannerIdx !== null ? inputs[inScannerIdx] : null;
    const activeOutRow = outScannerIdx !== null ? outputs[outScannerIdx] : null;

    return (
        <PermissionGuard resource={permissionModule.PRODUCTION} action={isNew ? permissionActions.ADD : permissionActions.VIEW}>
            <PageContainer title={isNew ? (t.new_production || 'New Production') : (productionData?.production_number || t.production_details || 'Production')}>
                {loading ? (
                    <View style={styles.centerBox}><ActivityIndicator size="large" color={selectedTheme.primary} /></View>
                ) : (
                    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                        <View style={styles.pagePad}>
                            {!isNew && productionData && isReadOnly && (
                                <Surface style={styles.card} elevation={1}>
                                    <View style={styles.topRow}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                            <Text style={styles.title}>{productionData.production_number}</Text>
                                            <View style={[styles.badge, isCompleted ? styles.badgeDone : styles.badgeDraft]}>
                                                <Text style={[styles.badgeText, isCompleted ? styles.badgeDoneText : styles.badgeDraftText]}>
                                                    {isCompleted ? (t.status_completed || 'Completed') : (t.status_draft || 'Draft')}
                                                </Text>
                                            </View>
                                        </View>
                                        <View style={{ flexDirection: 'row', gap: 6 }}>
                                            {canEdit && (
                                                <TouchableOpacity style={styles.iconCircle} onPress={() => setMode('edit')}>
                                                    <MaterialCommunityIcons name="pencil-outline" size={18} color="#334155" />
                                                </TouchableOpacity>
                                            )}
                                            {canDelete && (
                                                <TouchableOpacity style={styles.iconCircle} onPress={() => confirmAction('delete')}>
                                                    <MaterialCommunityIcons name="delete-outline" size={18} color="#C62828" />
                                                </TouchableOpacity>
                                            )}
                                        </View>
                                    </View>
                                </Surface>
                            )}

                            <Surface style={styles.card} elevation={1}>
                                {isReadOnly ? (
                                    <View style={styles.infoCard}>
                                        <Text style={styles.infoText}><Text style={styles.bold}>{t.store || 'Store'}: </Text>{productionData?.store_name || '-'}</Text>
                                        <Text style={styles.infoText}><Text style={styles.bold}>{t.production_date || 'Date'}: </Text>{productionData?.production_date ? moment(productionData.production_date).format('DD/MM/YYYY') : '-'}</Text>
                                        {!!productionData?.bom_number && <Text style={styles.infoText}><Text style={styles.bold}>{t.bom_ref || 'BOM #'}: </Text>{productionData.bom_number}</Text>}
                                        <Text style={styles.infoText}><Text style={styles.bold}>{t.total_input_cost || 'Input Cost'}: </Text>{Utils.RupeesDisplay(totalInputCost)}</Text>
                                        <Text style={styles.infoText}><Text style={styles.bold}>{t.additional_cost || 'Additional Cost'}: </Text>{Utils.RupeesDisplay(Number(additionalCost || 0))}</Text>
                                        <Text style={styles.infoText}><Text style={styles.bold}>{t.total_cost || 'Total Cost'}: </Text>{Utils.RupeesDisplay(grandTotalCost)}</Text>
                                        <Text style={styles.infoText}><Text style={styles.bold}>{t.remarks || 'Remarks'}: </Text>{productionData?.remarks || '-'}</Text>
                                    </View>
                                ) : (
                                    <View style={{ gap: 10 }}>
                                        <CustomDropdown
                                            label={t.store || 'Store'}
                                            options={storeOptions}
                                            value={storeId}
                                            onSelect={(v) => { setStoreId(v || ''); setInputs([]); setBomId(''); }}
                                            placeholder={t.select_store || 'Select Store'}
                                            disabled={!isNew}
                                            dense
                                            containerStyle={{ marginVertical: 0 }}
                                        />
                                        <SimpliDateTimePicker label={t.production_date || 'Date'} required value={productionDate} onChange={setProductionDate} dense containerStyle={{ marginBottom: 0 }} />
                                        <CustomDropdown
                                            label={t.load_from_bom || 'Load from Reserved BOM (Optional)'}
                                            options={bomOptions}
                                            value={bomId}
                                            onSelect={(v) => handleLoadFromBom(v || '')}
                                            placeholder={t.select_reserved_bom || 'Select Reserved BOM'}
                                            dense
                                            containerStyle={{ marginVertical: 0 }}
                                        />
                                        <View>
                                            <Text style={styles.fieldLabel}>{t.additional_cost || 'Additional Cost (Labour/Overhead)'}</Text>
                                            <InputNumber label="" value={additionalCost} onChangeText={setAdditionalCost} allowDecimal dense />
                                        </View>
                                        <View>
                                            <Text style={styles.fieldLabel}>{t.remarks || 'Remarks'}</Text>
                                            <RNTextInput value={remarks} onChangeText={setRemarks} placeholder={t.enter_remarks || 'Enter remarks'} placeholderTextColor="#94A3B8" style={styles.textInput} />
                                        </View>
                                    </View>
                                )}
                            </Surface>

                            {/* INPUT RAW MATERIALS */}
                            <Surface style={styles.card} elevation={1}>
                                <View style={[styles.topRow, { marginBottom: 10 }]}>
                                    <Text style={styles.sectionTitle}>{t.input_materials || 'Input Raw Materials'} ({inputs.length})</Text>
                                    {!isReadOnly && (
                                        <TouchableOpacity
                                            style={[styles.iconCircle, { backgroundColor: storeId ? selectedTheme.primary : '#E2E8F0', borderColor: 'transparent' }]}
                                            disabled={!storeId}
                                            onPress={() => setInModalVisible(true)}
                                        >
                                            <MaterialCommunityIcons name="plus" size={20} color="#fff" />
                                        </TouchableOpacity>
                                    )}
                                </View>
                                {inputs.length === 0 ? (
                                    <Text style={styles.emptyText}>{t.no_inputs_added || 'No raw materials added yet.'}</Text>
                                ) : (
                                    <>
                                        {inputs.map((row, idx) => {
                                            const cnt = Array.isArray(row.serial_codes) ? row.serial_codes.length : 0;
                                            const canScan = isIntegerQty(Number(row.qty || 0)) && Boolean(row.store_stock_id);
                                            return (
                                                <View key={row.production_item_id || `${row.store_stock_id}_${idx}`} style={styles.itemBox}>
                                                    <View style={styles.itemHeader}>
                                                        <Text style={styles.itemName}>{idx + 1}. {row.product_variant_name}</Text>
                                                        {!isReadOnly && (
                                                            <TouchableOpacity onPress={() => setInputs((prev) => prev.filter((_, i) => i !== idx))}>
                                                                <MaterialCommunityIcons name="delete-outline" size={18} color="#C62828" />
                                                            </TouchableOpacity>
                                                        )}
                                                    </View>
                                                    <Text style={styles.subMeta}>
                                                        {t.unit_cost || 'Cost'}: {Utils.RupeesDisplay(row.unit_cost || 0)} · {t.total || 'Total'}: {Utils.RupeesDisplay(Number(row.qty || 0) * Number(row.unit_cost || 0))}
                                                    </Text>
                                                    <View style={[styles.twoCol, { marginTop: 8 }]}>
                                                        {isReadOnly ? (
                                                            <Text style={styles.infoText}>{t.qty || 'Qty'}: {Number(row.qty || 0)} {row.uom_code || ''}</Text>
                                                        ) : (
                                                            <>
                                                                <View style={{ flex: 1 }}>
                                                                    <CustomDropdown
                                                                        options={(row.allowUoms || []).map((u: any) => ({ label: u.uom_code, value: u.uom_id }))}
                                                                        value={row.uom_id}
                                                                        onSelect={(val) => {
                                                                            const matched = (row.allowUoms || []).find((u: any) => u.uom_id === val);
                                                                            setInputs((prev) => prev.map((it, i) => i === idx ? { ...it, uom_id: val, uom_code: matched?.uom_code || it.uom_code, is_decimal_allow: matched?.is_decimal_allow ?? 0 } : it));
                                                                        }}
                                                                        placeholder="UOM"
                                                                        dense
                                                                        containerStyle={{ marginVertical: 0 }}
                                                                    />
                                                                </View>
                                                                <View style={{ flex: 1 }}>
                                                                    <InputNumber
                                                                        label=""
                                                                        value={row.qty}
                                                                        onChangeText={(val) => setInputs((prev) => prev.map((it, i) => i === idx ? { ...it, qty: val } : it))}
                                                                        allowDecimal={Boolean(Number(row.is_decimal_allow || 0))}
                                                                        dense
                                                                    />
                                                                </View>
                                                            </>
                                                        )}
                                                        {(!isReadOnly || cnt > 0) && (
                                                            <TouchableOpacity
                                                                style={[styles.qrBtn, (!isReadOnly && !canScan) && { opacity: 0.45 }]}
                                                                disabled={!isReadOnly && !canScan}
                                                                onPress={() => setInScannerIdx(idx)}
                                                            >
                                                                <MaterialCommunityIcons name="qrcode-scan" size={16} color={cnt > 0 ? '#16A34A' : '#334155'} />
                                                                {cnt > 0 && <Text style={styles.qrCount}>{cnt}</Text>}
                                                            </TouchableOpacity>
                                                        )}
                                                    </View>
                                                </View>
                                            );
                                        })}
                                        <View style={styles.footerSummary}>
                                            <Text style={styles.bold}>{t.total_input_cost || 'Total Input Cost'}</Text>
                                            <Text style={styles.bold}>{Utils.RupeesDisplay(totalInputCost)}</Text>
                                        </View>
                                    </>
                                )}
                            </Surface>

                            {/* OUTPUT FINISHED PRODUCTS */}
                            <Surface style={styles.card} elevation={1}>
                                <View style={[styles.topRow, { marginBottom: 10 }]}>
                                    <Text style={styles.sectionTitle}>{t.output_products || 'Output Finished Products'} ({outputs.length})</Text>
                                    {!isReadOnly && (
                                        <TouchableOpacity
                                            style={[styles.iconCircle, { backgroundColor: selectedTheme.primary, borderColor: 'transparent' }]}
                                            onPress={() => setOutModalVisible(true)}
                                        >
                                            <MaterialCommunityIcons name="plus" size={20} color="#fff" />
                                        </TouchableOpacity>
                                    )}
                                </View>
                                {outputs.length === 0 ? (
                                    <Text style={styles.emptyText}>{t.no_outputs_added || 'No output finished products added yet.'}</Text>
                                ) : (
                                    <>
                                        {outputs.map((row, idx) => {
                                            const cnt = Array.isArray(row.serial_codes) ? row.serial_codes.length : 0;
                                            const canScan = isIntegerQty(Number(row.qty || 0));
                                            const effCost = outputs.length === 1 ? autoUnitCost : Number(row.unit_cost || autoUnitCost);
                                            return (
                                                <View key={row.production_item_id || `${row.variant_id}_${idx}`} style={styles.itemBox}>
                                                    <View style={styles.itemHeader}>
                                                        <Text style={styles.itemName}>{idx + 1}. {row.product_variant_name}</Text>
                                                        {!isReadOnly && (
                                                            <TouchableOpacity onPress={() => setOutputs((prev) => prev.filter((_, i) => i !== idx))}>
                                                                <MaterialCommunityIcons name="delete-outline" size={18} color="#C62828" />
                                                            </TouchableOpacity>
                                                        )}
                                                    </View>
                                                    <Text style={styles.subMeta}>
                                                        {t.unit_cost || 'Unit Cost'}: {Utils.RupeesDisplay(effCost)} · {t.total || 'Total'}: {Utils.RupeesDisplay(Number(row.qty || 0) * effCost)}
                                                    </Text>
                                                    <View style={[styles.twoCol, { marginTop: 8 }]}>
                                                        {isReadOnly ? (
                                                            <Text style={styles.infoText}>{t.qty || 'Qty'}: {Number(row.qty || 0)} {row.uom_code || ''}</Text>
                                                        ) : (
                                                            <>
                                                                <View style={{ flex: 1 }}>
                                                                    <CustomDropdown
                                                                        options={(row.allowUoms || []).map((u: any) => ({ label: u.uom_code, value: u.uom_id }))}
                                                                        value={row.uom_id}
                                                                        onSelect={(val) => {
                                                                            const matched = (row.allowUoms || []).find((u: any) => u.uom_id === val);
                                                                            setOutputs((prev) => prev.map((it, i) => i === idx ? { ...it, uom_id: val, uom_code: matched?.uom_code || it.uom_code, is_decimal_allow: matched?.is_decimal_allow ?? 0 } : it));
                                                                        }}
                                                                        placeholder="UOM"
                                                                        dense
                                                                        containerStyle={{ marginVertical: 0 }}
                                                                    />
                                                                </View>
                                                                <View style={{ flex: 1 }}>
                                                                    <InputNumber
                                                                        label=""
                                                                        value={row.qty}
                                                                        onChangeText={(val) => setOutputs((prev) => prev.map((it, i) => i === idx ? { ...it, qty: val } : it))}
                                                                        allowDecimal={Boolean(Number(row.is_decimal_allow || 0))}
                                                                        dense
                                                                    />
                                                                </View>
                                                            </>
                                                        )}
                                                        {(!isReadOnly || cnt > 0) && (
                                                            <TouchableOpacity
                                                                style={[styles.qrBtn, (!isReadOnly && !canScan) && { opacity: 0.45 }]}
                                                                disabled={!isReadOnly && !canScan}
                                                                onPress={() => setOutScannerIdx(idx)}
                                                            >
                                                                <MaterialCommunityIcons name="qrcode-scan" size={16} color={cnt > 0 ? '#16A34A' : '#334155'} />
                                                                {cnt > 0 && <Text style={styles.qrCount}>{cnt}</Text>}
                                                            </TouchableOpacity>
                                                        )}
                                                    </View>
                                                    {!isReadOnly && outputs.length > 1 && (
                                                        <View style={{ marginTop: 8 }}>
                                                            <Text style={styles.fieldLabel}>{t.unit_cost || 'Unit Cost'}</Text>
                                                            <InputNumber
                                                                label=""
                                                                value={String(row.unit_cost)}
                                                                onChangeText={(val) => setOutputs((prev) => prev.map((it, i) => i === idx ? { ...it, unit_cost: val } : it))}
                                                                allowDecimal
                                                                dense
                                                            />
                                                        </View>
                                                    )}
                                                </View>
                                            );
                                        })}
                                        <View style={styles.footerSummary}>
                                            <Text style={styles.bold}>{c?.total || 'Total'}: {totalOutputQty}</Text>
                                            <Text style={styles.bold}>{Utils.RupeesDisplay(grandTotalCost)}</Text>
                                        </View>
                                    </>
                                )}
                            </Surface>

                            {canComplete && isReadOnly && (
                                <Surface style={styles.card} elevation={1}>
                                    {Boolean(productionData?.bom_id) && (
                                        <TouchableOpacity
                                            style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}
                                            onPress={() => setReleaseRemainingBom((v) => !v)}
                                        >
                                            <Checkbox status={releaseRemainingBom ? 'checked' : 'unchecked'} onPress={() => setReleaseRemainingBom((v) => !v)} />
                                            <Text style={styles.infoText}>{t.release_remaining_bom || 'Release remaining BOM reservation'}</Text>
                                        </TouchableOpacity>
                                    )}
                                    <TouchableOpacity
                                        style={[styles.primaryBtn, { alignItems: 'center', backgroundColor: '#0A803D' }]}
                                        onPress={() => confirmAction('complete')}
                                    >
                                        <Text style={styles.primaryBtnText}>{t.complete_production || 'Complete Production'}</Text>
                                    </TouchableOpacity>
                                </Surface>
                            )}

                            {!isReadOnly && (
                                <View style={styles.footerRow}>
                                    <TouchableOpacity
                                        style={[styles.outlineBtn, { flex: 1, alignItems: 'center' }]}
                                        onPress={() => (isNew ? router.back() : setMode('view'))}
                                        disabled={saving}
                                    >
                                        <Text style={styles.outlineBtnText}>{c?.cancel || 'Cancel'}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.primaryBtn, { flex: 1, alignItems: 'center', backgroundColor: selectedTheme.primary }, isSubmitDisabled && { opacity: 0.5 }]}
                                        onPress={handleSubmit}
                                        disabled={isSubmitDisabled}
                                    >
                                        {saving ? (
                                            <ActivityIndicator size="small" color="#fff" />
                                        ) : (
                                            <Text style={styles.primaryBtnText}>{isNew ? (c?.submit || 'Submit') : (c?.save || 'Save')}</Text>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    </ScrollView>
                )}

                <AddSoItemModal
                    visible={inModalVisible}
                    onClose={() => setInModalVisible(false)}
                    onSubmit={handleAddInputs}
                    store_id={storeId}
                    stock_mode={1}
                    title={t.add_input || 'Add Raw Material'}
                />

                <AddPoItemModal
                    visible={outModalVisible}
                    onClose={() => setOutModalVisible(false)}
                    onSubmit={handleAddOutputs}
                    store_id={null}
                    title={t.add_output || 'Add Output Product'}
                />

                {inScannerIdx !== null && activeInRow && (
                    <SaleSerialCodeScannerModal
                        visible={inScannerIdx !== null}
                        onHide={() => setInScannerIdx(null)}
                        productName={activeInRow.product_variant_name}
                        qty={Number(activeInRow.qty || 0)}
                        mode="bom"
                        storeId={storeId}
                        storeStockId={activeInRow.store_stock_id}
                        variantId={activeInRow.variant_id}
                        bomItemId={activeInRow.bom_item_id || null}
                        initialCodes={activeInRow.serial_codes || []}
                        apiMode={false}
                        canEdit={!isReadOnly}
                        onSaveLocal={({ codes }) => {
                            setInputs((prev) => prev.map((it, i) => (i === inScannerIdx ? { ...it, serial_codes: codes } : it)));
                        }}
                    />
                )}

                {outScannerIdx !== null && activeOutRow && (
                    <SerialCodeScannerModal
                        visible={outScannerIdx !== null}
                        onHide={() => setOutScannerIdx(null)}
                        productName={activeOutRow.product_variant_name}
                        qty={Number(activeOutRow.qty || 0)}
                        storeId={storeId}
                        initialCodes={activeOutRow.serial_codes || []}
                        apiMode={false}
                        canEdit={!isReadOnly}
                        onSaveLocal={({ codes }) => {
                            setOutputs((prev) => prev.map((it, i) => (i === outScannerIdx ? { ...it, serial_codes: codes } : it)));
                        }}
                    />
                )}
            </PageContainer>
        </PermissionGuard>
    );
};

const styles = StyleSheet.create({
    centerBox: { padding: 40, alignItems: 'center', justifyContent: 'center' },
    pagePad: { padding: 12, gap: 12, paddingBottom: 32 },
    card: { backgroundColor: '#fff', borderRadius: 12, padding: 14 },
    topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    title: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
    badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 14 },
    badgeDraft: { backgroundColor: '#F0F1FA' },
    badgeDone: { backgroundColor: '#EBFAEE' },
    badgeText: { fontSize: 11, fontWeight: '700' },
    badgeDraftText: { color: '#3B3E5C' },
    badgeDoneText: { color: '#0A803D' },
    iconCircle: { width: 34, height: 34, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center' },
    infoCard: { backgroundColor: '#F8FAFC', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', padding: 10, gap: 4 },
    infoText: { fontSize: 12, color: '#334155' },
    bold: { fontWeight: '700', color: '#0F172A', fontSize: 12 },
    subMeta: { fontSize: 11, color: '#64748B', marginTop: 2 },
    fieldLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 4 },
    textInput: { height: 38, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, fontSize: 13, color: '#0F172A', backgroundColor: '#fff' },
    twoCol: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    sectionTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
    emptyText: { textAlign: 'center', color: '#94A3B8', fontSize: 13, paddingVertical: 14 },
    itemBox: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 10, marginBottom: 8, backgroundColor: '#F8FAFC' },
    itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
    itemName: { flex: 1, fontSize: 13, fontWeight: '700', color: '#0F172A' },
    qrBtn: { height: 38, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 4 },
    qrCount: { fontSize: 11, fontWeight: '700', color: '#16A34A' },
    footerSummary: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 10, borderTopWidth: 1, borderTopColor: '#CBD5E1' },
    outlineBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#fff' },
    outlineBtnText: { fontSize: 13, fontWeight: '600', color: '#334155' },
    primaryBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
    primaryBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },
    footerRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
});

export default ProductionFormScreen;
