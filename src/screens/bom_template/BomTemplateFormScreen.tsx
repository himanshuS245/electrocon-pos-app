import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { Surface } from 'react-native-paper';
import moment from 'moment';
import Toast from 'react-native-toast-message';

import PageContainer from '@components/PageContainer';
import PermissionGuard from '@components/PermissionGuard';
import CustomDropdown from '@components/CustomDropdown';
import InputNumber from '@components/InputNumber';
import AddPoItemModal from '@/src/screens/purchaseOrder/components/AddPoItemModal';
import { AppText as Text } from '@components/AppText';
import { ROUTES } from '@constants/route-constants';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { hasPermission } from '@/src/helpers/permission-helper';
import { AppDispatch, currentScreenLangData, userTheme } from '@store';
import { companies, getAllCompany } from '@/src/screens/company/companySlice';
import { GetSearchVariantPO, getVariantAllowUOM } from '@/src/screens/product/Variant/variantSlice';
import {
    createBomTemplate,
    deleteBomTemplate,
    getBomTemplateById,
    updateBomTemplate,
} from '@/src/services/bomTemplateService';

const isIntegerQty = (qty: number) => {
    const num = Number(qty);
    if (!Number.isFinite(num) || num <= 0) return false;
    return Math.abs(num - Math.round(num)) < 1e-9;
};

interface BomTemplateFormScreenProps {
    isNew?: boolean;
}

const BomTemplateFormScreen: React.FC<BomTemplateFormScreenProps> = ({ isNew = false }) => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const params = useLocalSearchParams<{ id?: string; mode?: string }>();
    const id = params?.id ? String(params.id) : '';

    const [mode, setMode] = useState<'new' | 'edit' | 'view'>(
        isNew ? 'new' : params?.mode === 'edit' ? 'edit' : 'view'
    );
    const isReadOnly = mode === 'view';

    const t = useSelector(currentScreenLangData('bom_template')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;
    const selectedTheme = useSelector(userTheme);
    const companyList = useSelector(companies) || [];

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [templateData, setTemplateData] = useState<any>(null);

    const [companyId, setCompanyId] = useState<string>('');
    const [templateName, setTemplateName] = useState('');
    const [finishedVariant, setFinishedVariant] = useState<any>(null);
    const [finSearch, setFinSearch] = useState('');
    const [finOptions, setFinOptions] = useState<any[]>([]);
    const [showFinOptions, setShowFinOptions] = useState(false);
    const [outputAllowUoms, setOutputAllowUoms] = useState<any[]>([]);
    const [outputUomId, setOutputUomId] = useState<string>('');
    const [outputQty, setOutputQty] = useState('1');
    const [remarks, setRemarks] = useState('');
    const [items, setItems] = useState<any[]>([]);
    const [itemModalVisible, setItemModalVisible] = useState(false);
    const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        dispatch(getAllCompany());
    }, [dispatch]);

    const companyOptions = useMemo(
        () =>
            (Array.isArray(companyList) ? companyList : []).map((co: any) => ({
                label: co.company_name,
                value: co.company_id,
            })),
        [companyList]
    );

    useEffect(() => {
        if (isNew && !companyId && companyOptions.length > 0) {
            setCompanyId(companyOptions[0].value);
        }
    }, [isNew, companyId, companyOptions]);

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

    const loadTemplate = useCallback(async () => {
        if (isNew || !id) return;
        setLoading(true);
        try {
            const res = await getBomTemplateById(id);
            const data = res?.data;
            if (!data) {
                Toast.show({ type: 'error', text1: t.not_found || 'BOM template not found.' });
                router.back();
                return;
            }
            setTemplateData(data);
            setCompanyId(data.company_id || '');
            setTemplateName(data.template_name || '');
            setFinishedVariant({
                variant_id: data.variant_id,
                product_variant_name: data.product_variant_name || '-',
                base_uom_id: data.output_uom_id,
                base_uom_code: data.output_uom_code,
            });
            setFinSearch(data.product_variant_name || '');
            const outUoms = await fetchAllowUOM(data.variant_id);
            setOutputAllowUoms(
                outUoms.length > 0
                    ? outUoms
                    : data.output_uom_id
                        ? [{ uom_id: data.output_uom_id, uom_code: data.output_uom_code || '', is_decimal_allow: data.output_is_decimal_allow ?? 0 }]
                        : []
            );
            setOutputUomId(data.output_uom_id || outUoms?.[0]?.uom_id || '');
            setOutputQty(String(Number(data.output_qty || 1)));
            setRemarks(data.remarks || '');

            const loaded = await Promise.all(
                (Array.isArray(data.items) ? data.items : []).map(async (it: any) => {
                    const allowUoms = await fetchAllowUOM(it.variant_id);
                    return {
                        ...it,
                        qty: String(Number(it.qty || 0)),
                        allowUoms:
                            allowUoms.length > 0
                                ? allowUoms
                                : it.uom_id
                                    ? [{ uom_id: it.uom_id, uom_code: it.uom_code || '', is_decimal_allow: it.is_decimal_allow ?? 0 }]
                                    : [],
                    };
                })
            );
            setItems(loaded);
        } catch (err: any) {
            Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Failed to load BOM template.' });
        } finally {
            setLoading(false);
        }
    }, [id, isNew, fetchAllowUOM, router, t]);

    useEffect(() => {
        if (!isNew && id) loadTemplate();
    }, [id, isNew, loadTemplate]);

    const runFinishedSearch = useCallback(
        async (text: string) => {
            const trimmed = text.trim();
            if (!trimmed) {
                setFinOptions([]);
                setShowFinOptions(false);
                return;
            }
            try {
                const res = await dispatch(GetSearchVariantPO({ searchValue: trimmed, company_id: companyId || undefined }));
                if (GetSearchVariantPO.fulfilled.match(res)) {
                    setFinOptions(Array.isArray(res.payload?.data) ? res.payload.data : []);
                    setShowFinOptions(true);
                }
            } catch {
                setFinOptions([]);
            }
        },
        [dispatch, companyId]
    );

    const handleFinTextChange = (val: string) => {
        setFinSearch(val);
        if (finishedVariant) {
            setFinishedVariant(null);
            setOutputAllowUoms([]);
            setOutputUomId('');
        }
        if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
        if (!val.trim()) {
            setFinOptions([]);
            setShowFinOptions(false);
            return;
        }
        searchTimerRef.current = setTimeout(() => runFinishedSearch(val), 300);
    };

    const handleSelectFinishedVariant = async (opt: any) => {
        if (!opt?.variant_id) return;
        setFinishedVariant(opt);
        setFinSearch(opt.product_variant_name || '');
        setFinOptions([]);
        setShowFinOptions(false);
        const uoms = await fetchAllowUOM(opt.variant_id);
        const list =
            uoms.length > 0
                ? uoms
                : opt.base_uom_id
                    ? [{ uom_id: opt.base_uom_id, uom_code: opt.base_uom_code || '', is_decimal_allow: opt.is_decimal_allow ?? 0 }]
                    : [];
        setOutputAllowUoms(list);
        setOutputUomId(opt.base_uom_id || list?.[0]?.uom_id || '');
    };

    const handleAddComponents = async (data: any) => {
        const list = Array.isArray(data) ? data : data ? [data] : [];
        let selfRefBlocked = false;
        const updated = [...items];
        for (const opt of list) {
            if (!opt?.variant_id) continue;
            if (finishedVariant?.variant_id && opt.variant_id === finishedVariant.variant_id) {
                selfRefBlocked = true;
                continue;
            }
            const existingIdx = updated.findIndex((row) => row.variant_id === opt.variant_id);
            if (existingIdx >= 0) {
                updated[existingIdx] = {
                    ...updated[existingIdx],
                    qty: String(Number(updated[existingIdx].qty || 0) + Number(opt.quantity || 1)),
                };
            } else {
                const allowUoms = await fetchAllowUOM(opt.variant_id);
                const defUomId = opt.base_uom_id || opt.uom_id || allowUoms?.[0]?.uom_id || '';
                const defUom = allowUoms.find((u: any) => u.uom_id === defUomId) || allowUoms?.[0] || null;
                updated.push({
                    bom_template_item_id: null,
                    variant_id: opt.variant_id,
                    product_variant_name: opt.product_variant_name || opt.product_name || '-',
                    uom_id: defUomId,
                    uom_code: defUom?.uom_code || opt.base_uom_code || '',
                    is_decimal_allow: defUom?.is_decimal_allow ?? opt.is_decimal_allow ?? 0,
                    qty: String(opt.quantity && Number(opt.quantity) > 0 ? opt.quantity : 1),
                    allowUoms:
                        allowUoms.length > 0
                            ? allowUoms
                            : defUomId
                                ? [{ uom_id: defUomId, uom_code: opt.base_uom_code || '', is_decimal_allow: opt.is_decimal_allow ?? 0 }]
                                : [],
                });
            }
        }
        setItems(updated);
        if (selfRefBlocked) {
            Toast.show({ type: 'info', text1: t.self_reference_error || 'A template cannot include its own finished variant.' });
        }
    };

    const outputUomMeta = useMemo(
        () => outputAllowUoms.find((u) => u.uom_id === outputUomId) || null,
        [outputAllowUoms, outputUomId]
    );
    const isOutputDecimal = Boolean(Number(outputUomMeta?.is_decimal_allow || 0));
    const isOutputQtyValid = Number(outputQty || 0) > 0 && (isOutputDecimal || isIntegerQty(Number(outputQty || 0)));

    const totalQty = useMemo(() => items.reduce((sum, it) => sum + Number(it.qty || 0), 0), [items]);
    const hasInvalidItem = items.some((it) => {
        if (!it.variant_id || !it.uom_id) return true;
        if (finishedVariant?.variant_id && it.variant_id === finishedVariant.variant_id) return true;
        const q = Number(it.qty || 0);
        if (!Number.isFinite(q) || q <= 0) return true;
        if (!Number(it.is_decimal_allow) && !isIntegerQty(q)) return true;
        return false;
    });

    const isSubmitDisabled =
        saving ||
        loading ||
        !companyId ||
        !templateName.trim() ||
        !finishedVariant?.variant_id ||
        !outputUomId ||
        !isOutputQtyValid ||
        items.length === 0 ||
        hasInvalidItem;

    const handleSubmit = async () => {
        if (isSubmitDisabled) return;
        setSaving(true);
        const payload = {
            template_name: templateName.trim(),
            company_id: companyId,
            variant_id: finishedVariant.variant_id,
            output_uom_id: outputUomId,
            output_qty: Number(outputQty),
            remarks: remarks.trim() || null,
            items: items.map((it) => ({
                bom_template_item_id: it.bom_template_item_id || null,
                variant_id: it.variant_id,
                uom_id: it.uom_id,
                qty: Number(it.qty),
            })),
        };
        try {
            if (isNew) {
                const res = await createBomTemplate(payload);
                const newId = res?.data?.bom_template_id;
                Toast.show({ type: 'success', text1: t.created_success || 'BOM template created successfully.' });
                if (newId) {
                    router.replace({ pathname: ROUTES.MAIN.BOM_TEMPLATE_FORM as any, params: { id: newId, mode: 'view' } });
                } else {
                    router.back();
                }
            } else {
                await updateBomTemplate(id, payload);
                Toast.show({ type: 'success', text1: t.updated_success || 'BOM template updated successfully.' });
                setMode('view');
                await loadTemplate();
            }
        } catch (err: any) {
            Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Failed to save BOM template.' });
        } finally {
            setSaving(false);
        }
    };

    const confirmDelete = () => {
        Alert.alert(
            templateData?.template_name || 'BOM Template',
            t.confirm_delete || 'Are you sure you want to delete this BOM template?',
            [
                { text: c?.cancel || 'Cancel', style: 'cancel' },
                {
                    text: c?.delete || 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteBomTemplate(id);
                            Toast.show({ type: 'success', text1: t.deleted_success || 'BOM template deleted successfully.' });
                            router.replace(ROUTES.MAIN.BOM_TEMPLATES as any);
                        } catch (err: any) {
                            Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Delete failed.' });
                        }
                    },
                },
            ]
        );
    };

    const canEdit = hasPermission(permissionModule.BOM_TEMPLATES, permissionActions.EDIT);
    const canDelete = hasPermission(permissionModule.BOM_TEMPLATES, permissionActions.DELETE);

    return (
        <PermissionGuard resource={permissionModule.BOM_TEMPLATES} action={isNew ? permissionActions.ADD : permissionActions.VIEW}>
            <PageContainer title={isNew ? (t.new_template || 'New BOM Template') : (templateData?.template_name || t.template_details || 'BOM Template')}>
                {loading ? (
                    <View style={styles.centerBox}><ActivityIndicator size="large" color={selectedTheme.primary} /></View>
                ) : (
                    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                        <View style={styles.pagePad}>
                            {!isNew && templateData && isReadOnly && (
                                <Surface style={styles.card} elevation={1}>
                                    <View style={styles.topRow}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.title}>{templateData.template_name}</Text>
                                            {!!templateData.company_name && (
                                                <Text style={styles.subMeta}>{templateData.company_name}</Text>
                                            )}
                                        </View>
                                        <View style={{ flexDirection: 'row', gap: 6 }}>
                                            {canEdit && (
                                                <TouchableOpacity style={styles.iconCircle} onPress={() => setMode('edit')}>
                                                    <MaterialCommunityIcons name="pencil-outline" size={18} color="#334155" />
                                                </TouchableOpacity>
                                            )}
                                            {canDelete && (
                                                <TouchableOpacity style={styles.iconCircle} onPress={confirmDelete}>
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
                                        <Text style={styles.infoText}><Text style={styles.bold}>{t.finished_variant || 'Finished Variant'}: </Text>{templateData?.product_variant_name || '-'}</Text>
                                        <Text style={styles.infoText}><Text style={styles.bold}>{t.output_qty || 'Output Qty'}: </Text>{Number(templateData?.output_qty || 0)} {templateData?.output_uom_code || ''}</Text>
                                        <Text style={styles.infoText}><Text style={styles.bold}>{t.created_by || 'Created By'}: </Text>{(templateData?.created_name || '').trim() || '-'}</Text>
                                        <Text style={styles.infoText}><Text style={styles.bold}>{t.updated_on || 'Updated On'}: </Text>{templateData?.updated_on ? moment(templateData.updated_on).format('DD-MM-YYYY') : '-'}</Text>
                                        <Text style={styles.infoText}><Text style={styles.bold}>{t.remarks || 'Remarks'}: </Text>{templateData?.remarks || '-'}</Text>
                                    </View>
                                ) : (
                                    <View style={{ gap: 10 }}>
                                        <CustomDropdown
                                            label={t.company || 'Company'}
                                            options={companyOptions}
                                            value={companyId}
                                            onSelect={(v) => setCompanyId(v || '')}
                                            placeholder={t.select_company || 'Select Company'}
                                            dense
                                            containerStyle={{ marginVertical: 0 }}
                                        />
                                        <View>
                                            <Text style={styles.fieldLabel}>{t.template_name || 'Template Name'} *</Text>
                                            <RNTextInput
                                                value={templateName}
                                                onChangeText={setTemplateName}
                                                placeholder={t.template_name_placeholder || 'e.g. Gaming PC Standard'}
                                                placeholderTextColor="#94A3B8"
                                                style={styles.textInput}
                                            />
                                        </View>
                                        <View>
                                            <Text style={styles.fieldLabel}>{t.finished_variant || 'Finished Variant'} *</Text>
                                            <View style={styles.twoCol}>
                                                <RNTextInput
                                                    value={finSearch}
                                                    onChangeText={handleFinTextChange}
                                                    onSubmitEditing={() => runFinishedSearch(finSearch)}
                                                    placeholder={t.search_finished_variant_placeholder || 'Search finished variant...'}
                                                    placeholderTextColor="#94A3B8"
                                                    style={[styles.textInput, { flex: 1 }]}
                                                />
                                                {!!finishedVariant && (
                                                    <TouchableOpacity
                                                        style={styles.iconCircle}
                                                        onPress={() => {
                                                            setFinishedVariant(null);
                                                            setFinSearch('');
                                                            setOutputAllowUoms([]);
                                                            setOutputUomId('');
                                                        }}
                                                    >
                                                        <MaterialCommunityIcons name="close" size={18} color="#475569" />
                                                    </TouchableOpacity>
                                                )}
                                            </View>
                                            {showFinOptions && (
                                                <View style={styles.dropdownBox}>
                                                    {finOptions.length === 0 ? (
                                                        <Text style={styles.emptyText}>{t.no_variants_found || 'No matching variants found.'}</Text>
                                                    ) : (
                                                        <ScrollView style={{ maxHeight: 160 }} keyboardShouldPersistTaps="handled">
                                                            {finOptions.map((opt, idx) => (
                                                                <TouchableOpacity
                                                                    key={opt.variant_id || idx}
                                                                    style={styles.dropdownItem}
                                                                    onPress={() => handleSelectFinishedVariant(opt)}
                                                                >
                                                                    <Text style={styles.dropdownItemTitle}>{opt.product_variant_name}</Text>
                                                                    <Text style={styles.dropdownItemSub}>{opt.base_uom_code ? `UOM: ${opt.base_uom_code}` : ''}</Text>
                                                                </TouchableOpacity>
                                                            ))}
                                                        </ScrollView>
                                                    )}
                                                </View>
                                            )}
                                        </View>
                                        <View style={styles.twoCol}>
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.fieldLabel}>{t.output_qty || 'Output Qty'} *</Text>
                                                <InputNumber
                                                    label=""
                                                    value={outputQty}
                                                    onChangeText={setOutputQty}
                                                    allowDecimal={isOutputDecimal}
                                                    dense
                                                />
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <CustomDropdown
                                                    label={t.output_uom || 'Output UOM'}
                                                    options={outputAllowUoms.map((u) => ({ label: u.uom_code, value: u.uom_id }))}
                                                    value={outputUomId}
                                                    onSelect={(v) => setOutputUomId(v || '')}
                                                    placeholder={t.select_uom || 'Select UOM'}
                                                    disabled={!finishedVariant}
                                                    dense
                                                    containerStyle={{ marginVertical: 0 }}
                                                />
                                            </View>
                                        </View>
                                        <View>
                                            <Text style={styles.fieldLabel}>{t.remarks || 'Remarks'}</Text>
                                            <RNTextInput
                                                value={remarks}
                                                onChangeText={setRemarks}
                                                placeholder={t.enter_remarks || 'Enter remarks'}
                                                placeholderTextColor="#94A3B8"
                                                style={styles.textInput}
                                            />
                                        </View>
                                    </View>
                                )}
                            </Surface>

                            <Surface style={styles.card} elevation={1}>
                                <View style={[styles.topRow, { marginBottom: 10 }]}>
                                    <Text style={styles.sectionTitle}>{t.components || 'Components'} ({items.length})</Text>
                                    {!isReadOnly && (
                                        <TouchableOpacity
                                            style={[styles.iconCircle, { backgroundColor: selectedTheme.primary, borderColor: 'transparent' }]}
                                            onPress={() => setItemModalVisible(true)}
                                        >
                                            <MaterialCommunityIcons name="plus" size={20} color="#fff" />
                                        </TouchableOpacity>
                                    )}
                                </View>

                                {items.length === 0 ? (
                                    <Text style={styles.emptyText}>{t.no_items_added || 'No component items added yet.'}</Text>
                                ) : (
                                    <>
                                        {items.map((row, idx) => {
                                            const allowDec = Boolean(Number(row.is_decimal_allow || 0));
                                            return (
                                                <View key={`${row.variant_id}-${idx}`} style={styles.itemBox}>
                                                    <View style={styles.itemHeader}>
                                                        <Text style={styles.itemName}>{idx + 1}. {row.product_variant_name}</Text>
                                                        {!isReadOnly && (
                                                            <TouchableOpacity onPress={() => setItems((prev) => prev.filter((_, i) => i !== idx))}>
                                                                <MaterialCommunityIcons name="delete-outline" size={18} color="#C62828" />
                                                            </TouchableOpacity>
                                                        )}
                                                    </View>
                                                    {isReadOnly ? (
                                                        <Text style={styles.subMeta}>
                                                            {t.qty || 'Qty'}: {Number(row.qty || 0)} {row.uom_code || ''}
                                                        </Text>
                                                    ) : (
                                                        <View style={[styles.twoCol, { marginTop: 8 }]}>
                                                            <View style={{ flex: 1 }}>
                                                                <CustomDropdown
                                                                    options={(row.allowUoms || []).map((u: any) => ({ label: u.uom_code, value: u.uom_id }))}
                                                                    value={row.uom_id}
                                                                    onSelect={(val) => {
                                                                        const matched = (row.allowUoms || []).find((u: any) => u.uom_id === val);
                                                                        setItems((prev) =>
                                                                            prev.map((it, i) =>
                                                                                i === idx
                                                                                    ? {
                                                                                        ...it,
                                                                                        uom_id: val,
                                                                                        uom_code: matched?.uom_code || it.uom_code,
                                                                                        is_decimal_allow: matched?.is_decimal_allow ?? 0,
                                                                                    }
                                                                                    : it
                                                                            )
                                                                        );
                                                                    }}
                                                                    placeholder={t.select_uom || 'UOM'}
                                                                    dense
                                                                    containerStyle={{ marginVertical: 0 }}
                                                                />
                                                            </View>
                                                            <View style={{ flex: 1 }}>
                                                                <InputNumber
                                                                    label=""
                                                                    value={String(row.qty)}
                                                                    onChangeText={(val) =>
                                                                        setItems((prev) =>
                                                                            prev.map((it, i) => (i === idx ? { ...it, qty: val } : it))
                                                                        )
                                                                    }
                                                                    allowDecimal={allowDec}
                                                                    dense
                                                                />
                                                            </View>
                                                        </View>
                                                    )}
                                                </View>
                                            );
                                        })}
                                        <View style={styles.footerSummary}>
                                            <Text style={styles.bold}>{c?.total || 'Total'}: {items.length} {t.components || 'Components'}</Text>
                                            <Text style={styles.bold}>{t.qty || 'Qty'}: {Number(totalQty.toFixed(6))}</Text>
                                        </View>
                                    </>
                                )}
                            </Surface>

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

                <AddPoItemModal
                    visible={itemModalVisible}
                    onClose={() => setItemModalVisible(false)}
                    onSubmit={handleAddComponents}
                    store_id={null}
                    title={t.add_component || 'Add Component'}
                />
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
    subMeta: { fontSize: 12, color: '#64748B', marginTop: 2 },
    iconCircle: { width: 36, height: 36, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center' },
    infoCard: { backgroundColor: '#F8FAFC', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', padding: 10, gap: 4 },
    infoText: { fontSize: 12, color: '#334155' },
    bold: { fontWeight: '700', color: '#0F172A', fontSize: 12 },
    fieldLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 4 },
    textInput: { height: 38, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, fontSize: 13, color: '#0F172A', backgroundColor: '#fff' },
    twoCol: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    dropdownBox: { marginTop: 4, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, backgroundColor: '#fff' },
    dropdownItem: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    dropdownItemTitle: { fontSize: 13, fontWeight: '600', color: '#0F172A' },
    dropdownItemSub: { fontSize: 11, color: '#64748B' },
    sectionTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
    emptyText: { textAlign: 'center', color: '#94A3B8', fontSize: 13, paddingVertical: 14 },
    itemBox: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 10, marginBottom: 8, backgroundColor: '#F8FAFC' },
    itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
    itemName: { flex: 1, fontSize: 13, fontWeight: '700', color: '#0F172A' },
    footerSummary: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 10, borderTopWidth: 1, borderTopColor: '#CBD5E1' },
    outlineBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#fff' },
    outlineBtnText: { fontSize: 13, fontWeight: '600', color: '#334155' },
    primaryBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
    primaryBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },
    footerRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
});

export default BomTemplateFormScreen;
