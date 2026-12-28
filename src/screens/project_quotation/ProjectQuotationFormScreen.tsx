import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    View,
    StyleSheet,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    TextInput as RNTextInput,
    Switch,
} from 'react-native';
import { useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Surface } from 'react-native-paper';
import moment from 'moment';
import Toast from 'react-native-toast-message';

import PageContainer from '@components/PageContainer';
import PermissionGuard from '@components/PermissionGuard';
import CustomDropdown from '@components/CustomDropdown';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import BottomModal from '@components/BottomModal';
import AdditionalChargesModal, { AdditionalChargesResult, ChargeLineItem } from '@components/AdditionalChargesModal';
import { AppText as Text } from '@components/AppText';
import { ROUTES } from '@constants/route-constants';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { hasPermission } from '@/src/helpers/permission-helper';
import {
    calculateOrderWithVip,
    resolveVipDiscountOn,
    toCurrency,
} from '@/src/helpers/decimalHelper';
import { Utils } from '@/src/services';
import { currentScreenLangData, userTheme } from '@store';
import { getProjectById } from '@/src/services/projectService';
import {
    approveProjectQuotation,
    createProjectQuotation,
    deleteProjectQuotation,
    getApprovedProjectsForQuotation,
    getProjectQuotationActivityList,
    getProjectQuotationById,
    rejectProjectQuotation,
    sendProjectQuotation,
    updateProjectQuotation,
} from '@/src/services/projectQuotationService';

const SEVERITY_COLORS: Record<number, { bg: string; text: string }> = {
    1: { bg: '#F0F1FA', text: '#66687A' },
    2: { bg: '#E8EAFE', text: '#1630D6' },
    3: { bg: '#FFF4E8', text: '#945900' },
    4: { bg: '#EBFAEE', text: '#0A803D' },
    7: { bg: '#F0F1FA', text: '#3B3E5C' },
    8: { bg: '#FFCDD2', text: '#C62828' },
};

const getActivityBadge = (type: string) => {
    switch (type) {
        case 'Sent':
        case 'Resent':
            return SEVERITY_COLORS[3];
        case 'Approved':
            return SEVERITY_COLORS[4];
        case 'Rejected':
        case 'Deleted':
            return SEVERITY_COLORS[8];
        case 'Updated':
            return SEVERITY_COLORS[7];
        default:
            return SEVERITY_COLORS[1];
    }
};

const resolveSameState = (storeState?: string, shippingState?: string, billingState?: string) => {
    const s = String(storeState || '').trim().toLowerCase();
    const c = String(shippingState || billingState || '').trim().toLowerCase();
    if (!s || !c) return true;
    return s === c;
};

const formatAddr = (a: any) =>
    [a?.street, a?.street_line2, a?.city, a?.state, a?.pincode].filter(Boolean).join(', ');

const formatStoreAddr = (d: any) =>
    [d?.store_line1, d?.store_line2, d?.store_city, d?.store_state, d?.store_zipcode].filter(Boolean).join(', ');

interface ProjectQuotationFormScreenProps {
    isNew?: boolean;
}

const ProjectQuotationFormScreen: React.FC<ProjectQuotationFormScreenProps> = ({ isNew = false }) => {
    const router = useRouter();
    const params = useLocalSearchParams<{ id?: string; mode?: string; project_id?: string }>();
    const id = params?.id ? String(params.id) : '';
    const queryProjectId = params?.project_id ? String(params.project_id) : '';

    const [mode, setMode] = useState<'new' | 'edit' | 'view'>(
        isNew ? 'new' : params?.mode === 'edit' ? 'edit' : 'view'
    );
    const isReadOnly = mode === 'view';

    const t = useSelector(currentScreenLangData('project_quotations'));
    const tSo = useSelector(currentScreenLangData('sales')) as any;
    const c = useSelector(currentScreenLangData('common'));
    const selectedTheme = useSelector(userTheme);

    const [approvedProjects, setApprovedProjects] = useState<any[]>([]);
    const [selectedProject, setSelectedProject] = useState<any>(null);
    const [quotationData, setQuotationData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [projectId, setProjectId] = useState<string>(queryProjectId || '');
    const [quotationDate, setQuotationDate] = useState(moment().format('YYYY-MM-DD'));
    const [validUntil, setValidUntil] = useState('');
    const [remarks, setRemarks] = useState('');

    const [items, setItems] = useState<any[]>([]);
    const [vipType, setVipType] = useState<'percent' | 'fixed'>('percent');
    const [vipOn, setVipOn] = useState<'before_tax' | 'after_tax'>('before_tax');
    const [vipValue, setVipValue] = useState<string>('0');
    const [isRoundOff, setIsRoundOff] = useState<boolean>(true);
    const [charges, setCharges] = useState<ChargeLineItem[]>([]);
    const [chargesModalVisible, setChargesModalVisible] = useState(false);

    const [activityVisible, setActivityVisible] = useState(false);
    const [activityLoading, setActivityLoading] = useState(false);
    const [activityRows, setActivityRows] = useState<any[]>([]);

    const isSameState = useMemo(() => {
        const src = selectedProject || quotationData;
        if (!src) return true;
        return resolveSameState(src.store_state, src.shipping_state, src.state);
    }, [selectedProject, quotationData]);

    const summary = useMemo(() => {
        const totalCharge = charges.reduce((s, ch) => s + Number(ch.amount || 0), 0);
        const totalChargeGst = charges.reduce((s, ch) => s + Number(ch.gst_amount || 0), 0);
        return calculateOrderWithVip({
            items,
            isSameState,
            verySpecialDiscountType: vipType,
            verySpecialDiscountValue: Number(vipValue || 0),
            verySpecialDiscountOn: resolveVipDiscountOn({ very_special_discount_on: vipOn }, 'before_tax'),
            charges,
            totalCharge,
            totalChargeGst,
            isRoundOff: items.length > 0 ? isRoundOff : true,
            decimals: 2,
        });
    }, [items, isSameState, vipType, vipValue, vipOn, charges, isRoundOff]);

    const calculatedItems = summary.items || [];

    const loadApprovedProjects = useCallback(async () => {
        try {
            const res = await getApprovedProjectsForQuotation();
            setApprovedProjects(Array.isArray(res?.data) ? res.data : []);
        } catch {
            setApprovedProjects([]);
        }
    }, []);

    useEffect(() => {
        if (isNew) loadApprovedProjects();
    }, [isNew, loadApprovedProjects]);

    const loadProjectForCreate = useCallback(async (pid: string) => {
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
            if (pr.quotation?.project_quotation_id) {
                Toast.show({ type: 'info', text1: t.quotation_exists || 'Quotation already exists.' });
                router.replace({
                    pathname: ROUTES.MAIN.PROJECT_QUOTATION_FORM as any,
                    params: { id: pr.quotation.project_quotation_id, mode: 'view' },
                });
                return;
            }
            setSelectedProject(pr);
            const mapped = (Array.isArray(pr.items) ? pr.items : []).map((it: any) => {
                const rawPrice = Number(it.selling_price || 0);
                const isInc = Number(it.is_include_gst) === 1;
                return {
                    project_item_id: it.project_item_id,
                    variant_id: it.variant_id,
                    product_variant_name: it.product_variant_name || it.product_name || '-',
                    hsn_code: it.hsn_code || '',
                    uom_id: it.uom_id,
                    uom_code: it.uom_code || '',
                    qty: Number(it.qty || 0),
                    quantity: Number(it.qty || 0),
                    gst_rate: Number(it.gst_rate || 0),
                    selling_price: isInc ? 0 : rawPrice,
                    unit_price: isInc ? 0 : rawPrice,
                    incl_price: isInc ? rawPrice : 0,
                    price_inclusive: isInc ? 1 : 0,
                    discount_type: 'percent',
                    discount_value: 0,
                };
            });
            setItems(mapped);
        } catch (err: any) {
            Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Failed to load project.' });
        } finally {
            setLoading(false);
        }
    }, [router, t]);

    useEffect(() => {
        if (isNew && queryProjectId) {
            setProjectId(queryProjectId);
            loadProjectForCreate(queryProjectId);
        }
    }, [isNew, queryProjectId, loadProjectForCreate]);

    const loadQuotation = useCallback(async () => {
        if (isNew || !id) return;
        setLoading(true);
        try {
            const res = await getProjectQuotationById(id);
            const data = res?.data;
            if (!data) {
                Toast.show({ type: 'error', text1: t.not_found || 'Quotation not found.' });
                router.back();
                return;
            }
            setQuotationData(data);
            setSelectedProject(data);
            setProjectId(data.project_id || '');
            setQuotationDate(data.quotation_date ? moment(data.quotation_date).format('YYYY-MM-DD') : moment().format('YYYY-MM-DD'));
            setValidUntil(data.valid_until ? moment(data.valid_until).format('YYYY-MM-DD') : '');
            setRemarks(data.remarks || '');
            setVipType(data.very_special_discount_type === 'fixed' ? 'fixed' : 'percent');
            setVipOn(data.very_special_discount_on === 'after_tax' ? 'after_tax' : 'before_tax');
            setVipValue(String(Number(data.very_special_discount_value || 0)));
            setIsRoundOff(Boolean(data.is_round_off));
            setCharges(
                (Array.isArray(data.charges) ? data.charges : []).map((ch: any) => ({
                    charge_type_id: ch.charge_type_id,
                    charge_name: ch.charge_name || '',
                    amount: Number(ch.amount || 0),
                    gst_percentage: Number(ch.gst_percentage || 0),
                    gst_amount: Number(ch.gst_amount || 0),
                    total_amount: Number(ch.total_amount || 0),
                    is_gst_applicable: Number(ch.is_gst_applicable ?? 1),
                    account_id: ch.account_id || null,
                    is_gst_overridden: true,
                }))
            );
            setItems(
                (Array.isArray(data.items) ? data.items : []).map((it: any) => ({
                    project_quotation_item_id: it.project_quotation_item_id,
                    project_item_id: it.project_item_id,
                    variant_id: it.variant_id,
                    product_variant_name: it.product_variant_name || it.product_name || '-',
                    hsn_code: it.hsn_code || '',
                    uom_id: it.uom_id,
                    uom_code: it.uom_code || '',
                    qty: Number(it.qty || 0),
                    quantity: Number(it.qty || 0),
                    gst_rate: Number(it.gst_rate || (Number(it.igst_rate || 0) || (Number(it.cgst_rate || 0) + Number(it.sgst_rate || 0)))),
                    selling_price: Number(it.unit_price || 0),
                    unit_price: Number(it.unit_price || 0),
                    incl_price: Number(it.incl_price || 0),
                    price_inclusive: Number(it.price_inclusive || 0),
                    discount_type: it.discount_type || 'percent',
                    discount_value: Number(it.discount_value || 0),
                }))
            );
        } catch (err: any) {
            Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Failed to load quotation.' });
        } finally {
            setLoading(false);
        }
    }, [id, isNew, router, t]);

    useEffect(() => {
        if (!isNew && id) loadQuotation();
    }, [id, isNew, loadQuotation]);

    const updateItemField = (index: number, field: string, rawVal: string | number) => {
        setItems((prev) =>
            prev.map((it, idx) => {
                if (idx !== index) return it;
                const next = { ...it };
                if (field === 'selling_price') {
                    const v = Math.max(0, Number(rawVal || 0));
                    next.selling_price = v;
                    next.unit_price = v;
                    next.price_inclusive = 0;
                } else if (field === 'incl_price') {
                    const v = Math.max(0, Number(rawVal || 0));
                    next.incl_price = v;
                    next.price_inclusive = 1;
                } else if (field === 'discount_type') {
                    next.discount_type = String(rawVal);
                } else if (field === 'discount_value') {
                    next.discount_value = Math.max(0, Number(rawVal || 0));
                }
                return next;
            })
        );
    };

    const hasInvalidPrice = items.some((it) => {
        const entered = it.price_inclusive ? Number(it.incl_price || 0) : Number(it.selling_price || 0);
        return entered <= 0;
    });
    const hasInvalidValidUntil = Boolean(validUntil && quotationDate && validUntil < quotationDate);
    const isSubmitDisabled =
        saving ||
        loading ||
        !projectId ||
        !quotationDate ||
        hasInvalidValidUntil ||
        Boolean(summary.vipError) ||
        items.length === 0 ||
        hasInvalidPrice;

    const handleSubmit = async () => {
        if (isSubmitDisabled) return;
        const payload = {
            project_id: projectId,
            quotation_date: quotationDate,
            valid_until: validUntil || null,
            very_special_discount_type: vipType,
            very_special_discount_on: vipOn,
            very_special_discount_value: Number(vipValue || 0),
            is_round_off: isRoundOff,
            charges: charges
                .filter((ch) => ch && ch.charge_type_id && Number(ch.amount || 0) > 0)
                .map((ch) => ({
                    charge_type_id: ch.charge_type_id,
                    amount: Number(ch.amount || 0),
                    gst_percentage: Number(ch.gst_percentage || 0),
                    is_gst_applicable: ch.is_gst_applicable ? 1 : 0,
                    account_id: ch.account_id || null,
                })),
            remarks: remarks.trim() || null,
            items: calculatedItems.map((it: any) => ({
                project_item_id: it.project_item_id || null,
                variant_id: it.variant_id,
                unit_price: Number(it.selling_price || 0),
                incl_price: Number(it.incl_price || 0),
                price_inclusive: Number(it.price_inclusive || 0),
                discount_type: it.discount_type || 'percent',
                discount_value: Number(it.discount_value || 0),
            })),
        };

        setSaving(true);
        try {
            if (isNew) {
                const res = await createProjectQuotation(payload);
                const newId = res?.data?.project_quotation_id;
                Toast.show({ type: 'success', text1: t.created_success || 'Quotation created.' });
                router.replace({
                    pathname: ROUTES.MAIN.PROJECT_QUOTATION_FORM as any,
                    params: { id: newId, mode: 'view' },
                });
            } else if (id) {
                await updateProjectQuotation(id, payload);
                Toast.show({ type: 'success', text1: t.updated_success || 'Quotation updated.' });
                setMode('view');
                loadQuotation();
            }
        } catch (err: any) {
            Toast.show({ type: 'error', text1: err?.response?.data?.message || 'Failed to save quotation.' });
        } finally {
            setSaving(false);
        }
    };

    const confirmAction = (type: 'delete' | 'send' | 'approve' | 'reject') => {
        if (!id) return;
        const msg =
            type === 'delete'
                ? (t.confirm_delete || 'Delete this quotation?')
                : type === 'send'
                    ? (t.confirm_send || 'Send quotation via Email / WhatsApp?')
                    : type === 'approve'
                        ? (t.confirm_approve || 'Approve this quotation?')
                        : (t.confirm_reject || 'Reject this quotation?');
        Alert.alert(quotationData?.quotation_number || 'Quotation', msg, [
            { text: c?.cancel || 'Cancel', style: 'cancel' },
            {
                text: c?.yes || 'Yes',
                onPress: async () => {
                    try {
                        if (type === 'delete') {
                            await deleteProjectQuotation(id);
                            Toast.show({ type: 'success', text1: t.deleted_success || 'Quotation deleted.' });
                            router.back();
                        } else if (type === 'send') {
                            const res = await sendProjectQuotation(id);
                            Toast.show({
                                type: 'info',
                                text1: t.send_queued || res?.data?.message || 'Message will be sent shortly via Email / WhatsApp.',
                            });
                            loadQuotation();
                        } else if (type === 'approve') {
                            await approveProjectQuotation(id);
                            Toast.show({ type: 'success', text1: t.approved_success || 'Quotation approved.' });
                            loadQuotation();
                        } else {
                            await rejectProjectQuotation(id);
                            Toast.show({ type: 'success', text1: t.rejected_success || 'Quotation rejected.' });
                            loadQuotation();
                        }
                    } catch (err: any) {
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
            const res = await getProjectQuotationActivityList({ project_quotation_id: id, pageSize: 50, pageIndex: 1 });
            setActivityRows(Array.isArray(res?.data?.data) ? res.data.data : []);
        } catch {
            setActivityRows([]);
        } finally {
            setActivityLoading(false);
        }
    };

    const projectOptions = useMemo(() => {
        const list = approvedProjects.map((pr) => ({
            label: `${pr.project_number} - ${pr.customer_name || ''}`,
            value: pr.project_id,
        }));
        if (selectedProject && !list.some((o) => o.value === selectedProject.project_id)) {
            list.unshift({
                label: `${selectedProject.project_number || ''} - ${selectedProject.customer_name || ''}`,
                value: selectedProject.project_id,
            });
        }
        return list;
    }, [approvedProjects, selectedProject]);

    const canEdit = Boolean(quotationData?.config?.edit) && hasPermission(permissionModule.PROJECT_QUOTATIONS, permissionActions.EDIT);
    const canDelete = Boolean(quotationData?.config?.delete) && hasPermission(permissionModule.PROJECT_QUOTATIONS, permissionActions.DELETE);
    const canSend = Boolean(quotationData?.config?.send) && hasPermission(permissionModule.PROJECT_QUOTATIONS, permissionActions.SENT);
    const canApprove = Boolean(quotationData?.config?.approve) && hasPermission(permissionModule.PROJECT_QUOTATIONS, permissionActions.APPROVE);
    const canReject = Boolean(quotationData?.config?.reject) && hasPermission(permissionModule.PROJECT_QUOTATIONS, permissionActions.NOTAPPROVE);

    const sev = Number(quotationData?.config?.severity || 1);
    const badgeColors = SEVERITY_COLORS[sev] || SEVERITY_COLORS[1];
    const infoSrc = selectedProject || quotationData;

    return (
        <PermissionGuard
            resource={permissionModule.PROJECT_QUOTATIONS}
            action={isNew ? permissionActions.ADD : permissionActions.VIEW}
        >
            <PageContainer
                title={isNew ? (t.new_quotation || 'New Quotation') : (quotationData?.quotation_number || t.quotation_details || 'Quotation')}
                scroll={true}
            >
                {loading ? (
                    <View style={styles.centerBox}>
                        <ActivityIndicator size="large" color={selectedTheme.primary} />
                    </View>
                ) : (
                    <View style={styles.pagePad}>
                        {!isNew && quotationData && (
                            <Surface style={styles.card} elevation={1}>
                                <View style={styles.topRow}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                        <Text style={styles.title}>{quotationData.quotation_number}</Text>
                                        <View style={[styles.badge, { backgroundColor: badgeColors.bg }]}>
                                            <Text style={[styles.badgeText, { color: badgeColors.text }]}>{quotationData.status}</Text>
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

                        {/* Header / Info Card */}
                        <Surface style={styles.card} elevation={1}>
                            {isReadOnly ? (
                                <View style={{ gap: 10 }}>
                                    <View style={styles.infoCard}>
                                        <Text style={styles.infoCardTitle}>{t.store || 'Store'}</Text>
                                        <Text style={styles.infoCardBold}>{quotationData?.store_name || 'N/A'}</Text>
                                        <Text style={styles.infoCardText}>{formatStoreAddr(quotationData) || 'N/A'}</Text>
                                    </View>
                                    <View style={styles.infoCard}>
                                        <Text style={styles.infoCardTitle}>{t.bill_to || 'Bill To'}</Text>
                                        <Text style={styles.infoCardBold}>{quotationData?.customer_name || 'N/A'}</Text>
                                        <Text style={styles.infoCardText}>{formatAddr(quotationData) || 'N/A'}</Text>
                                        <Text style={styles.infoCardText}>{t.phone || 'Phone'}: {quotationData?.phone_no || 'N/A'}</Text>
                                        {!!quotationData?.customer_email && <Text style={styles.infoCardText}>{t.email || 'Email'}: {quotationData.customer_email}</Text>}
                                    </View>
                                    <View style={styles.infoCard}>
                                        <Text style={styles.infoCardText}><Text style={styles.roLabel}>{t.project_number || 'Project #'}: </Text>{quotationData?.project_number || '-'}</Text>
                                        <Text style={styles.infoCardText}><Text style={styles.roLabel}>{t.quotation_date || 'Date'}: </Text>{quotationData?.quotation_date ? moment(quotationData.quotation_date).format('DD/MM/YYYY') : '-'}</Text>
                                        <Text style={styles.infoCardText}><Text style={styles.roLabel}>{t.remarks || 'Remarks'}: </Text>{quotationData?.remarks || '-'}</Text>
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
                                                onSelect={(val) => {
                                                    setProjectId(val || '');
                                                    loadProjectForCreate(val || '');
                                                }}
                                                placeholder={t.select_project || 'Select Approved Project'}
                                                disabled={!isNew}
                                                dense
                                                containerStyle={{ marginVertical: 0 }}
                                            />
                                        </View>
                                        {isNew && Boolean(projectId) && (
                                            <TouchableOpacity
                                                style={[styles.iconCircle, { marginTop: 18 }]}
                                                onPress={() => {
                                                    setProjectId('');
                                                    loadProjectForCreate('');
                                                }}
                                            >
                                                <MaterialCommunityIcons name="close" size={18} color="#475569" />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                    {infoSrc && (
                                        <View style={styles.infoCard}>
                                            <Text style={styles.infoCardText}><Text style={styles.roLabel}>{t.store || 'Store'}: </Text>{infoSrc.store_name || '-'}</Text>
                                            <Text style={styles.infoCardText}><Text style={styles.roLabel}>{t.customer || 'Customer'}: </Text>{infoSrc.customer_name || '-'} ({infoSrc.phone_no || '-'})</Text>
                                            {!!infoSrc.gstin && <Text style={styles.infoCardText}><Text style={styles.roLabel}>{t.gstin || 'GSTIN'}: </Text>{infoSrc.gstin}</Text>}
                                        </View>
                                    )}
                                    <SimpliDateTimePicker
                                        label={t.quotation_date || 'Quotation Date'}
                                        required
                                        value={quotationDate}
                                        onChange={setQuotationDate}
                                        dense
                                        containerStyle={{ marginBottom: 0 }}
                                    />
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

                        {/* Items Card */}
                        <Surface style={styles.card} elevation={1}>
                            <Text style={styles.sectionTitle}>
                                {t.quotation_items || 'Quotation Items'} ({calculatedItems.length})
                            </Text>
                            {calculatedItems.length === 0 ? (
                                <Text style={styles.emptyText}>{t.select_project_prompt || 'Select an approved project to auto-fill items.'}</Text>
                            ) : (
                                calculatedItems.map((row: any, idx: number) => (
                                    <View key={row.project_item_id || idx} style={styles.itemBox}>
                                        <Text style={styles.itemName}>{idx + 1}. {row.product_variant_name}</Text>
                                        <Text style={styles.itemSub}>
                                            {t.qty || 'Qty'}: {Utils.QUANTITY_DECIMAL(row.qty || 0)} {row.uom_code || ''} · GST: {row.gst_rate || 0}%
                                        </Text>
                                        {isReadOnly ? (
                                            <View style={{ marginTop: 6, gap: 2 }}>
                                                <Text style={styles.itemSub}>
                                                    Rate: {Utils.RupeesDisplay(row.selling_price || 0)} | Disc: {Utils.RupeesDisplay(row.discount_amt || 0)}
                                                </Text>
                                                <Text style={styles.itemTotal}>
                                                    Total: {Utils.RupeesDisplay(row.total_price || 0)}
                                                </Text>
                                            </View>
                                        ) : (
                                            <View style={{ marginTop: 8, gap: 8 }}>
                                                <View style={styles.twoCol}>
                                                    <View style={{ flex: 1 }}>
                                                        <Text style={styles.fieldLabel}>{tSo?.price_excl_gst || 'Price (Excl. GST)'}</Text>
                                                        <RNTextInput
                                                            keyboardType="decimal-pad"
                                                            value={String(row.selling_price ?? '')}
                                                            onChangeText={(val) => updateItemField(idx, 'selling_price', val)}
                                                            style={[styles.textInput, Number(row.selling_price || 0) <= 0 && { borderColor: '#EF4444' }]}
                                                        />
                                                    </View>
                                                    <View style={{ flex: 1 }}>
                                                        <Text style={styles.fieldLabel}>{tSo?.price_incl_gst || 'Price (Incl. GST)'}</Text>
                                                        <RNTextInput
                                                            keyboardType="decimal-pad"
                                                            value={String(row.incl_price ?? '')}
                                                            onChangeText={(val) => updateItemField(idx, 'incl_price', val)}
                                                            style={styles.textInput}
                                                        />
                                                    </View>
                                                </View>
                                                <View style={styles.twoCol}>
                                                    <View style={{ flex: 1 }}>
                                                        <Text style={styles.fieldLabel}>{tSo?.discount || 'Discount'}</Text>
                                                        <RNTextInput
                                                            keyboardType="decimal-pad"
                                                            value={String(row.discount_value ?? '0')}
                                                            onChangeText={(val) => updateItemField(idx, 'discount_value', val)}
                                                            style={styles.textInput}
                                                        />
                                                    </View>
                                                    <View style={{ width: 90 }}>
                                                        <Text style={styles.fieldLabel}>Type</Text>
                                                        <CustomDropdown
                                                            options={[{ label: '%', value: 'percent' }, { label: '₹', value: 'fixed' }]}
                                                            value={row.discount_type || 'percent'}
                                                            onSelect={(val) => updateItemField(idx, 'discount_type', val)}
                                                            dense
                                                            containerStyle={{ marginVertical: 0 }}
                                                        />
                                                    </View>
                                                </View>
                                                <View style={styles.metaLine}>
                                                    <Text style={styles.itemSub}>Taxable: {Utils.RupeesDisplay(row.taxable_amt || 0)}</Text>
                                                    <Text style={styles.itemTotal}>{Utils.RupeesDisplay(row.total_price || 0)}</Text>
                                                </View>
                                            </View>
                                        )}
                                    </View>
                                ))
                            )}
                        </Surface>

                        {/* Controls Card (Create / Edit only) */}
                        {!isReadOnly && items.length > 0 && (
                            <Surface style={styles.card} elevation={1}>
                                <Text style={styles.sectionTitle}>{tSo?.discounts_and_charges || 'Discounts & Charges'}</Text>
                                <View style={styles.twoCol}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.fieldLabel}>{tSo?.vip_discount || 'VIP Discount'}</Text>
                                        <RNTextInput
                                            keyboardType="decimal-pad"
                                            value={vipValue}
                                            onChangeText={setVipValue}
                                            style={styles.textInput}
                                        />
                                    </View>
                                    <View style={{ width: 90 }}>
                                        <Text style={styles.fieldLabel}>Type</Text>
                                        <CustomDropdown
                                            options={[{ label: '%', value: 'percent' }, { label: '₹', value: 'fixed' }]}
                                            value={vipType}
                                            onSelect={(v) => setVipType(v === 'fixed' ? 'fixed' : 'percent')}
                                            dense
                                            containerStyle={{ marginVertical: 0 }}
                                        />
                                    </View>
                                </View>
                                <View style={[styles.switchRow, { marginTop: 10 }]}>
                                    <Text style={styles.fieldLabel}>{tSo?.vip_before_tax || 'VIP Before Tax'}</Text>
                                    <Switch
                                        value={vipOn === 'before_tax'}
                                        onValueChange={(v) => setVipOn(v ? 'before_tax' : 'after_tax')}
                                    />
                                </View>
                                <View style={styles.switchRow}>
                                    <Text style={styles.fieldLabel}>{tSo?.round_off || 'Round Off'}</Text>
                                    <Switch value={isRoundOff} onValueChange={setIsRoundOff} />
                                </View>
                                <TouchableOpacity
                                    style={[styles.outlineBtn, { marginTop: 8, alignItems: 'center' }]}
                                    onPress={() => setChargesModalVisible(true)}
                                >
                                    <Text style={styles.outlineBtnText}>
                                        {tSo?.additional_charges || 'Additional Charges'} ({charges.length})
                                    </Text>
                                </TouchableOpacity>
                            </Surface>
                        )}

                        {/* Summary Card */}
                        {items.length > 0 && (
                            <Surface style={styles.card} elevation={1}>
                                <Text style={styles.sectionTitle}>{t.quotation_summary || 'Quotation Summary'}</Text>
                                <View style={{ gap: 4 }}>
                                    <View style={styles.sumRow}><Text style={styles.sumLabel}>Sub Total</Text><Text style={styles.sumVal}>{Utils.RupeesDisplay(summary.total || 0)}</Text></View>
                                    <View style={styles.sumRow}><Text style={styles.sumLabel}>Discount</Text><Text style={styles.sumVal}>-{Utils.RupeesDisplay(summary.total_discount_amt || 0)}</Text></View>
                                    {vipOn === 'before_tax' && (
                                        <View style={styles.sumRow}><Text style={styles.sumLabel}>VIP Discount (Before Tax)</Text><Text style={styles.sumVal}>-{Utils.RupeesDisplay(summary.very_special_discount_amt || 0)}</Text></View>
                                    )}
                                    <View style={styles.sumRow}><Text style={styles.sumLabel}>Taxable Amt</Text><Text style={styles.sumVal}>{Utils.RupeesDisplay(summary.total_taxable_amt || 0)}</Text></View>
                                    {isSameState ? (
                                        <>
                                            <View style={styles.sumRow}><Text style={styles.sumLabel}>CGST</Text><Text style={styles.sumVal}>{Utils.RupeesDisplay(summary.cgst || 0)}</Text></View>
                                            <View style={styles.sumRow}><Text style={styles.sumLabel}>SGST</Text><Text style={styles.sumVal}>{Utils.RupeesDisplay(summary.sgst || 0)}</Text></View>
                                        </>
                                    ) : (
                                        <View style={styles.sumRow}><Text style={styles.sumLabel}>IGST</Text><Text style={styles.sumVal}>{Utils.RupeesDisplay(summary.igst || 0)}</Text></View>
                                    )}
                                    {vipOn === 'after_tax' && (
                                        <View style={styles.sumRow}><Text style={styles.sumLabel}>VIP Discount (After Tax)</Text><Text style={styles.sumVal}>-{Utils.RupeesDisplay(summary.very_special_discount_amt || 0)}</Text></View>
                                    )}
                                    {Number(summary.totalChargeGross || 0) > 0 && (
                                        <View style={styles.sumRow}><Text style={styles.sumLabel}>Additional Charges</Text><Text style={styles.sumVal}>{Utils.RupeesDisplay(summary.totalChargeGross || 0)}</Text></View>
                                    )}
                                    <View style={styles.sumRow}><Text style={styles.sumLabel}>Round Off</Text><Text style={styles.sumVal}>{Utils.RupeesDisplay(summary.round_off || 0)}</Text></View>
                                    <View style={[styles.sumRow, { borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 6, marginTop: 4 }]}>
                                        <Text style={{ fontSize: 15, fontWeight: '800', color: '#0F172A' }}>Net Payable</Text>
                                        <Text style={{ fontSize: 15, fontWeight: '800', color: '#0F172A' }}>{Utils.RupeesDisplay(summary.discountedAmount || 0)}</Text>
                                    </View>
                                </View>
                            </Surface>
                        )}

                        {/* View Footer Actions */}
                        {isReadOnly && (canSend || canReject || canApprove || Number(quotationData?.quotation_status_id) === 3) && (
                            <View style={styles.footerRow}>
                                {canSend && (
                                    <TouchableOpacity style={[styles.outlineBtn, { flex: 1, alignItems: 'center' }]} onPress={() => confirmAction('send')}>
                                        <Text style={styles.outlineBtnText}>{Number(quotationData?.quotation_status_id) === 2 ? (t.resend || 'Resend') : (t.send || 'Send')}</Text>
                                    </TouchableOpacity>
                                )}
                                {canReject && (
                                    <TouchableOpacity style={[styles.outlineBtn, { flex: 1, alignItems: 'center' }]} onPress={() => confirmAction('reject')}>
                                        <Text style={styles.outlineBtnText}>{t.reject || 'Reject'}</Text>
                                    </TouchableOpacity>
                                )}
                                {canApprove && (
                                    <TouchableOpacity style={[styles.primaryBtn, { flex: 1, alignItems: 'center', backgroundColor: selectedTheme.primary }]} onPress={() => confirmAction('approve')}>
                                        <Text style={styles.primaryBtnText}>{t.approve || 'Approve'}</Text>
                                    </TouchableOpacity>
                                )}
                                {Number(quotationData?.quotation_status_id) === 3 && quotationData?.bom?.bom_id &&
                                    hasPermission(permissionModule.PROJECT_BOM, permissionActions.VIEW) && (
                                    <TouchableOpacity
                                        style={[styles.primaryBtn, { flex: 1, alignItems: 'center', backgroundColor: selectedTheme.primary }]}
                                        onPress={() => router.push({ pathname: ROUTES.MAIN.PROJECT_BOM_FORM as any, params: { id: quotationData.bom.bom_id, mode: 'view' } })}
                                    >
                                        <Text style={styles.primaryBtnText}>{t.view_bom || 'View BOM'}</Text>
                                    </TouchableOpacity>
                                )}
                                {Number(quotationData?.quotation_status_id) === 3 && !quotationData?.bom?.bom_id &&
                                    hasPermission(permissionModule.PROJECT_BOM, permissionActions.ADD) && (
                                    <TouchableOpacity
                                        style={[styles.primaryBtn, { flex: 1, alignItems: 'center', backgroundColor: selectedTheme.primary }]}
                                        onPress={() => router.push({ pathname: ROUTES.MAIN.NEW_PROJECT_BOM as any, params: { project_id: quotationData.project_id } })}
                                    >
                                        <Text style={styles.primaryBtnText}>{t.create_bom || 'Create BOM'}</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        )}

                        {/* Submit Footer */}
                        {!isReadOnly && (
                            <View style={styles.footerRow}>
                                <TouchableOpacity style={[styles.outlineBtn, { flex: 1, alignItems: 'center' }]} onPress={() => router.back()} disabled={saving}>
                                    <Text style={styles.outlineBtnText}>{c?.cancel || 'Cancel'}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[
                                        styles.primaryBtn,
                                        { flex: 1, alignItems: 'center', backgroundColor: selectedTheme.primary },
                                        isSubmitDisabled && { opacity: 0.5 },
                                    ]}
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
                )}

                <AdditionalChargesModal
                    visible={chargesModalVisible}
                    onHide={() => setChargesModalVisible(false)}
                    value={charges}
                    onChange={(res: AdditionalChargesResult) => setCharges(res.charges || [])}
                    module="SO"
                    cartItems={calculatedItems}
                />

                <BottomModal
                    visible={activityVisible}
                    onHide={() => setActivityVisible(false)}
                    title={t.activity || 'Activity'}
                    showFooter={false}
                >
                    {activityLoading ? (
                        <ActivityIndicator size="small" color={selectedTheme.primary} style={{ marginVertical: 20 }} />
                    ) : activityRows.length === 0 ? (
                        <Text style={styles.emptyText}>{t.no_activity || 'No activity recorded yet.'}</Text>
                    ) : (
                        <View style={{ paddingBottom: 16 }}>
                            {activityRows.map((act, idx) => {
                                const b = getActivityBadge(act.type);
                                return (
                                    <View key={act.pq_activity_id || idx} style={styles.timelineItem}>
                                        <View style={styles.timelineTrack}>
                                            <View style={[styles.timelineDot, { backgroundColor: selectedTheme.primary }]} />
                                            {idx < activityRows.length - 1 && <View style={styles.timelineLine} />}
                                        </View>
                                        <View style={{ flex: 1, paddingBottom: 14 }}>
                                            <View style={styles.topRow}>
                                                <View style={[styles.badge, { backgroundColor: b.bg }]}>
                                                    <Text style={[styles.badgeText, { color: b.text }]}>{act.type}</Text>
                                                </View>
                                                <Text style={{ fontSize: 11, color: '#64748B' }}>
                                                    {act.created_on ? moment(act.created_on).format('DD-MM-YYYY HH:mm') : ''}
                                                </Text>
                                            </View>
                                            <Text style={{ fontSize: 12, color: '#334155', marginTop: 6 }}>{act.value}</Text>
                                            {!!(act.created_name || '').trim() && (
                                                <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
                                                    By {act.created_name.trim()}
                                                </Text>
                                            )}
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
    iconCircle: {
        width: 34,
        height: 34,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        backgroundColor: '#F8FAFC',
        alignItems: 'center',
        justifyContent: 'center',
    },
    infoCard: {
        backgroundColor: '#F8FAFC',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        padding: 10,
        gap: 3,
    },
    infoCardTitle: { fontSize: 11, fontWeight: '700', color: '#64748B', textTransform: 'uppercase' },
    infoCardBold: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
    infoCardText: { fontSize: 12, color: '#334155' },
    roLabel: { fontWeight: '700', color: '#0F172A' },
    fieldLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 4 },
    textInput: {
        height: 38,
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 8,
        paddingHorizontal: 10,
        fontSize: 13,
        color: '#0F172A',
        backgroundColor: '#fff',
    },
    twoCol: { flexDirection: 'row', gap: 8 },
    sectionTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A', marginBottom: 10 },
    emptyText: { textAlign: 'center', color: '#94A3B8', fontSize: 13, paddingVertical: 14 },
    itemBox: {
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 8,
        padding: 10,
        marginBottom: 8,
        backgroundColor: '#F8FAFC',
    },
    itemName: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
    itemSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
    itemTotal: { fontSize: 13, fontWeight: '800', color: '#0F172A' },
    metaLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 2 },
    sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    sumLabel: { fontSize: 13, color: '#475569' },
    sumVal: { fontSize: 13, fontWeight: '600', color: '#0F172A' },
    outlineBtn: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#CBD5E1',
        backgroundColor: '#fff',
    },
    outlineBtnText: { fontSize: 13, fontWeight: '600', color: '#334155' },
    primaryBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
    primaryBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },
    footerRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
    timelineItem: { flexDirection: 'row', gap: 10 },
    timelineTrack: { alignItems: 'center', width: 14 },
    timelineDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
    timelineLine: { flex: 1, width: 2, backgroundColor: '#E2E8F0', marginTop: 4 },
});

export default ProjectQuotationFormScreen;
