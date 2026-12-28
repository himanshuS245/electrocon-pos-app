import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    View,
    StyleSheet,
    TouchableOpacity,
    TextInput as RNTextInput,
    FlatList,
    ScrollView,
    ActivityIndicator,
} from 'react-native';
import { useSelector } from 'react-redux';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import BottomModal from './BottomModal';
import { AppText as Text } from './AppText';
import { currentScreenLangData, userTheme } from '@/src/store';
import {
    getAvailableSerialCodes,
    syncDcItemSerialCodes,
    syncSoItemSerialCodes,
    validateSaleSerialCode,
} from '@/src/services/serialCodeService';

export interface SaleSerialCodeEntry {
    serial_code_id?: string | null;
    code: string;
    status?: string;
    so_item_id?: string | null;
    dc_item_id?: string | null;
}

interface SaleSerialCodeScannerModalProps {
    visible: boolean;
    onHide: () => void;
    productName?: string;
    qty: number;
    mode?: 'so' | 'direct_so' | 'global_so' | 'dc' | 'bom';
    storeId?: string | null;
    storeStockId?: string | null;
    variantId?: string | null;
    soItemId?: string | null;
    dcItemId?: string | null;
    draftId?: string | null;
    bomItemId?: string | null;
    initialCodes?: (SaleSerialCodeEntry | string)[];
    initialRemovedCodes?: string[];
    apiMode?: boolean;
    canEdit?: boolean;
    onSaveLocal?: (payload: { codes: SaleSerialCodeEntry[]; removedCodes: string[] }) => void;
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
    NEW: { bg: '#DBEAFE', text: '#1D4ED8' },
    PENDING_APPROVAL: { bg: '#FEF3C7', text: '#B45309' },
    IN_STOCK: { bg: '#DCFCE7', text: '#15803D' },
    RESERVED: { bg: '#FEF3C7', text: '#B45309' },
    SOLD: { bg: '#FEE2E2', text: '#B91C1C' },
    RETURNED: { bg: '#FEF3C7', text: '#B45309' },
    DAMAGED: { bg: '#FEE2E2', text: '#B91C1C' },
};

const SaleSerialCodeScannerModal: React.FC<SaleSerialCodeScannerModalProps> = ({
    visible,
    onHide,
    productName = '',
    qty = 0,
    mode = 'so',
    storeId = null,
    storeStockId = null,
    variantId = null,
    soItemId = null,
    dcItemId = null,
    draftId = null,
    bomItemId = null,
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
    const [tab, setTab] = useState<'selected' | 'available'>('selected');
    const [codes, setCodes] = useState<SaleSerialCodeEntry[]>([]);
    const [removedCodes, setRemovedCodes] = useState<string[]>([]);
    const [availableReserved, setAvailableReserved] = useState<any[]>([]);
    const [availableInStock, setAvailableInStock] = useState<any[]>([]);
    const [loadingAvail, setLoadingAvail] = useState(false);
    const [adding, setAdding] = useState(false);
    const [saving, setSaving] = useState(false);
    const [inlineError, setInlineError] = useState('');
    const [inlineWarning, setInlineWarning] = useState('');

    const decimalDisabled = !isIntegerQty(qty);
    const maxQty = decimalDisabled ? 0 : Math.round(Number(qty));
    const isLimitReached = !decimalDisabled && codes.length >= maxQty;

    const loadAvailable = async () => {
        if (!canEdit || (!storeStockId && !variantId)) return;
        setLoadingAvail(true);
        try {
            const res = await getAvailableSerialCodes({
                store_stock_id: storeStockId || undefined,
                variant_id: variantId || undefined,
                store_id: storeId || undefined,
                so_item_id: mode === 'dc' ? (soItemId || undefined) : undefined,
            });
            setAvailableReserved(res?.data?.reserved_for_so || []);
            setAvailableInStock(res?.data?.in_stock || []);
        } catch {
            // ignore non-blocking list fetch error
        } finally {
            setLoadingAvail(false);
        }
    };

    useEffect(() => {
        if (!visible) return;
        const normalized: SaleSerialCodeEntry[] = (Array.isArray(initialCodes) ? initialCodes : [])
            .map((entry) => {
                if (entry && typeof entry === 'object') {
                    return {
                        serial_code_id: entry.serial_code_id || null,
                        code: getCodeText(entry),
                        status: entry.status || 'RESERVED',
                        so_item_id: entry.so_item_id || null,
                        dc_item_id: entry.dc_item_id || null,
                    };
                }
                return {
                    serial_code_id: null,
                    code: getCodeText(entry),
                    status: 'IN_STOCK',
                    so_item_id: null,
                    dc_item_id: null,
                };
            })
            .filter((entry) => entry.code.length > 0);

        setCodes(normalized);
        setRemovedCodes(Array.isArray(initialRemovedCodes) ? [...initialRemovedCodes] : []);
        setScanValue('');
        setAvailSearch('');
        setTab('selected');
        setInlineError('');
        setInlineWarning('');
        if (canEdit) loadAvailable();

        setTimeout(() => {
            if (canEdit && !decimalDisabled && normalized.length < maxQty) {
                inputRef.current?.focus();
            }
        }, 250);
    }, [visible, soItemId, dcItemId, storeStockId]);

    const getStatusLabel = (status?: string) => {
        switch (status) {
            case 'NEW': return t.status_new || 'New';
            case 'PENDING_APPROVAL': return t.status_pending_approval || 'Pending';
            case 'IN_STOCK': return t.status_in_stock || 'In Stock';
            case 'RESERVED': return t.status_reserved || 'Reserved';
            case 'SOLD': return t.status_sold || 'Sold';
            case 'RETURNED': return t.status_returned || 'Returned';
            case 'DAMAGED': return t.status_damaged || 'Damaged';
            default: return status || '';
        }
    };

    const appendValidatedCode = async (rawCode: string) => {
        if (!canEdit || decimalDisabled || isLimitReached || adding) return;
        const trimmed = String(rawCode || '').trim();
        if (!trimmed) {
            setInlineError(t.empty_code || 'Please enter or scan a code.');
            return;
        }
        if (codes.some((e) => e.code.toLowerCase() === trimmed.toLowerCase())) {
            const msg = t.code_already_selected || `Code "${trimmed}" is already selected.`;
            setInlineError(msg);
            Toast.show({ type: 'error', text1: msg });
            setScanValue('');
            inputRef.current?.focus();
            return;
        }

        setAdding(true);
        setInlineError('');
        try {
            const res = await validateSaleSerialCode({
                code: trimmed,
                store_id: storeId || null,
                store_stock_id: storeStockId || null,
                variant_id: variantId || null,
                so_item_id: soItemId || null,
                dc_item_id: dcItemId || null,
                draft_id: draftId || null,
                bom_item_id: bomItemId || null,
                mode: mode === 'dc' ? 'dc' : mode === 'bom' ? 'bom' : 'so',
            });
            const check = res?.data;
            if (!check || check.valid === false) {
                const msg = check?.message || t.code_not_found_in_stock || 'Code not available.';
                setInlineError(msg);
                Toast.show({ type: 'error', text1: msg });
                setScanValue('');
                inputRef.current?.focus();
                return;
            }
            if (check.is_swap && check.warning) {
                setInlineWarning(check.warning);
                Toast.show({ type: 'info', text1: check.warning });
            }
            const s = check.serial || {};
            const nextCodes: SaleSerialCodeEntry[] = [
                ...codes,
                {
                    serial_code_id: s.serial_code_id || null,
                    code: s.code || trimmed,
                    status: s.status || 'IN_STOCK',
                    so_item_id: s.so_item_id || null,
                    dc_item_id: s.dc_item_id || null,
                },
            ];
            setCodes(nextCodes);
            setRemovedCodes((prev) => prev.filter((rc) => rc.toLowerCase() !== trimmed.toLowerCase()));
            setScanValue('');
            if (nextCodes.length < maxQty) {
                setTimeout(() => inputRef.current?.focus(), 40);
            }
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.message || 'Validation failed.';
            setInlineError(msg);
            Toast.show({ type: 'error', text1: msg });
        } finally {
            setAdding(false);
        }
    };

    const handleRemove = (entry: SaleSerialCodeEntry, idx: number) => {
        if (!canEdit) return;
        if (entry.status === 'SOLD' || (mode !== 'dc' && entry.dc_item_id)) return;
        setCodes((prev) => prev.filter((_, i) => i !== idx));
        setRemovedCodes((prev) =>
            prev.some((rc) => rc.toLowerCase() === entry.code.toLowerCase()) ? prev : [...prev, entry.code]
        );
    };

    const handleSubmit = async () => {
        if (!canEdit) {
            onHide();
            return;
        }
        if (apiMode) {
            setSaving(true);
            try {
                const res = mode === 'dc'
                    ? await syncDcItemSerialCodes({
                        dc_item_id: dcItemId as string,
                        codes: codes.map((e) => e.code),
                        removed_codes: removedCodes,
                    })
                    : await syncSoItemSerialCodes({
                        so_item_id: soItemId as string,
                        codes: codes.map((e) => e.code),
                        removed_codes: removedCodes,
                    });
                const released = res?.data?.released_codes || [];
                Toast.show({
                    type: 'success',
                    text1: released.length > 0
                        ? `${t.codes_saved_success || 'Saved'} (Released: ${released.join(', ')})`
                        : (t.codes_saved_success || 'Scanned codes saved successfully.'),
                });
                onSavedApi?.(res?.data);
                onHide();
            } catch (err: any) {
                const msg = err?.response?.data?.message || err?.message || t.save_failed || 'Failed to save codes.';
                Toast.show({ type: 'error', text1: msg });
            } finally {
                setSaving(false);
            }
        } else {
            onSaveLocal?.({ codes, removedCodes });
            onHide();
        }
    };

    const selectedLower = useMemo(() => new Set(codes.map((e) => e.code.toLowerCase())), [codes]);
    const filterList = (list: any[]) => {
        const q = availSearch.trim().toLowerCase();
        return list.filter((it) => {
            if (selectedLower.has(String(it.code).toLowerCase())) return false;
            return !q || String(it.code).toLowerCase().includes(q);
        });
    };
    const filteredReserved = useMemo(() => filterList(availableReserved), [availableReserved, selectedLower, availSearch]);
    const filteredInStock = useMemo(() => filterList(availableInStock), [availableInStock, selectedLower, availSearch]);

    const badgeBg = decimalDisabled
        ? '#6B7280'
        : codes.length >= maxQty && maxQty > 0
            ? '#16A34A'
            : codes.length > 0
                ? '#D97706'
                : '#64748B';

    return (
        <BottomModal
            visible={visible}
            onHide={onHide}
            onCancel={onHide}
            onSubmit={handleSubmit}
            loading={saving}
            showFooter={canEdit}
            submitLabel={c.submit || 'Submit'}
            cancelLabel={c.cancel || 'Cancel'}
            title={t.scan_code_title || 'Scan Codes / IMEI'}
            scrollEnabled={false}
        >
            <View style={styles.container}>
                <View style={styles.headerBanner}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                        <Text style={styles.productName} numberOfLines={2}>{productName || '-'}</Text>
                        <Text style={styles.hintText}>
                            {!canEdit
                                ? (t.delivered_readonly_hint || 'Delivered codes (read-only)')
                                : decimalDisabled
                                    ? (t.decimal_qty_disabled || 'Scanning disabled for decimal quantities.')
                                    : `${t.qty_limit_hint || 'Max allowed:'} ${maxQty}`}
                        </Text>
                    </View>
                    <View style={[styles.countBadge, { backgroundColor: badgeBg }]}>
                        <Text style={styles.countBadgeText}>{codes.length} / {decimalDisabled ? '-' : maxQty}</Text>
                    </View>
                </View>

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
                                onSubmitEditing={() => appendValidatedCode(scanValue)}
                                submitBehavior="submit"
                                returnKeyType="done"
                                autoCapitalize="none"
                                autoCorrect={false}
                                editable={!decimalDisabled && !isLimitReached && !adding}
                                placeholder={
                                    decimalDisabled
                                        ? (t.decimal_qty_disabled || 'Disabled for decimal qty')
                                        : isLimitReached
                                            ? (t.all_codes_scanned || 'All codes scanned')
                                            : (t.scan_input_placeholder || 'Scan or enter code')
                                }
                                placeholderTextColor="#94A3B8"
                                style={[styles.textInput, (decimalDisabled || isLimitReached) && styles.disabledInput]}
                            />
                            <TouchableOpacity
                                onPress={() => appendValidatedCode(scanValue)}
                                disabled={decimalDisabled || isLimitReached || !scanValue.trim() || adding}
                                style={[
                                    styles.addBtn,
                                    {
                                        backgroundColor: decimalDisabled || isLimitReached || !scanValue.trim()
                                            ? '#CBD5E1'
                                            : selectedTheme?.primary || '#2563EB',
                                    },
                                ]}
                            >
                                {adding ? <ActivityIndicator size="small" color="#fff" /> : <MaterialCommunityIcons name="plus" size={22} color="#fff" />}
                            </TouchableOpacity>
                        </View>
                        {!!inlineError && <Text style={styles.errorText}>{inlineError}</Text>}
                        {!!inlineWarning && <Text style={styles.warnText}>{inlineWarning}</Text>}
                    </View>
                )}

                {canEdit && !isLimitReached && !decimalDisabled && (
                    <View style={styles.tabRow}>
                        <TouchableOpacity
                            style={[styles.tabBtn, tab === 'selected' && { backgroundColor: selectedTheme?.primary || '#2563EB' }]}
                            onPress={() => setTab('selected')}
                        >
                            <Text style={[styles.tabText, tab === 'selected' && { color: '#fff' }]}>
                                {t.selected_codes || 'Selected'} ({codes.length})
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.tabBtn, tab === 'available' && { backgroundColor: selectedTheme?.primary || '#2563EB' }]}
                            onPress={() => setTab('available')}
                        >
                            <Text style={[styles.tabText, tab === 'available' && { color: '#fff' }]}>
                                {t.available_codes || 'Available'} ({filteredReserved.length + filteredInStock.length})
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}

                <View style={styles.listBox}>
                    {tab === 'selected' ? (
                        codes.length === 0 ? (
                            <View style={styles.emptyState}>
                                <MaterialCommunityIcons name="barcode-scan" size={30} color="#94A3B8" />
                                <Text style={styles.emptyText}>{t.no_codes_scanned || 'No codes scanned yet.'}</Text>
                            </View>
                        ) : (
                            <FlatList
                                data={codes}
                                keyExtractor={(item, idx) => item.serial_code_id || `${item.code}_${idx}`}
                                keyboardShouldPersistTaps="handled"
                                renderItem={({ item, index }) => {
                                    const statusStyle = STATUS_COLORS[item.status || 'IN_STOCK'] || STATUS_COLORS.IN_STOCK;
                                    const locked = item.status === 'SOLD' || (mode !== 'dc' && Boolean(item.dc_item_id));
                                    return (
                                        <View style={styles.row}>
                                            <Text style={styles.rowIndex}>{index + 1}.</Text>
                                            <Text style={styles.rowCode}>{item.code}</Text>
                                            <View style={[styles.statusPill, { backgroundColor: statusStyle.bg }]}>
                                                <Text style={[styles.statusText, { color: statusStyle.text }]}>
                                                    {getStatusLabel(item.status)}
                                                </Text>
                                            </View>
                                            {canEdit && (
                                                <TouchableOpacity onPress={() => handleRemove(item, index)} disabled={locked} style={styles.deleteBtn}>
                                                    <MaterialCommunityIcons name="delete-outline" size={20} color={locked ? '#CBD5E1' : '#DC2626'} />
                                                </TouchableOpacity>
                                            )}
                                        </View>
                                    );
                                }}
                            />
                        )
                    ) : (
                        <ScrollView contentContainerStyle={{ padding: 10, gap: 10 }} keyboardShouldPersistTaps="handled">
                            <RNTextInput
                                value={availSearch}
                                onChangeText={setAvailSearch}
                                placeholder={t.search_code_placeholder || 'Search available codes...'}
                                placeholderTextColor="#94A3B8"
                                style={styles.searchInput}
                                autoCapitalize="none"
                            />
                            {loadingAvail ? (
                                <ActivityIndicator size="small" color={selectedTheme?.primary || '#2563EB'} />
                            ) : (filteredReserved.length === 0 && filteredInStock.length === 0) ? (
                                <Text style={[styles.emptyText, { textAlign: 'center' }]}>{t.no_available_codes || 'No available codes found.'}</Text>
                            ) : (
                                <>
                                    {filteredReserved.length > 0 && (
                                        <View style={{ gap: 6 }}>
                                            <Text style={{ fontSize: 11, fontWeight: '700', color: '#B45309' }}>
                                                {t.reserved_for_this_so || 'Reserved for this SO'} ({filteredReserved.length})
                                            </Text>
                                            <View style={styles.chipWrap}>
                                                {filteredReserved.map((it) => (
                                                    <TouchableOpacity key={it.serial_code_id} style={styles.reservedChip} onPress={() => appendValidatedCode(it.code)}>
                                                        <Text style={{ fontSize: 11, color: '#92400E', fontWeight: '600' }}>+ {it.code}</Text>
                                                    </TouchableOpacity>
                                                ))}
                                            </View>
                                        </View>
                                    )}
                                    {filteredInStock.length > 0 && (
                                        <View style={{ gap: 6 }}>
                                            <Text style={{ fontSize: 11, fontWeight: '700', color: '#15803D' }}>
                                                {t.in_stock_available || 'In Stock'} ({filteredInStock.length})
                                            </Text>
                                            <View style={styles.chipWrap}>
                                                {filteredInStock.map((it) => (
                                                    <TouchableOpacity key={it.serial_code_id} style={styles.inStockChip} onPress={() => appendValidatedCode(it.code)}>
                                                        <Text style={{ fontSize: 11, color: '#166534', fontWeight: '600' }}>+ {it.code}</Text>
                                                    </TouchableOpacity>
                                                ))}
                                            </View>
                                        </View>
                                    )}
                                </>
                            )}
                        </ScrollView>
                    )}
                </View>
            </View>
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, gap: 10, minHeight: 340 },
    headerBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, padding: 10 },
    productName: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
    hintText: { fontSize: 11, color: '#64748B', marginTop: 2 },
    countBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
    countBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
    inputSection: { gap: 4 },
    inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    textInput: { flex: 1, height: 42, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 12, fontSize: 14, color: '#0F172A', backgroundColor: '#fff' },
    disabledInput: { backgroundColor: '#F1F5F9', color: '#94A3B8' },
    addBtn: { width: 42, height: 42, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
    errorText: { fontSize: 11, color: '#DC2626' },
    warnText: { fontSize: 11, color: '#B45309' },
    tabRow: { flexDirection: 'row', gap: 8 },
    tabBtn: { flex: 1, paddingVertical: 7, borderRadius: 8, alignItems: 'center', backgroundColor: '#F1F5F9' },
    tabText: { fontSize: 12, fontWeight: '700', color: '#334155' },
    searchInput: { height: 36, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, paddingHorizontal: 10, fontSize: 12, backgroundColor: '#F8FAFC', color: '#0F172A' },
    listBox: { flex: 1, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, backgroundColor: '#fff', overflow: 'hidden' },
    emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 28, gap: 6 },
    emptyText: { fontSize: 12, color: '#64748B' },
    row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', gap: 8 },
    rowIndex: { fontSize: 12, color: '#64748B', minWidth: 22 },
    rowCode: { flex: 1, fontSize: 13, fontWeight: '600', color: '#0F172A' },
    statusPill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    statusText: { fontSize: 10, fontWeight: '700' },
    deleteBtn: { padding: 4 },
    chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    reservedChip: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 6, borderWidth: 1, borderColor: '#F59E0B', backgroundColor: '#FFFBEB' },
    inStockChip: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 6, borderWidth: 1, borderColor: '#86EFAC', backgroundColor: '#F0FDF4' },
});

export default SaleSerialCodeScannerModal;
