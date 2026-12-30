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
    syncGrnItemSerialCodes,
    validateSerialCode,
} from '@/src/services/serialCodeService';

export interface SerialCodeEntry {
    serial_code_id?: string | null;
    code: string;
    status?: string;
}

interface SerialCodeScannerModalProps {
    visible: boolean;
    onHide: () => void;
    productName?: string;
    qty: number;
    grnItemId?: string | null;
    storeId?: string | null;
    initialCodes?: (SerialCodeEntry | string)[];
    initialRemovedIds?: string[];
    apiMode?: boolean;
    canEdit?: boolean;
    onSaveLocal?: (payload: { codes: SerialCodeEntry[]; removedIds: string[] }) => void;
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
    CONSUMED: { bg: '#E0E7FF', text: '#3730A3' },
    RETURNED: { bg: '#FEF3C7', text: '#B45309' },
    DAMAGED: { bg: '#FEE2E2', text: '#B91C1C' },
};

const SerialCodeScannerModal: React.FC<SerialCodeScannerModalProps> = ({
    visible,
    onHide,
    productName = '',
    qty = 0,
    grnItemId = null,
    storeId = null,
    initialCodes = [],
    initialRemovedIds = [],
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
    const [searchText, setSearchText] = useState('');
    const [codes, setCodes] = useState<SerialCodeEntry[]>([]);
    const [removedIds, setRemovedIds] = useState<string[]>([]);
    const [adding, setAdding] = useState(false);
    const [saving, setSaving] = useState(false);
    const [inlineError, setInlineError] = useState('');

    const decimalDisabled = !isIntegerQty(qty);
    const maxQty = decimalDisabled ? 0 : Math.round(Number(qty));
    const isLimitReached = !decimalDisabled && codes.length >= maxQty;

    useEffect(() => {
        if (!visible) return;
        const normalized: SerialCodeEntry[] = (Array.isArray(initialCodes) ? initialCodes : [])
            .map((entry) => {
                if (entry && typeof entry === 'object') {
                    return {
                        serial_code_id: entry.serial_code_id || null,
                        code: getCodeText(entry),
                        status: entry.status || (entry.serial_code_id ? 'PENDING_APPROVAL' : 'NEW'),
                    };
                }
                return {
                    serial_code_id: null,
                    code: getCodeText(entry),
                    status: 'NEW',
                };
            })
            .filter((entry) => entry.code.length > 0);

        setCodes(normalized);
        setRemovedIds(Array.isArray(initialRemovedIds) ? [...initialRemovedIds] : []);
        setScanValue('');
        setSearchText('');
        setInlineError('');

        setTimeout(() => {
            if (!decimalDisabled && normalized.length < maxQty && canEdit) {
                inputRef.current?.focus();
            }
        }, 250);
    }, [visible, grnItemId]);

    const getStatusLabel = (status?: string) => {
        switch (status) {
            case 'NEW': return t.status_new || 'New';
            case 'PENDING_APPROVAL': return t.status_pending_approval || 'Pending';
            case 'IN_STOCK': return t.status_in_stock || 'In Stock';
            case 'SOLD': return t.status_sold || 'Sold';
            case 'RETURNED': return t.status_returned || 'Returned';
            case 'DAMAGED': return t.status_damaged || 'Damaged';
            default: return status || '';
        }
    };

    const handleAddCode = async () => {
        if (!canEdit || decimalDisabled || isLimitReached || adding) return;

        const trimmed = scanValue.trim();
        if (!trimmed) {
            setInlineError(t.empty_code || 'Please enter or scan a code.');
            return;
        }

        const duplicateLocal = codes.some(
            (entry) => entry.code.toLowerCase() === trimmed.toLowerCase()
        );
        if (duplicateLocal) {
            const msg = t.duplicate_in_list || `Code "${trimmed}" is already in the list.`;
            setInlineError(msg);
            Toast.show({ type: 'error', text1: msg });
            setScanValue('');
            inputRef.current?.focus();
            return;
        }

        if (storeId || grnItemId) {
            setAdding(true);
            try {
                const res = await validateSerialCode({
                    code: trimmed,
                    store_id: storeId || null,
                    grn_item_id: grnItemId || null,
                });
                const check = res?.data;
                if (check && check.valid === false) {
                    const wasRemovedHere =
                        check.reason === 'duplicate_same_item' &&
                        check.existing?.serial_code_id &&
                        removedIds.includes(check.existing.serial_code_id);

                    if (!wasRemovedHere) {
                        const msg = check.message || t.duplicate_in_db || 'Code already exists.';
                        setInlineError(msg);
                        Toast.show({ type: 'error', text1: msg });
                        setScanValue('');
                        setAdding(false);
                        inputRef.current?.focus();
                        return;
                    }
                }
            } catch {
                // Server remains authoritative on submit
            } finally {
                setAdding(false);
            }
        }

        const nextCodes: SerialCodeEntry[] = [
            ...codes,
            { serial_code_id: null, code: trimmed, status: 'NEW' },
        ];
        setCodes(nextCodes);
        setScanValue('');
        setInlineError('');

        setTimeout(() => {
            if (nextCodes.length < maxQty) {
                inputRef.current?.focus();
            }
        }, 40);
    };

    const handleRemove = (entry: SerialCodeEntry, idx: number) => {
        if (!canEdit || entry.status === 'SOLD') return;
        setCodes((prev) => prev.filter((_, i) => i !== idx));
        if (entry.serial_code_id) {
            setRemovedIds((prev) =>
                prev.includes(entry.serial_code_id!) ? prev : [...prev, entry.serial_code_id!]
            );
        }
        setInlineError('');
    };

    const handleSubmit = async () => {
        if (!canEdit) {
            onHide();
            return;
        }
        if (apiMode) {
            if (!grnItemId) {
                onHide();
                return;
            }
            setSaving(true);
            try {
                const res = await syncGrnItemSerialCodes({
                    grn_item_id: grnItemId,
                    codes: codes.map((e) => e.code),
                    removed_ids: removedIds,
                });
                Toast.show({
                    type: 'success',
                    text1: t.codes_saved_success || 'Scanned codes saved successfully.',
                });
                onSavedApi?.(res?.data);
                onHide();
            } catch (err: any) {
                const errMsg =
                    err?.response?.data?.message ||
                    err?.message ||
                    t.save_failed ||
                    'Failed to save scanned codes.';
                Toast.show({ type: 'error', text1: errMsg });
            } finally {
                setSaving(false);
            }
        } else {
            onSaveLocal?.({ codes, removedIds });
            onHide();
        }
    };

    const filteredCodes = useMemo(() => {
        const q = searchText.trim().toLowerCase();
        const mapped = codes.map((entry, idx) => ({ entry, idx }));
        if (!q) return mapped;
        return mapped.filter(({ entry }) => entry.code.toLowerCase().includes(q));
    }, [codes, searchText]);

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
                {/* Product & Progress */}
                <View style={styles.headerBanner}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                        <Text style={styles.productName} numberOfLines={2}>
                            {productName || '-'}
                        </Text>
                        <Text style={styles.hintText}>
                            {decimalDisabled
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
                        <Text style={styles.label}>{t.scan_codes || 'Scan / Enter Code'}</Text>
                        <View style={styles.inputRow}>
                            <RNTextInput
                                ref={inputRef}
                                value={scanValue}
                                onChangeText={(val) => {
                                    setScanValue(val);
                                    if (inlineError) setInlineError('');
                                }}
                                onSubmitEditing={handleAddCode}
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
                                style={[
                                    styles.textInput,
                                    (decimalDisabled || isLimitReached) && styles.disabledInput,
                                ]}
                            />
                            <TouchableOpacity
                                onPress={handleAddCode}
                                disabled={decimalDisabled || isLimitReached || !scanValue.trim() || adding}
                                style={[
                                    styles.addBtn,
                                    {
                                        backgroundColor:
                                            decimalDisabled || isLimitReached || !scanValue.trim()
                                                ? '#CBD5E1'
                                                : selectedTheme?.primary || '#2563EB',
                                    },
                                ]}
                            >
                                {adding ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <MaterialCommunityIcons name="plus" size={22} color="#fff" />
                                )}
                            </TouchableOpacity>
                        </View>
                        {!!inlineError && <Text style={styles.errorText}>{inlineError}</Text>}
                        {!inlineError && isLimitReached && maxQty > 0 && (
                            <Text style={styles.successText}>
                                {t.all_codes_scanned || 'All codes scanned for this quantity.'}
                            </Text>
                        )}
                    </View>
                )}

                {/* Search Box */}
                {codes.length > 5 && (
                    <RNTextInput
                        value={searchText}
                        onChangeText={setSearchText}
                        placeholder={t.search_code_placeholder || 'Search scanned codes...'}
                        placeholderTextColor="#94A3B8"
                        autoCapitalize="none"
                        autoCorrect={false}
                        style={styles.searchInput}
                    />
                )}

                {/* List */}
                <View style={styles.listBox}>
                    {filteredCodes.length === 0 ? (
                        <View style={styles.emptyState}>
                            <MaterialCommunityIcons name="barcode-scan" size={32} color="#94A3B8" />
                            <Text style={styles.emptyText}>
                                {t.no_codes_scanned || 'No codes scanned yet.'}
                            </Text>
                        </View>
                    ) : (
                        <FlatList
                            data={filteredCodes}
                            keyExtractor={({ entry, idx }) => entry.serial_code_id || `${entry.code}_${idx}`}
                            keyboardShouldPersistTaps="handled"
                            renderItem={({ item: { entry, idx } }) => {
                                const statusStyle = STATUS_COLORS[entry.status || 'NEW'] || STATUS_COLORS.NEW;
                                return (
                                    <View style={styles.row}>
                                        <Text style={styles.rowIndex}>{idx + 1}.</Text>
                                        <Text style={styles.rowCode}>{entry.code}</Text>
                                        <View style={[styles.statusPill, { backgroundColor: statusStyle.bg }]}>
                                            <Text style={[styles.statusText, { color: statusStyle.text }]}>
                                                {getStatusLabel(entry.status)}
                                            </Text>
                                        </View>
                                        {canEdit && (
                                            <TouchableOpacity
                                                onPress={() => handleRemove(entry, idx)}
                                                disabled={entry.status === 'SOLD'}
                                                style={styles.deleteBtn}
                                            >
                                                <MaterialCommunityIcons
                                                    name="delete-outline"
                                                    size={20}
                                                    color={entry.status === 'SOLD' ? '#CBD5E1' : '#DC2626'}
                                                />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                );
                            }}
                        />
                    )}
                </View>
            </View>
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        gap: 10,
        minHeight: 320,
    },
    headerBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 10,
        padding: 10,
    },
    productName: {
        fontSize: 13,
        fontWeight: '700',
        color: '#0F172A',
    },
    hintText: {
        fontSize: 11,
        color: '#64748B',
        marginTop: 2,
    },
    countBadge: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
    },
    countBadgeText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '700',
    },
    inputSection: {
        gap: 4,
    },
    label: {
        fontSize: 12,
        fontWeight: '600',
        color: '#334155',
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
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
    disabledInput: {
        backgroundColor: '#F1F5F9',
        color: '#94A3B8',
    },
    addBtn: {
        width: 42,
        height: 42,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    errorText: {
        fontSize: 11,
        color: '#DC2626',
    },
    successText: {
        fontSize: 11,
        color: '#16A34A',
    },
    searchInput: {
        height: 38,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 8,
        paddingHorizontal: 10,
        fontSize: 13,
        color: '#0F172A',
        backgroundColor: '#F8FAFC',
    },
    listBox: {
        flex: 1,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 10,
        backgroundColor: '#fff',
        overflow: 'hidden',
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 32,
        gap: 8,
    },
    emptyText: {
        fontSize: 13,
        color: '#64748B',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 9,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
        gap: 8,
    },
    rowIndex: {
        fontSize: 12,
        color: '#64748B',
        minWidth: 24,
    },
    rowCode: {
        flex: 1,
        fontSize: 13,
        fontWeight: '600',
        color: '#0F172A',
    },
    statusPill: {
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 6,
    },
    statusText: {
        fontSize: 10,
        fontWeight: '700',
    },
    deleteBtn: {
        padding: 4,
    },
});

export default SerialCodeScannerModal;
