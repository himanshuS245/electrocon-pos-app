import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    View,
    StyleSheet,
    TouchableOpacity,
    TextInput as RNTextInput,
    FlatList,
    ActivityIndicator,
} from 'react-native';
import { useSelector } from 'react-redux';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import BottomModal from './BottomModal';
import { AppText as Text } from './AppText';
import { currentScreenLangData, userTheme } from '@/src/store';
import {
    getReturnableSerialCodes,
    syncPoReturnItemSerialCodes,
    syncSoReturnItemSerialCodes,
} from '@/src/services/serialCodeService';

export interface ReturnSerialCodeEntry {
    serial_code_id?: string | null;
    code: string;
    status?: string;
}

interface ReturnSerialCodeModalProps {
    visible: boolean;
    onHide: () => void;
    type: 'so_return' | 'po_return';
    productName?: string;
    qty: number;
    dcItemId?: string | null;
    grnItemId?: string | null;
    returnItemId?: string | null;
    initialCodes?: (ReturnSerialCodeEntry | string)[];
    initialRemovedCodes?: string[];
    apiMode?: boolean;
    canEdit?: boolean;
    onSaveLocal?: (payload: { codes: string[]; removedCodes: string[] }) => void;
    onSavedApi?: (data: any) => void;
}

const isIntegerQty = (qty: number) => {
    const num = Number(qty);
    if (!Number.isFinite(num) || num <= 0) return false;
    return Math.abs(num - Math.round(num)) < 1e-9;
};

const getCodeText = (entry: any): string => {
    if (entry && typeof entry === 'object') return String(entry.code || '').trim();
    return String(entry || '').trim();
};

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
    PENDING_APPROVAL: { bg: '#FEF3C7', text: '#B45309' },
    IN_STOCK: { bg: '#DCFCE7', text: '#15803D' },
    RESERVED: { bg: '#FEF3C7', text: '#B45309' },
    SOLD: { bg: '#FEE2E2', text: '#B91C1C' },
    RETURNED: { bg: '#FEF3C7', text: '#B45309' },
    DAMAGED: { bg: '#FEE2E2', text: '#B91C1C' },
};

const ReturnSerialCodeModal: React.FC<ReturnSerialCodeModalProps> = ({
    visible,
    onHide,
    type,
    productName = '',
    qty = 0,
    dcItemId = null,
    grnItemId = null,
    returnItemId = null,
    initialCodes = [],
    initialRemovedCodes = [],
    apiMode = false,
    canEdit = true,
    onSaveLocal,
    onSavedApi,
}) => {
    const t = useSelector(currentScreenLangData('serial_code'));
    const c = useSelector(currentScreenLangData('common'));
    const selectedTheme = useSelector(userTheme);

    const inputRef = useRef<RNTextInput>(null);
    const [scanValue, setScanValue] = useState('');
    const [availSearch, setAvailSearch] = useState('');
    const [tab, setTab] = useState<'selected' | 'returnable'>('selected');
    const [codes, setCodes] = useState<ReturnSerialCodeEntry[]>([]);
    const [removedCodes, setRemovedCodes] = useState<string[]>([]);
    const [returnableCodes, setReturnableCodes] = useState<any[]>([]);
    const [loadingAvail, setLoadingAvail] = useState(false);
    const [saving, setSaving] = useState(false);
    const [inlineError, setInlineError] = useState('');

    const decimalDisabled = !isIntegerQty(qty);
    const maxQty = decimalDisabled ? 0 : Math.round(Number(qty));
    const isLimitReached = !decimalDisabled && codes.length >= maxQty;
    const sourceId = type === 'po_return' ? grnItemId : dcItemId;

    const loadReturnable = async () => {
        if (!canEdit || !sourceId) {
            setReturnableCodes([]);
            return;
        }
        setLoadingAvail(true);
        try {
            const res = await getReturnableSerialCodes(
                type === 'po_return'
                    ? { type: 'po_return', grn_item_id: grnItemId }
                    : { type: 'so_return', dc_item_id: dcItemId }
            );
            const rows = Array.isArray(res?.data?.rows)
                ? res.data.rows
                : (Array.isArray(res?.data) ? res.data : []);
            setReturnableCodes(rows);
        } catch {
            setReturnableCodes([]);
        } finally {
            setLoadingAvail(false);
        }
    };

    useEffect(() => {
        if (!visible) return;
        const normalized: ReturnSerialCodeEntry[] = (Array.isArray(initialCodes) ? initialCodes : [])
            .map((entry) => {
                if (entry && typeof entry === 'object') {
                    return {
                        serial_code_id: entry.serial_code_id || null,
                        code: getCodeText(entry),
                        status: entry.status || (type === 'po_return' ? 'IN_STOCK' : 'SOLD'),
                    };
                }
                return {
                    serial_code_id: null,
                    code: getCodeText(entry),
                    status: type === 'po_return' ? 'IN_STOCK' : 'SOLD',
                };
            })
            .filter((entry) => entry.code.length > 0);

        setCodes(normalized);
        setRemovedCodes(Array.isArray(initialRemovedCodes) ? [...initialRemovedCodes] : []);
        setScanValue('');
        setAvailSearch('');
        setInlineError('');
        setTab('selected');

        if (canEdit) {
            loadReturnable();
        }
    }, [visible, returnItemId, dcItemId, grnItemId, type]);

    const getStatusLabel = (status?: string) => {
        switch (status) {
            case 'PENDING_APPROVAL': return t.status_pending_approval || 'Pending';
            case 'IN_STOCK': return t.status_in_stock || 'In Stock';
            case 'RESERVED': return t.status_reserved || 'Reserved';
            case 'SOLD': return t.status_sold || 'Sold';
            case 'RETURNED': return t.status_returned || 'Returned';
            case 'DAMAGED': return t.status_damaged || 'Damaged';
            default: return status || '';
        }
    };

    const appendCode = (rawCode: string) => {
        if (!canEdit || decimalDisabled || isLimitReached) return;
        const trimmed = String(rawCode || '').trim();
        if (!trimmed) {
            setInlineError(t.empty_code || 'Please enter or scan a code.');
            return;
        }
        const dup = codes.some((e) => e.code.toLowerCase() === trimmed.toLowerCase());
        if (dup) {
            setInlineError(t.duplicate_in_list || 'This code is already selected.');
            setScanValue('');
            return;
        }
        const match = returnableCodes.find(
            (r) => String(r.code || '').trim().toLowerCase() === trimmed.toLowerCase()
        );
        if (!match) {
            setInlineError(
                type === 'po_return'
                    ? (t.invalid_po_return_code || 'Code is not an IN_STOCK unit from this GRN item.')
                    : (t.invalid_so_return_code || 'Code is not a SOLD unit from this DC item.')
            );
            return;
        }
        setCodes((prev) => [
            ...prev,
            {
                serial_code_id: match.serial_code_id || null,
                code: getCodeText(match.code),
                status: match.status || (type === 'po_return' ? 'IN_STOCK' : 'SOLD'),
            },
        ]);
        setRemovedCodes((prev) =>
            prev.filter((rc) => String(rc).trim().toLowerCase() !== trimmed.toLowerCase())
        );
        setScanValue('');
        setInlineError('');
    };

    const handleRemove = (entry: ReturnSerialCodeEntry, idx: number) => {
        if (!canEdit) return;
        setCodes((prev) => prev.filter((_, i) => i !== idx));
        setRemovedCodes((prev) => {
            if (prev.some((rc) => rc.toLowerCase() === entry.code.toLowerCase())) return prev;
            return [...prev, entry.code];
        });
        setInlineError('');
    };

    const handleSave = async () => {
        if (!canEdit) {
            onHide();
            return;
        }
        const codeStrings = codes.map((e) => e.code);
        if (!apiMode) {
            onSaveLocal?.({ codes: codeStrings, removedCodes });
            onHide();
            return;
        }
        if (!returnItemId) {
            Toast.show({ type: 'error', text1: t.save_failed || 'Missing return item ID.' });
            return;
        }
        setSaving(true);
        try {
            const res = type === 'po_return'
                ? await syncPoReturnItemSerialCodes({
                    po_return_item_id: returnItemId,
                    codes: codeStrings,
                    removed_codes: removedCodes,
                })
                : await syncSoReturnItemSerialCodes({
                    so_return_item_id: returnItemId,
                    codes: codeStrings,
                    removed_codes: removedCodes,
                });
            if (res?.success || res?.statusCode === 200) {
                Toast.show({ type: 'success', text1: t.save_success || 'Serial codes saved.' });
                onSavedApi?.(res?.data || []);
                onHide();
            } else {
                Toast.show({ type: 'error', text1: res?.message || t.save_failed || 'Failed to save serial codes.' });
            }
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.response?.data?.error || err?.message || t.save_failed || 'Failed to save serial codes.';
            Toast.show({ type: 'error', text1: msg });
        } finally {
            setSaving(false);
        }
    };

    const selectedSet = useMemo(() => new Set(codes.map((e) => e.code.toLowerCase())), [codes]);
    const filteredReturnable = useMemo(() => {
        const q = availSearch.trim().toLowerCase();
        return returnableCodes.filter((r) => {
            const txt = String(r.code || '').trim().toLowerCase();
            if (selectedSet.has(txt)) return false;
            return !q || txt.includes(q);
        });
    }, [returnableCodes, selectedSet, availSearch]);

    const badgeBg = decimalDisabled
        ? '#64748B'
        : isLimitReached && maxQty > 0
            ? '#16A34A'
            : codes.length > 0
                ? '#0284C7'
                : '#64748B';

    const title = type === 'po_return'
        ? (t.return_codes_po_title || 'Return Serial Codes (PO Return)')
        : (t.return_codes_so_title || 'Return Serial Codes (SO Return)');

    return (
        <BottomModal visible={visible} onHide={onHide} title={title} showFooter={false} scrollEnabled={false}>
            <View style={styles.container}>
                {/* Summary Banner */}
                <View style={styles.summaryBanner}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={styles.productName} numberOfLines={1}>{productName || '-'}</Text>
                        <Text style={styles.hintText}>
                            {!canEdit
                                ? (t.return_readonly_hint || 'Approved return codes (read-only)')
                                : decimalDisabled
                                    ? (t.decimal_qty_disabled || 'Scanning is disabled for decimal quantities.')
                                    : `${t.qty_limit_hint || 'Max allowed:'} ${maxQty}`}
                        </Text>
                    </View>
                    <View style={[styles.countBadge, { backgroundColor: badgeBg }]}>
                        <Text style={styles.countBadgeText}>
                            {codes.length} / {decimalDisabled ? '-' : maxQty}
                        </Text>
                    </View>
                </View>

                {/* Scan Input */}
                {canEdit && (
                    <View style={styles.inputSection}>
                        <View style={styles.inputRow}>
                            <RNTextInput
                                ref={inputRef}
                                value={scanValue}
                                onChangeText={(val) => {
                                    setScanValue(val);
                                    if (inlineError) setInlineError('');
                                }}
                                onSubmitEditing={() => appendCode(scanValue)}
                                returnKeyType="done"
                                editable={!decimalDisabled && !isLimitReached && !loadingAvail}
                                placeholder={
                                    decimalDisabled
                                        ? (t.decimal_qty_disabled || 'Disabled for decimal qty')
                                        : isLimitReached
                                            ? (t.all_codes_scanned || 'All codes scanned')
                                            : (t.scan_input_placeholder || 'Scan or enter code')
                                }
                                placeholderTextColor="#94A3B8"
                                style={[
                                    styles.textInput,
                                    (decimalDisabled || isLimitReached) && { backgroundColor: '#F1F5F9', color: '#94A3B8' },
                                ]}
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                            <TouchableOpacity
                                onPress={() => appendCode(scanValue)}
                                disabled={decimalDisabled || isLimitReached || !scanValue.trim()}
                                style={[
                                    styles.addBtn,
                                    { backgroundColor: (decimalDisabled || isLimitReached || !scanValue.trim()) ? '#CBD5E1' : selectedTheme.primary },
                                ]}
                            >
                                <MaterialCommunityIcons name="plus" size={20} color="#fff" />
                            </TouchableOpacity>
                        </View>
                        {!!inlineError && <Text style={styles.errorText}>{inlineError}</Text>}
                    </View>
                )}

                {/* Tabs */}
                {canEdit && (
                    <View style={styles.tabRow}>
                        <TouchableOpacity
                            style={[styles.tabBtn, tab === 'selected' && { borderBottomColor: selectedTheme.primary, borderBottomWidth: 2 }]}
                            onPress={() => setTab('selected')}
                        >
                            <Text style={[styles.tabText, tab === 'selected' && { color: selectedTheme.primary, fontWeight: '700' }]}>
                                {t.selected_codes || 'Selected'} ({codes.length})
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.tabBtn, tab === 'returnable' && { borderBottomColor: selectedTheme.primary, borderBottomWidth: 2 }]}
                            onPress={() => setTab('returnable')}
                        >
                            <Text style={[styles.tabText, tab === 'returnable' && { color: selectedTheme.primary, fontWeight: '700' }]}>
                                {t.available_codes || 'Returnable'} ({filteredReturnable.length})
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* List Content */}
                {tab === 'selected' || !canEdit ? (
                    <FlatList
                        data={codes}
                        keyExtractor={(item, idx) => item.serial_code_id || `${item.code}_${idx}`}
                        style={styles.list}
                        ListEmptyComponent={
                            <View style={styles.emptyBox}>
                                <Text style={styles.emptyText}>{t.no_codes_scanned || 'No codes selected yet.'}</Text>
                            </View>
                        }
                        renderItem={({ item, index }) => {
                            const statusStyle = STATUS_COLORS[item.status || ''] || { bg: '#E2E8F0', text: '#334155' };
                            return (
                                <View style={styles.codeRow}>
                                    <Text style={styles.rowIndex}>{index + 1}</Text>
                                    <Text style={styles.codeText}>{item.code}</Text>
                                    <View style={[styles.statusChip, { backgroundColor: statusStyle.bg }]}>
                                        <Text style={[styles.statusChipText, { color: statusStyle.text }]}>
                                            {getStatusLabel(item.status)}
                                        </Text>
                                    </View>
                                    {canEdit && (
                                        <TouchableOpacity onPress={() => handleRemove(item, index)} style={styles.deleteBtn}>
                                            <MaterialCommunityIcons name="delete-outline" size={20} color="#EF4444" />
                                        </TouchableOpacity>
                                    )}
                                </View>
                            );
                        }}
                    />
                ) : (
                    <View style={{ flex: 1 }}>
                        <RNTextInput
                            value={availSearch}
                            onChangeText={setAvailSearch}
                            placeholder={t.search_code_placeholder || 'Search returnable codes...'}
                            placeholderTextColor="#94A3B8"
                            style={[styles.textInput, { marginBottom: 8 }]}
                            autoCapitalize="none"
                            autoCorrect={false}
                        />
                        {loadingAvail ? (
                            <ActivityIndicator size="small" color={selectedTheme.primary} style={{ marginTop: 16 }} />
                        ) : (
                            <FlatList
                                data={filteredReturnable}
                                keyExtractor={(item) => String(item.serial_code_id)}
                                style={styles.list}
                                ListEmptyComponent={
                                    <View style={styles.emptyBox}>
                                        <Text style={styles.emptyText}>{t.no_returnable_codes || 'No returnable codes found.'}</Text>
                                    </View>
                                }
                                renderItem={({ item }) => (
                                    <TouchableOpacity
                                        style={styles.availRow}
                                        disabled={decimalDisabled || isLimitReached}
                                        onPress={() => appendCode(item.code)}
                                    >
                                        <Text style={styles.codeText}>{item.code}</Text>
                                        <MaterialCommunityIcons
                                            name="plus-circle-outline"
                                            size={22}
                                            color={(decimalDisabled || isLimitReached) ? '#CBD5E1' : '#16A34A'}
                                        />
                                    </TouchableOpacity>
                                )}
                            />
                        )}
                    </View>
                )}

                {/* Footer Buttons */}
                <View style={styles.footer}>
                    <TouchableOpacity style={styles.cancelBtn} onPress={onHide} disabled={saving}>
                        <Text style={styles.cancelBtnText}>{c.cancel || 'Cancel'}</Text>
                    </TouchableOpacity>
                    {canEdit && (
                        <TouchableOpacity
                            style={[
                                styles.saveBtn,
                                { backgroundColor: decimalDisabled ? '#CBD5E1' : selectedTheme.primary },
                            ]}
                            onPress={handleSave}
                            disabled={saving || decimalDisabled}
                        >
                            {saving ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <Text style={styles.saveBtnText}>{apiMode ? (c.save || 'Save') : (t.apply_codes || 'Apply')}</Text>
                            )}
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, minHeight: 340, maxHeight: 540, paddingTop: 4 },
    summaryBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 10,
        padding: 10,
        marginBottom: 10,
    },
    productName: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
    hintText: { fontSize: 11, color: '#64748B', marginTop: 2 },
    countBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
    countBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
    inputSection: { marginBottom: 8 },
    inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    textInput: {
        flex: 1,
        height: 42,
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 8,
        paddingHorizontal: 12,
        fontSize: 14,
        color: '#0F172A',
        backgroundColor: '#fff',
    },
    addBtn: { width: 42, height: 42, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    errorText: { color: '#EF4444', fontSize: 11, marginTop: 4 },
    tabRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#E2E8F0', marginBottom: 8 },
    tabBtn: { flex: 1, paddingVertical: 8, alignItems: 'center' },
    tabText: { fontSize: 13, color: '#64748B', fontWeight: '600' },
    list: { flex: 1, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, backgroundColor: '#fff' },
    emptyBox: { padding: 24, alignItems: 'center' },
    emptyText: { color: '#94A3B8', fontSize: 13 },
    codeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
        gap: 8,
    },
    availRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    rowIndex: { width: 22, fontSize: 12, color: '#94A3B8' },
    codeText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#0F172A' },
    statusChip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
    statusChipText: { fontSize: 10, fontWeight: '700' },
    deleteBtn: { padding: 4 },
    footer: { flexDirection: 'row', gap: 10, marginTop: 12 },
    cancelBtn: {
        flex: 1,
        height: 42,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#CBD5E1',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fff',
    },
    cancelBtnText: { fontSize: 14, fontWeight: '600', color: '#334155' },
    saveBtn: { flex: 1, height: 42, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    saveBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});

export default ReturnSerialCodeModal;
