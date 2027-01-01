import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    View,
    StyleSheet,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    ScrollView,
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
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import InputNumber from '@components/InputNumber';
import BottomModal from '@components/BottomModal';
import AddSoItemModal from '@/src/screens/salesOrder/components/AddSoItemModal';
import SaleSerialCodeScannerModal from '@components/SaleSerialCodeScannerModal';
import { AppText as Text } from '@components/AppText';
import { ROUTES } from '@constants/route-constants';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { hasPermission } from '@/src/helpers/permission-helper';
import { Utils } from '@/src/services';
import { AppDispatch, currentScreenLangData, getVariantAllowUOM, userTheme } from '@store';
import { getProjectById } from '@/src/services/projectService';
import {
    applyBomTemplateToStore,
    checkBomStockAvailability,
    createProjectBom,
    deleteProjectBom,
    finalizeProjectBom,
    getBomActivityList,
    getEligibleProjectsForBom,
    getProjectBomById,
    getTemplatesForProjectBom,
    reopenProjectBom,
    reserveProjectBom,
    updateProjectBom,
} from '@/src/services/projectBomService';

const SEVERITY_COLORS: Record<number, { bg: string; text: string }> = {
    1: { bg: '#F0F1FA', text: '#66687A' },
    3: { bg: '#FFF4E8', text: '#945900' },
    4: { bg: '#EBFAEE', text: '#0A803D' },
    7: { bg: '#F0F1FA', text: '#3B3E5C' },
    8: { bg: '#FFCDD2', text: '#C62828' },
};

const isIntegerQty = (qty: number) => {
    const num = Number(qty);
    if (!Number.isFinite(num) || num <= 0) return false;
    return Math.abs(num - Math.round(num)) < 1e-9;
};

const getActivityBadge = (type: string) => {
    switch (type) {
        case 'Finalized': return SEVERITY_COLORS[3];
        case 'Reserved': return SEVERITY_COLORS[4];
        case 'Deleted': return SEVERITY_COLORS[8];
        case 'Updated':
        case 'Reopened': return SEVERITY_COLORS[7];
        default: return SEVERITY_COLORS[1];
    }
};

interface ProjectBomFormScreenProps {
    isNew?: boolean;
}

const ProjectBomFormScreen: React.FC<ProjectBomFormScreenProps> = ({ isNew = false }) => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const params = useLocalSearchParams<{ id?: string; mode?: string; project_id?: string }>();
    const id = params?.id ? String(params.id) : '';
    const queryProjectId = params?.project_id ? String(params.project_id) : '';

    const [mode, setMode] = useState<'new' | 'edit' | 'view'>(
        isNew ? 'new' : params?.mode === 'edit' ? 'edit' : 'view'
    );
    const isReadOnly = mode === 'view';

    const t = useSelector(currentScreenLangData('project_bom'));
    const c = useSelector(currentScreenLangData('common'));
    const selectedTheme = useSelector(userTheme);

    const [eligibleProjects, setEligibleProjects] = useState<any[]>([]);
    const [selectedProject, setSelectedProject] = useState<any>(null);
    const [bomData, setBomData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [projectId, setProjectId] = useState<string>(queryProjectId || '');
    const [bomDate, setBomDate] = useState(moment().format('YYYY-MM-DD'));
    const [remarks, setRemarks] = useState('');
    const [items, setItems] = useState<any[]>([]);
    const [shortageMap, setShortageMap] = useState<Record<string, any>>({});

    const [itemPopUpFlag, setItemPopUpFlag] = useState(false);
    const [scannerVisible, setScannerVisible] = useState(false);
    const [scannerRowIndex, setScannerRowIndex] = useState<number | null>(null);

    const [activityVisible, setActivityVisible] = useState(false);
    const [activityLoading, setActivityLoading] = useState(false);
    const [activityRows, setActivityRows] = useState<any[]>([]);
    const stockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [bomTemplates, setBomTemplates] = useState<any[]>([]);
    const [rowTemplateMap, setRowTemplateMap] = useState<Record<string, string>>({});
    const [applyingItemKey, setApplyingItemKey] = useState<string | null>(null);
    const [appliedItemKeys, setAppliedItemKeys] = useState<Record<string, boolean>>({});
    const [projectItemsExpanded, setProjectItemsExpanded] = useState<boolean>(isNew);

    useEffect(() => {
        if (isNew) {
            (async () => {
                try {
                    const res = await getEligibleProjectsForBom();
                    setEligibleProjects(Array.isArray(res?.data) ? res.data : []);
                } catch {
                    setEligibleProjects([]);
                }
            })();
        }
    }, [isNew]);

    const fetchAllowUOM = useCallback(async (variantId: string) => {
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
    }, [dispatch]);

    const scheduleStockRefresh = useCallback((rowsToCheck: any[]) => {
        if (stockTimerRef.current) clearTimeout(stockTimerRef.current);
        stockTimerRef.current = setTimeout(async () => {
            const valid = rowsToCheck.filter((it) => it.store_stock_id && it.variant_id && it.uom_id);
            if (valid.length === 0) return;
            try {
                const res = await checkBomStockAvailability(
                    valid.map((it) => ({
                        store_stock_id: it.store_stock_id,
                        variant_id: it.variant_id,
                        uom_id: it.uom_id,
                        qty: Number(it.qty || 0),
                    }))
                );
                const enriched = Array.isArray(res?.data) ? res.data : [];
                setItems((prev) =>
                    prev.map((row) => {
                        const match = enriched.find((e: any) => e.store_stock_id === row.store_stock_id && e.uom_id === row.uom_id);
                        return match
                            ? {
                                ...row,
                                converted_qty: match.converted_qty,
                                physical_qty: match.physical_qty,
                                live_reserved_qty: match.live_reserved_qty,
                                available_qty: match.available_qty,
                                shortage_qty: match.shortage_qty,
                                base_uom_code: match.base_uom_code || row.base_uom_code,
                            }
                            : row;
                    })
                );
            } catch {
                // ignore
            }
        }, 300);
    }, []);

    const loadProjectInfo = useCallback(async (pid: string) => {
        if (!pid) {
            setSelectedProject(null);
            setItems([]);
            return;
        }
        setLoading(true);
        try {
            const res = await getProjectById(pid);
            const pr = res?.data;
            if (!pr) {
                Toast.show({ type: 'error', text1: t.project_not_found || 'Project not found.' });
                return;
            }
            if (pr.bom?.bom_id) {
                router.replace({ pathname: ROUTES.MAIN.PROJECT_BOM_FORM as any, params: { id: pr.bom.bom_id, mode: 'view' } });
                return;
            }
            if (Number(pr.quotation?.quotation_status_id) !== 3) {
                Toast.show({ type: 'error', text1: t.quotation_not_approved || 'Quotation must be Approved first.' });
                setSelectedProject(null);
                return;
            }
            setSelectedProject(pr);
            setItems([]);
        } catch (err: any) {
            Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Failed to load project.' });
        } finally {
            setLoading(false);
        }
    }, [router, t]);

    useEffect(() => {
        if (isNew && queryProjectId) {
            setProjectId(queryProjectId);
            loadProjectInfo(queryProjectId);
        }
    }, [isNew, queryProjectId, loadProjectInfo]);

    const loadBom = useCallback(async () => {
        if (isNew || !id) return;
        setLoading(true);
        setShortageMap({});
        try {
            const res = await getProjectBomById(id);
            const data = res?.data;
            if (!data) {
                Toast.show({ type: 'error', text1: t.not_found || 'BOM not found.' });
                router.back();
                return;
            }
            setBomData(data);
            setSelectedProject(data);
            setProjectId(data.project_id || '');
            setBomDate(data.bom_date ? moment(data.bom_date).format('YYYY-MM-DD') : moment().format('YYYY-MM-DD'));
            setRemarks(data.remarks || '');
            const loaded = await Promise.all(
                (Array.isArray(data.items) ? data.items : []).map(async (it: any) => {
                    const allowUoms = await fetchAllowUOM(it.variant_id);
                    return {
                        ...it,
                        qty: String(Number(it.qty || 0)),
                        serial_codes: Array.isArray(it.serial_codes) ? it.serial_codes : [],
                        removed_serial_codes: [],
                        allowUoms: allowUoms.length > 0 ? allowUoms : [{ uom_id: it.uom_id, uom_code: it.uom_code, is_decimal_allow: it.is_decimal_allow }],
                    };
                })
            );
            setItems(loaded);
        } catch (err: any) {
            Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Failed to load BOM.' });
        } finally {
            setLoading(false);
        }
    }, [id, isNew, router, t, fetchAllowUOM]);

    useEffect(() => {
        if (!isNew && id) loadBom();
    }, [id, isNew, loadBom]);

    const activeStoreId = selectedProject?.store_id || bomData?.store_id || null;
    const activeProjectId = selectedProject?.project_id || bomData?.project_id || projectId || null;
    const activeCompanyId = selectedProject?.company_id || bomData?.company_id || null;

    useEffect(() => {
        if (isReadOnly || !activeProjectId) {
            setBomTemplates([]);
            return;
        }
        let alive = true;
        (async () => {
            try {
                const res = await getTemplatesForProjectBom({
                    project_id: activeProjectId,
                    company_id: activeCompanyId || undefined,
                });
                if (alive) setBomTemplates(Array.isArray(res?.data) ? res.data : []);
            } catch {
                if (alive) setBomTemplates([]);
            }
        })();
        return () => {
            alive = false;
        };
    }, [isReadOnly, activeProjectId, activeCompanyId]);

    const projectItemsRef: any[] = useMemo(() => {
        if (Array.isArray(selectedProject?.items) && selectedProject.items.length > 0) {
            return selectedProject.items;
        }
        if (Array.isArray(bomData?.project_items) && bomData.project_items.length > 0) {
            return bomData.project_items;
        }
        return [];
    }, [selectedProject, bomData]);

    // Auto-select when exactly 1 BOM template matches a project item's variant
    useEffect(() => {
        if (!bomTemplates.length || !projectItemsRef.length) return;
        setRowTemplateMap((prev) => {
            let changed = false;
            const next = { ...prev };
            projectItemsRef.forEach((pi, i) => {
                const key = String(pi.project_item_id || `${pi.variant_id}_${i}`);
                if (next[key]) return;
                const exactMatches = bomTemplates.filter((bt) => bt.variant_id === pi.variant_id);
                if (exactMatches.length === 1) {
                    next[key] = exactMatches[0].bom_template_id;
                    changed = true;
                }
            });
            return changed ? next : prev;
        });
    }, [bomTemplates, projectItemsRef]);

    const getTemplateOptionsForItem = useCallback((projectItem: any) => {
        const sorted = [...bomTemplates].sort((a, b) => {
            const aMatch = a.variant_id === projectItem?.variant_id;
            const bMatch = b.variant_id === projectItem?.variant_id;
            if (aMatch && !bMatch) return -1;
            if (!aMatch && bMatch) return 1;
            return String(a.template_name || '').localeCompare(String(b.template_name || ''));
        });
        return sorted.map((bt) => ({
            label: `${bt.template_name} (${bt.item_count || 0})${bt.variant_id === projectItem?.variant_id ? ' ★' : ''}`,
            value: bt.bom_template_id,
        }));
    }, [bomTemplates]);

    const handleApplyTemplateForItem = async (projectItem: any, itemKey: string) => {
        const templateId = rowTemplateMap[itemKey];
        const qtyNum = Number(projectItem?.qty || 0);
        if (!templateId || !activeStoreId || qtyNum <= 0 || applyingItemKey) return;
        setApplyingItemKey(itemKey);
        try {
            const res = await applyBomTemplateToStore({
                bom_template_id: templateId,
                store_id: activeStoreId,
                qty: qtyNum,
            });
            const data = res?.data || {};
            const incoming = Array.isArray(data.items) ? data.items : [];
            const missing = Array.isArray(data.missing_items) ? data.missing_items : [];
            const rounded = Array.isArray(data.rounded_items) ? data.rounded_items : [];

            const uomLists = await Promise.all(incoming.map((inc: any) => fetchAllowUOM(inc.variant_id)));
            let addedCount = 0;
            let mergedCount = 0;
            const nextRows = items.map((r) => ({ ...r }));

            incoming.forEach((inc: any, i: number) => {
                const allowUoms = uomLists[i] || [];
                const existingIdx = nextRows.findIndex(
                    (row) => row.store_stock_id === inc.store_stock_id || row.variant_id === inc.variant_id
                );
                if (existingIdx >= 0) {
                    const ex = nextRows[existingIdx];
                    if (ex.uom_id === inc.uom_id) {
                        const sumQty = Number((Number(ex.qty || 0) + Number(inc.qty || 0)).toFixed(6));
                        nextRows[existingIdx] = { ...ex, qty: String(sumQty) };
                    } else {
                        const baseUomId = inc.base_uom_id || ex.uom_id;
                        const baseUomCode = inc.base_uom_code || ex.base_uom_code || ex.uom_code;
                        const baseDecimal = inc.base_is_decimal_allow ?? ex.is_decimal_allow ?? 0;
                        const combinedBaseQty = Number(
                            (Number(ex.converted_qty ?? ex.qty ?? 0) + Number(inc.converted_qty ?? inc.qty ?? 0)).toFixed(6)
                        );
                        nextRows[existingIdx] = {
                            ...ex,
                            uom_id: baseUomId,
                            uom_code: baseUomCode,
                            base_uom_code: baseUomCode,
                            is_decimal_allow: baseDecimal,
                            qty: String(combinedBaseQty),
                            converted_qty: combinedBaseQty,
                        };
                    }
                    mergedCount++;
                } else {
                    const defaultUoms =
                        allowUoms.length > 0
                            ? allowUoms
                            : (inc.uom_id ? [{ uom_id: inc.uom_id, uom_code: inc.uom_code || '', is_decimal_allow: inc.is_decimal_allow ?? 0 }] : []);
                    nextRows.push({
                        bom_item_id: null,
                        store_stock_id: inc.store_stock_id,
                        variant_id: inc.variant_id,
                        product_variant_name: inc.product_variant_name || '-',
                        vendor_name: inc.vendor_name || '',
                        uom_id: inc.uom_id,
                        uom_code: inc.uom_code || inc.base_uom_code || '',
                        base_uom_code: inc.base_uom_code || inc.uom_code || '',
                        is_decimal_allow: inc.is_decimal_allow ?? 0,
                        qty: String(Number(inc.qty || 0)),
                        converted_qty: Number(inc.converted_qty || inc.qty || 0),
                        physical_qty: Number(inc.physical_qty || 0),
                        live_reserved_qty: Number(inc.live_reserved_qty || 0),
                        available_qty: Number(inc.available_qty || 0),
                        shortage_qty: Number(inc.shortage_qty || 0),
                        serial_codes: [],
                        removed_serial_codes: [],
                        allowUoms: defaultUoms,
                    });
                    addedCount++;
                }
            });

            if (incoming.length > 0) {
                setItems(nextRows);
                setAppliedItemKeys((prev) => ({ ...prev, [itemKey]: true }));
                scheduleStockRefresh(nextRows);
                Toast.show({
                    type: 'success',
                    text1: `${t.template_applied || 'Template applied'} (×${Utils.QUANTITY_DECIMAL(qtyNum)}): ${addedCount} ${t.added_label || 'added'}, ${mergedCount} ${t.merged_label || 'merged'}.`,
                });
            }
            if (missing.length > 0) {
                Toast.show({
                    type: 'info',
                    text1: t.missing_stock_title || 'Not in Store Stock',
                    text2: missing.map((m: any) => m.product_variant_name).join(', '),
                });
            }
            if (rounded.length > 0) {
                Toast.show({
                    type: 'info',
                    text1: t.qty_rounded_title || 'Quantity Rounded',
                    text2: rounded.join(', '),
                });
            }
        } catch (err: any) {
            Toast.show({ type: 'error', text1: err?.response?.data?.message || t.template_apply_failed || 'Failed to apply template.' });
        } finally {
            setApplyingItemKey(null);
        }
    };

    const handleAddItemsFromPopup = async (data: any) => {
        const list = Array.isArray(data) ? data : data ? [data] : [];
        let updatedRows = [...items];
        for (const opt of list) {
            if (!opt?.store_stock_id || !opt?.variant_id) continue;
            const allowUoms = await fetchAllowUOM(opt.variant_id);
            const defaultUomId = opt.uom_id || allowUoms?.[0]?.uom_id || null;
            const defaultUom = allowUoms.find((u: any) => u.uom_id === defaultUomId) || allowUoms?.[0] || null;
            const existingIdx = updatedRows.findIndex(
                (it) => it.store_stock_id === opt.store_stock_id || it.variant_id === opt.variant_id
            );
            if (existingIdx >= 0) {
                updatedRows[existingIdx] = { ...updatedRows[existingIdx], qty: String(Number((Number(updatedRows[existingIdx].qty || 0) + 1).toFixed(6))) };
            } else {
                updatedRows.push({
                    bom_item_id: null,
                    store_stock_id: opt.store_stock_id,
                    variant_id: opt.variant_id,
                    product_variant_name: opt.product_variant_name || opt.product_name || '-',
                    vendor_name: opt.vendor_name || '',
                    uom_id: defaultUomId,
                    uom_code: defaultUom?.uom_code || opt.base_uom_code || '',
                    base_uom_code: opt.base_uom_code || defaultUom?.uom_code || '',
                    is_decimal_allow: defaultUom?.is_decimal_allow ?? 0,
                    qty: '1',
                    physical_qty: Number(opt.total_quantity ?? 0),
                    live_reserved_qty: Number(opt.reserved ?? 0),
                    available_qty: Number(opt.store_stock_quantity ?? opt.quantity ?? 0),
                    shortage_qty: 0,
                    serial_codes: [],
                    removed_serial_codes: [],
                    allowUoms: allowUoms.length > 0 ? allowUoms : (defaultUomId ? [{ uom_id: defaultUomId, uom_code: opt.base_uom_code || '', is_decimal_allow: 0 }] : []),
                });
            }
        }
        setItems(updatedRows);
        scheduleStockRefresh(updatedRows);
    };

    const hasInvalidItem = items.some((it) => !it.store_stock_id || !it.variant_id || !it.uom_id || Number(it.qty || 0) <= 0);
    const hasSerialMismatch = items.some((it) => {
        const cnt = Array.isArray(it.serial_codes) ? it.serial_codes.length : 0;
        if (cnt === 0) return false;
        return !isIntegerQty(Number(it.qty)) || cnt > Math.round(Number(it.qty));
    });
    const isSubmitDisabled = saving || loading || !projectId || !bomDate || items.length === 0 || hasInvalidItem || hasSerialMismatch;

    const handleSubmit = async () => {
        if (isSubmitDisabled) return;
        const payload = {
            project_id: projectId,
            bom_date: bomDate,
            remarks: remarks.trim() || null,
            items: items.map((it) => ({
                bom_item_id: it.bom_item_id || null,
                store_stock_id: it.store_stock_id,
                variant_id: it.variant_id,
                uom_id: it.uom_id,
                qty: Number(it.qty),
                serial_codes: (it.serial_codes || []).map((sc: any) => (typeof sc === 'object' ? sc.code : sc)),
                removed_serial_codes: it.removed_serial_codes || [],
            })),
        };
        setSaving(true);
        try {
            if (isNew) {
                const res = await createProjectBom(payload);
                const newId = res?.data?.bom_id;
                Toast.show({ type: 'success', text1: t.created_success || 'BOM created.' });
                router.replace({ pathname: ROUTES.MAIN.PROJECT_BOM_FORM as any, params: { id: newId, mode: 'view' } });
            } else if (id) {
                await updateProjectBom(id, payload);
                Toast.show({ type: 'success', text1: t.updated_success || 'BOM updated.' });
                setMode('view');
                loadBom();
            }
        } catch (err: any) {
            Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Failed to save BOM.' });
        } finally {
            setSaving(false);
        }
    };

    const confirmAction = (type: 'delete' | 'finalize' | 'reopen' | 'reserve') => {
        if (!id) return;
        const msg =
            type === 'delete'
                ? (t.confirm_delete || 'Delete this BOM?')
                : type === 'finalize'
                    ? (t.confirm_finalize || 'Finalize this BOM? It will become read-only.')
                    : type === 'reopen'
                        ? (t.confirm_reopen || 'Reopen this BOM to Draft?')
                        : (t.confirm_reserve || 'Reserve all required raw materials in store stock?');
        Alert.alert(bomData?.bom_number || 'BOM', msg, [
            { text: c?.cancel || 'Cancel', style: 'cancel' },
            {
                text: c?.yes || 'Yes',
                onPress: async () => {
                    try {
                        if (type === 'delete') {
                            await deleteProjectBom(id);
                            Toast.show({ type: 'success', text1: t.deleted_success || 'BOM deleted.' });
                            router.back();
                        } else if (type === 'finalize') {
                            await finalizeProjectBom(id);
                            Toast.show({ type: 'success', text1: t.finalized_success || 'BOM finalized.' });
                            loadBom();
                        } else if (type === 'reopen') {
                            await reopenProjectBom(id);
                            Toast.show({ type: 'success', text1: t.reopened_success || 'BOM reopened.' });
                            loadBom();
                        } else {
                            await reserveProjectBom(id);
                            setShortageMap({});
                            Toast.show({ type: 'success', text1: t.reserved_success || 'All materials reserved.' });
                            loadBom();
                        }
                    } catch (err: any) {
                        const shortages = err?.response?.data?.shortages;
                        if (Array.isArray(shortages) && shortages.length > 0) {
                            const map: Record<string, any> = {};
                            shortages.forEach((s: any) => { map[s.store_stock_id] = s; });
                            setShortageMap(map);
                        }
                        Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Operation failed.' });
                    }
                },
            },
        ]);
    };

    const openActivity = async () => {
        if (!id) return;
        setActivityVisible(true);
        setActivityLoading(true);
        try {
            const res = await getBomActivityList({ bom_id: id, pageSize: 50, pageIndex: 1 });
            setActivityRows(Array.isArray(res?.data?.data) ? res.data.data : []);
        } catch {
            setActivityRows([]);
        } finally {
            setActivityLoading(false);
        }
    };

    const projectOptions = useMemo(() => {
        const list = eligibleProjects.map((pr) => ({
            label: `${pr.project_number} - ${pr.customer_name || ''}`,
            value: pr.project_id,
        }));
        if (selectedProject && !list.some((o) => o.value === selectedProject.project_id)) {
            list.unshift({ label: `${selectedProject.project_number || ''} - ${selectedProject.customer_name || ''}`, value: selectedProject.project_id });
        }
        return list;
    }, [eligibleProjects, selectedProject]);

    const canEdit = Boolean(bomData?.config?.edit) && hasPermission(permissionModule.PROJECT_BOM, permissionActions.EDIT);
    const canDelete = Boolean(bomData?.config?.delete) && hasPermission(permissionModule.PROJECT_BOM, permissionActions.DELETE);
    const canFinalize = Boolean(bomData?.config?.finalize) && hasPermission(permissionModule.PROJECT_BOM, permissionActions.FINALIZE);
    const canReopen = Boolean(bomData?.config?.reopen) && hasPermission(permissionModule.PROJECT_BOM, permissionActions.EDIT);
    const canReserve = Boolean(bomData?.config?.reserve) && hasPermission(permissionModule.PROJECT_BOM, permissionActions.APPROVE);
    const sev = Number(bomData?.config?.severity || 1);
    const badgeColors = SEVERITY_COLORS[sev] || SEVERITY_COLORS[1];
    const infoSrc = selectedProject || bomData;
    const activeScannerRow = scannerRowIndex !== null ? items[scannerRowIndex] : null;

    return (
        <PermissionGuard resource={permissionModule.PROJECT_BOM} action={isNew ? permissionActions.ADD : permissionActions.VIEW}>
            <PageContainer title={isNew ? (t.new_bom || 'New BOM') : (bomData?.bom_number || t.bom_details || 'BOM')}>
                {loading ? (
                    <View style={styles.centerBox}><ActivityIndicator size="large" color={selectedTheme.primary} /></View>
                ) : (
                    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                    <View style={styles.pagePad}>
                        {!isNew && bomData && (
                            <Surface style={styles.card} elevation={1}>
                                <View style={styles.topRow}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                        <Text style={styles.title}>{bomData.bom_number}</Text>
                                        <View style={[styles.badge, { backgroundColor: badgeColors.bg }]}>
                                            <Text style={[styles.badgeText, { color: badgeColors.text }]}>{bomData.status}</Text>
                                        </View>
                                    </View>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        {isReadOnly && canEdit && (
                                            <TouchableOpacity style={styles.iconCircle} onPress={() => setMode('edit')}>
                                                <MaterialCommunityIcons name="pencil-outline" size={18} color="#334155" />
                                            </TouchableOpacity>
                                        )}
                                        {isReadOnly && canDelete && (
                                            <TouchableOpacity style={styles.iconCircle} onPress={() => confirmAction('delete')}>
                                                <MaterialCommunityIcons name="delete-outline" size={18} color="#C62828" />
                                            </TouchableOpacity>
                                        )}
                                        <TouchableOpacity style={styles.iconCircle} onPress={openActivity}>
                                            <MaterialCommunityIcons name="history" size={18} color="#0F172A" />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </Surface>
                        )}

                        <Surface style={styles.card} elevation={1}>
                            {isReadOnly ? (
                                <View style={{ gap: 8 }}>
                                    <View style={styles.infoCard}>
                                        <Text style={styles.infoCardText}><Text style={styles.roLabel}>{t.store || 'Store'}: </Text>{bomData?.store_name || '-'}</Text>
                                        <Text style={styles.infoCardText}><Text style={styles.roLabel}>{t.customer || 'Customer'}: </Text>{bomData?.customer_name || '-'}</Text>
                                        <Text style={styles.infoCardText}><Text style={styles.roLabel}>{t.project_number || 'Project #'}: </Text>{bomData?.project_number || '-'}</Text>
                                        <Text style={styles.infoCardText}><Text style={styles.roLabel}>{t.bom_date || 'BOM Date'}: </Text>{bomData?.bom_date ? moment(bomData.bom_date).format('DD/MM/YYYY') : '-'}</Text>
                                        <Text style={styles.infoCardText}><Text style={styles.roLabel}>{t.remarks || 'Remarks'}: </Text>{bomData?.remarks || '-'}</Text>
                                    </View>
                                </View>
                            ) : (
                                <View style={{ gap: 10 }}>
                                    <View style={styles.twoCol}>
                                        <View style={{ flex: 1 }}>
                                            <CustomDropdown
                                                label={t.project || 'Project'}
                                                options={projectOptions}
                                                value={projectId}
                                                onSelect={(val) => { setProjectId(val || ''); loadProjectInfo(val || ''); }}
                                                placeholder={t.select_project || 'Select Project'}
                                                disabled={!isNew}
                                                dense
                                                containerStyle={{ marginVertical: 0 }}
                                            />
                                        </View>
                                        {isNew && Boolean(projectId) && (
                                            <TouchableOpacity style={[styles.iconCircle, { marginTop: 18 }]} onPress={() => { setProjectId(''); loadProjectInfo(''); }}>
                                                <MaterialCommunityIcons name="close" size={18} color="#475569" />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                    {infoSrc && (
                                        <View style={styles.infoCard}>
                                            <Text style={styles.infoCardText}><Text style={styles.roLabel}>{t.store || 'Store'}: </Text>{infoSrc.store_name || '-'}</Text>
                                            <Text style={styles.infoCardText}><Text style={styles.roLabel}>{t.customer || 'Customer'}: </Text>{infoSrc.customer_name || '-'}</Text>
                                        </View>
                                    )}
                                    <SimpliDateTimePicker label={t.bom_date || 'BOM Date'} required value={bomDate} onChange={setBomDate} dense containerStyle={{ marginBottom: 0 }} />
                                    <View>
                                        <Text style={styles.fieldLabel}>{t.remarks || 'Remarks'}</Text>
                                        <RNTextInput value={remarks} onChangeText={setRemarks} placeholder={t.enter_remarks || 'Enter remarks'} placeholderTextColor="#94A3B8" style={styles.textInput} />
                                    </View>
                                </View>
                            )}
                        </Surface>

                        {projectItemsRef.length > 0 && (
                            <Surface style={styles.card} elevation={1}>
                                <TouchableOpacity
                                    activeOpacity={0.75}
                                    onPress={() => setProjectItemsExpanded((prev) => !prev)}
                                    style={[styles.topRow, { marginBottom: projectItemsExpanded ? 10 : 0 }]}
                                >
                                    <Text style={styles.sectionTitle}>
                                        {t.project_items_ref || 'Project Items Reference'} ({projectItemsRef.length})
                                    </Text>
                                    <MaterialCommunityIcons
                                        name={projectItemsExpanded ? 'chevron-up' : 'chevron-down'}
                                        size={20}
                                        color="#475569"
                                    />
                                </TouchableOpacity>

                                {projectItemsExpanded && (
                                    <View style={{ gap: 8 }}>
                                        {projectItemsRef.map((pi, i) => {
                                            const itemKey = String(pi.project_item_id || `${pi.variant_id}_${i}`);
                                            const selectedTplId = rowTemplateMap[itemKey] || '';
                                            const isApplyingThis = applyingItemKey === itemKey;
                                            const isApplied = Boolean(appliedItemKeys[itemKey]);
                                            const itemTplOptions = getTemplateOptionsForItem(pi);
                                            return (
                                                <View
                                                    key={itemKey}
                                                    style={{
                                                        borderWidth: 1,
                                                        borderColor: '#E2E8F0',
                                                        borderRadius: 10,
                                                        padding: 10,
                                                        backgroundColor: '#F8FAFC',
                                                        gap: 8,
                                                    }}
                                                >
                                                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                                                        <View
                                                            style={{
                                                                width: 24,
                                                                height: 24,
                                                                borderRadius: 6,
                                                                backgroundColor: '#E6F4F3',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                            }}
                                                        >
                                                            <Text style={{ fontSize: 11, fontWeight: '700', color: selectedTheme.primary }}>
                                                                {i + 1}
                                                            </Text>
                                                        </View>
                                                        <View style={{ flex: 1 }}>
                                                            <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>
                                                                {pi.product_variant_name}
                                                            </Text>
                                                            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                                                                <View style={{ backgroundColor: '#E2E8F0', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 }}>
                                                                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#0F172A' }}>
                                                                        {t.template_qty || 'Qty'}: {Utils.QUANTITY_DECIMAL(pi.qty || 0)} {pi.uom_code || ''}
                                                                    </Text>
                                                                </View>
                                                                {pi.hsn_code ? (
                                                                    <Text style={{ fontSize: 11, color: '#64748B' }}>HSN: {pi.hsn_code}</Text>
                                                                ) : null}
                                                                {isApplied && (
                                                                    <View style={{ backgroundColor: '#DCFCE7', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                                                                        <MaterialCommunityIcons name="check" size={12} color="#15803D" />
                                                                        <Text style={{ fontSize: 10, fontWeight: '700', color: '#15803D' }}>
                                                                            {t.applied_label || 'Applied'}
                                                                        </Text>
                                                                    </View>
                                                                )}
                                                            </View>
                                                        </View>
                                                    </View>

                                                    {!isReadOnly && activeStoreId && bomTemplates.length > 0 && (
                                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                                            <View style={{ flex: 1 }}>
                                                                <CustomDropdown
                                                                    label=""
                                                                    options={itemTplOptions}
                                                                    value={selectedTplId}
                                                                    onSelect={(val) =>
                                                                        setRowTemplateMap((prev) => ({ ...prev, [itemKey]: val || '' }))
                                                                    }
                                                                    placeholder={t.select_bom_template || 'Select BOM Template'}
                                                                    searchable
                                                                    dense
                                                                    containerStyle={{ marginVertical: 0 }}
                                                                />
                                                            </View>
                                                            <TouchableOpacity
                                                                disabled={!selectedTplId || Boolean(applyingItemKey)}
                                                                onPress={() => handleApplyTemplateForItem(pi, itemKey)}
                                                                style={{
                                                                    backgroundColor: !selectedTplId ? '#CBD5E1' : selectedTheme.primary,
                                                                    paddingHorizontal: 12,
                                                                    height: 38,
                                                                    borderRadius: 8,
                                                                    justifyContent: 'center',
                                                                    alignItems: 'center',
                                                                    flexDirection: 'row',
                                                                    gap: 4,
                                                                }}
                                                            >
                                                                {isApplyingThis ? (
                                                                    <ActivityIndicator size="small" color="#fff" />
                                                                ) : (
                                                                    <>
                                                                        <MaterialCommunityIcons name="download-outline" size={15} color="#fff" />
                                                                        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>
                                                                            {t.apply_btn || 'Apply'}
                                                                        </Text>
                                                                    </>
                                                                )}
                                                            </TouchableOpacity>
                                                        </View>
                                                    )}
                                                </View>
                                            );
                                        })}
                                        {!isReadOnly && activeStoreId && bomTemplates.length > 0 && (
                                            <Text style={{ fontSize: 11, color: '#64748B' }}>
                                                {t.duplicate_merge_hint || 'Duplicate materials will auto-merge quantities.'}
                                            </Text>
                                        )}
                                    </View>
                                )}
                            </Surface>
                        )}

                        <Surface style={styles.card} elevation={1}>
                            <View style={[styles.topRow, { marginBottom: 10 }]}>
                                <Text style={styles.sectionTitle}>{t.raw_materials || 'Raw Materials'} ({items.length})</Text>
                                {!isReadOnly && (
                                    <TouchableOpacity
                                        style={[styles.iconCircle, { backgroundColor: activeStoreId ? selectedTheme.primary : '#E2E8F0', borderColor: 'transparent' }]}
                                        disabled={!activeStoreId}
                                        onPress={() => setItemPopUpFlag(true)}
                                    >
                                        <MaterialCommunityIcons name="plus" size={20} color="#fff" />
                                    </TouchableOpacity>
                                )}
                            </View>

                            {items.length === 0 ? (
                                <Text style={styles.emptyText}>{t.no_items_added || 'No raw materials added yet.'}</Text>
                            ) : (
                                items.map((row, idx) => {
                                    const scannedCount = Array.isArray(row.serial_codes) ? row.serial_codes.length : 0;
                                    const qtyNum = Number(row.qty || 0);
                                    const decimalBlocked = qtyNum > 0 && !isIntegerQty(qtyNum);
                                    const shortVal = Number(shortageMap[row.store_stock_id]?.shortage_qty ?? row.shortage_qty ?? 0);

                                    return (
                                        <View key={row.bom_item_id || `${row.store_stock_id}_${idx}`} style={[styles.itemBox, shortageMap[row.store_stock_id] && { borderColor: '#EF4444' }]}>
                                            <View style={styles.itemHeader}>
                                                <Text style={styles.itemName} numberOfLines={2}>{idx + 1}. {row.product_variant_name}</Text>
                                                {!isReadOnly && (
                                                    <TouchableOpacity onPress={() => setItems((prev) => prev.filter((_, i) => i !== idx))}>
                                                        <MaterialCommunityIcons name="delete-outline" size={20} color="#C62828" />
                                                    </TouchableOpacity>
                                                )}
                                            </View>
                                            <View style={styles.stockStrip}>
                                                <Text style={styles.stockText}>Phys: {Utils.QUANTITY_DECIMAL(row.physical_qty || 0)}</Text>
                                                <Text style={styles.stockText}>Resv: {Utils.QUANTITY_DECIMAL(row.live_reserved_qty || 0)}</Text>
                                                <Text style={styles.stockText}>Avail: {Utils.QUANTITY_DECIMAL(row.available_qty || 0)}</Text>
                                                {Number(bomData?.bom_status_id) === 3 ? (
                                                    <Text style={[styles.stockText, { color: '#0A803D', fontWeight: '700' }]}>Reserved</Text>
                                                ) : (
                                                    <Text style={[styles.stockText, { color: shortVal > 0 ? '#C62828' : '#0A803D', fontWeight: '700' }]}>
                                                        Short: {Utils.QUANTITY_DECIMAL(shortVal)}
                                                    </Text>
                                                )}
                                            </View>

                                            <View style={[styles.twoCol, { marginTop: 8, alignItems: 'flex-end' }]}>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={styles.fieldLabel}>{t.uom || 'UOM'}</Text>
                                                    {isReadOnly ? (
                                                        <Text style={styles.roLine}>{row.uom_code || '-'}</Text>
                                                    ) : (
                                                        <CustomDropdown
                                                            options={(row.allowUoms || []).map((u: any) => ({ label: u.uom_code, value: u.uom_id }))}
                                                            value={row.uom_id}
                                                            onSelect={(val) => {
                                                                const matched = (row.allowUoms || []).find((u: any) => u.uom_id === val);
                                                                const next = items.map((it, i) => i === idx ? { ...it, uom_id: val, uom_code: matched?.uom_code || it.uom_code, is_decimal_allow: matched?.is_decimal_allow ?? it.is_decimal_allow } : it);
                                                                setItems(next);
                                                                scheduleStockRefresh(next);
                                                            }}
                                                            dense
                                                            containerStyle={{ marginVertical: 0 }}
                                                        />
                                                    )}
                                                </View>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={styles.fieldLabel}>{t.required_qty || 'Qty'}</Text>
                                                    {isReadOnly ? (
                                                        <Text style={styles.roLine}>{Utils.QUANTITY_DECIMAL(qtyNum)}</Text>
                                                    ) : (
                                                        <InputNumber
                                                            label=""
                                                            value={row.qty}
                                                            onChangeText={(val) => {
                                                                const next = items.map((it, i) => i === idx ? { ...it, qty: val } : it);
                                                                setItems(next);
                                                                scheduleStockRefresh(next);
                                                            }}
                                                            allowDecimal={Utils.getAllowDecimal(row)}
                                                            dense
                                                            style={{ height: 38, backgroundColor: '#fff' }}
                                                        />
                                                    )}
                                                </View>
                                                {(!isReadOnly || scannedCount > 0) && (
                                                    <TouchableOpacity
                                                        style={[styles.qrBtn, decimalBlocked && !isReadOnly && scannedCount === 0 && { opacity: 0.4 }]}
                                                        disabled={!isReadOnly && (qtyNum <= 0 || (decimalBlocked && scannedCount === 0))}
                                                        onPress={() => { setScannerRowIndex(idx); setScannerVisible(true); }}
                                                    >
                                                        <MaterialCommunityIcons name="qrcode-scan" size={18} color={scannedCount > 0 ? '#16A34A' : '#334155'} />
                                                        {scannedCount > 0 && <Text style={styles.qrCount}>{scannedCount}</Text>}
                                                    </TouchableOpacity>
                                                )}
                                            </View>
                                        </View>
                                    );
                                })
                            )}
                        </Surface>

                        {isReadOnly && (canReopen || canFinalize || canReserve) && (
                            <View style={styles.footerRow}>
                                {canReopen && (
                                    <TouchableOpacity style={[styles.outlineBtn, { flex: 1, alignItems: 'center' }]} onPress={() => confirmAction('reopen')}>
                                        <Text style={styles.outlineBtnText}>{t.reopen || 'Reopen'}</Text>
                                    </TouchableOpacity>
                                )}
                                {canFinalize && (
                                    <TouchableOpacity style={[styles.primaryBtn, { flex: 1, alignItems: 'center', backgroundColor: selectedTheme.primary }]} onPress={() => confirmAction('finalize')}>
                                        <Text style={styles.primaryBtnText}>{t.finalize || 'Finalize'}</Text>
                                    </TouchableOpacity>
                                )}
                                {canReserve && (
                                    <TouchableOpacity style={[styles.primaryBtn, { flex: 1, alignItems: 'center', backgroundColor: selectedTheme.primary }]} onPress={() => confirmAction('reserve')}>
                                        <Text style={styles.primaryBtnText}>{t.reserve_stock || 'Reserve Stock'}</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        )}

                        {!isReadOnly && (
                            <View style={styles.footerRow}>
                                <TouchableOpacity style={[styles.outlineBtn, { flex: 1, alignItems: 'center' }]} onPress={() => router.back()} disabled={saving}>
                                    <Text style={styles.outlineBtnText}>{c?.cancel || 'Cancel'}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.primaryBtn, { flex: 1, alignItems: 'center', backgroundColor: selectedTheme.primary }, isSubmitDisabled && { opacity: 0.5 }]}
                                    onPress={handleSubmit}
                                    disabled={isSubmitDisabled}
                                >
                                    {saving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.primaryBtnText}>{isNew ? (c?.submit || 'Submit') : (c?.save || 'Save')}</Text>}
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                    </ScrollView>
                )}

                <AddSoItemModal
                    visible={itemPopUpFlag}
                    onClose={() => setItemPopUpFlag(false)}
                    onSubmit={handleAddItemsFromPopup}
                    store_id={activeStoreId}
                    stock_mode={1}
                    title={t.add_material || 'Add Raw Material'}
                />

                {scannerVisible && activeScannerRow && (
                    <SaleSerialCodeScannerModal
                        visible={scannerVisible}
                        onHide={() => { setScannerVisible(false); setScannerRowIndex(null); }}
                        productName={activeScannerRow.product_variant_name}
                        qty={Number(activeScannerRow.qty || 0)}
                        mode="bom"
                        storeId={activeStoreId}
                        storeStockId={activeScannerRow.store_stock_id}
                        variantId={activeScannerRow.variant_id}
                        bomItemId={activeScannerRow.bom_item_id || null}
                        initialCodes={activeScannerRow.serial_codes || []}
                        initialRemovedCodes={activeScannerRow.removed_serial_codes || []}
                        apiMode={false}
                        canEdit={!isReadOnly}
                        onSaveLocal={({ codes, removedCodes }) => {
                            setItems((prev) =>
                                prev.map((it, i) => i === scannerRowIndex ? { ...it, serial_codes: codes, removed_serial_codes: removedCodes } : it)
                            );
                        }}
                    />
                )}

                <BottomModal visible={activityVisible} onHide={() => setActivityVisible(false)} title={t.activity || 'Activity'} showFooter={false}>
                    {activityLoading ? (
                        <ActivityIndicator size="small" color={selectedTheme.primary} style={{ marginVertical: 20 }} />
                    ) : activityRows.length === 0 ? (
                        <Text style={styles.emptyText}>{t.no_activity || 'No activity recorded yet.'}</Text>
                    ) : (
                        <View style={{ paddingBottom: 16 }}>
                            {activityRows.map((act, idx) => {
                                const b = getActivityBadge(act.type);
                                return (
                                    <View key={act.bom_activity_id || idx} style={styles.timelineItem}>
                                        <View style={styles.timelineTrack}>
                                            <View style={[styles.timelineDot, { backgroundColor: selectedTheme.primary }]} />
                                            {idx < activityRows.length - 1 && <View style={styles.timelineLine} />}
                                        </View>
                                        <View style={{ flex: 1, paddingBottom: 14 }}>
                                            <View style={styles.topRow}>
                                                <View style={[styles.badge, { backgroundColor: b.bg }]}><Text style={[styles.badgeText, { color: b.text }]}>{act.type}</Text></View>
                                                <Text style={{ fontSize: 11, color: '#64748B' }}>{act.created_on ? moment(act.created_on).format('DD-MM-YYYY HH:mm') : ''}</Text>
                                            </View>
                                            <Text style={{ fontSize: 12, color: '#334155', marginTop: 6 }}>{act.value}</Text>
                                            {!!(act.created_name || '').trim() && <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>By {act.created_name.trim()}</Text>}
                                        </View>
                                    </View>
                                );
                            })}
                        </View>
                    )}
                </BottomModal>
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
    badgeText: { fontSize: 11, fontWeight: '700' },
    iconCircle: { width: 34, height: 34, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center' },
    infoCard: { backgroundColor: '#F8FAFC', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', padding: 10, gap: 3 },
    infoCardText: { fontSize: 12, color: '#334155' },
    roLabel: { fontWeight: '700', color: '#0F172A' },
    roLine: { fontSize: 13, color: '#0F172A', paddingVertical: 6 },
    fieldLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 4 },
    textInput: { height: 38, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, fontSize: 13, color: '#0F172A', backgroundColor: '#fff' },
    twoCol: { flexDirection: 'row', gap: 8 },
    sectionTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
    emptyText: { textAlign: 'center', color: '#94A3B8', fontSize: 13, paddingVertical: 14 },
    itemBox: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, padding: 10, marginBottom: 8, backgroundColor: '#F8FAFC' },
    itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
    itemName: { flex: 1, fontSize: 13, fontWeight: '700', color: '#0F172A' },
    stockStrip: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
    stockText: { fontSize: 11, color: '#475569' },
    qrBtn: { height: 38, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 4 },
    qrCount: { fontSize: 11, fontWeight: '700', color: '#16A34A' },
    outlineBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#fff' },
    outlineBtnText: { fontSize: 13, fontWeight: '600', color: '#334155' },
    primaryBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
    primaryBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },
    footerRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
    timelineItem: { flexDirection: 'row', gap: 10 },
    timelineTrack: { alignItems: 'center', width: 14 },
    timelineDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
    timelineLine: { flex: 1, width: 2, backgroundColor: '#E2E8F0', marginTop: 4 },
});

export default ProjectBomFormScreen;
