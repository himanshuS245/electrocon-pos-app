import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    StyleSheet,
    TextInput as RNTextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSelector } from 'react-redux';
import { Surface, TextInput } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import ConfirmDialog from '@components/ConfirmDialog';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { currentScreenLangData, userTheme } from '@store';
import { inventoryStyles } from '@styles/inventory-styles';
import {
    createDcPackage,
    deleteDcPackage,
    getDcPackages,
    getDcPackingReceipt,
    updateDcPackage,
    validateDcPackageSerial,
} from '@/src/services/dcPackageService';
import { getSerialCodesByDc } from '@/src/services/serialCodeService';
import {
    exportPackingHtmlPdf,
    generateBoxLabelsHtml,
    generatePackingSlipHtml,
} from './generateDcPackingTemplates';

export interface DcPackingSummary {
    total_boxes: number;
    total_weight_kg: number;
    has_unpacked: boolean;
}

interface DcPackagingSectionProps {
    dcId?: string | null;
    isNew?: boolean;
    dcSingle?: any;
    dcItems?: any[];
    isDcCompleted?: boolean;
    localPackages?: any[];
    onLocalPackagesChange?: (packages: any[]) => void;
    onSummaryChange?: (summary: DcPackingSummary) => void;
}

interface BoxRow {
    key: string;
    dc_item_id: string | null;
    so_item_id: string | null;
    variant_id: string | null;
    product_variant_name: string;
    uom_code: string;
    is_decimal_allow: any;
    dc_qty: number;
    other_boxes_qty: number;
    max_qty: number;
    qty: number;
    qtyText: string;
    serial_codes: string[];
}

const isIntegerQty = (qty: any): boolean => {
    const num = Number(qty);
    if (!Number.isFinite(num) || num <= 0) return false;
    return Math.abs(num - Math.round(num)) < 1e-9;
};

const getCodeText = (entry: any): string => {
    if (entry && typeof entry === 'object') return String(entry.code || '').trim();
    return String(entry || '').trim();
};

const getItemKey = (item: any): string => {
    if (!item) return '';
    return String(item.dc_item_id || item.so_item_id || item.variant_id || '');
};

const DcPackagingSection: React.FC<DcPackagingSectionProps> = ({
    dcId = null,
    isNew = false,
    dcSingle,
    dcItems = [],
    isDcCompleted = false,
    localPackages = [],
    onLocalPackagesChange,
    onSummaryChange,
}) => {
    const { hasPermission } = usePermission();
    const selectedTheme = useSelector(userTheme);
    const t = useSelector(currentScreenLangData('delivery_challan')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;
    const p = t?.packaging || {};

    const isDraftMode = Boolean(isNew || !dcId);
    const canEdit = !isDcCompleted && (isDraftMode
        ? hasPermission(permissionModule.DELIVERY_CHALLAN, permissionActions.ADD)
        : hasPermission(permissionModule.DELIVERY_CHALLAN, permissionActions.EDIT));
    const canPrint = !isDraftMode && hasPermission(permissionModule.DELIVERY_CHALLAN, permissionActions.PRINT);

    const [loading, setLoading] = useState(false);
    const [printingKey, setPrintingKey] = useState<string | null>(null);
    const [apiPackages, setApiPackages] = useState<any[]>([]);
    const [dcSerialsByKey, setDcSerialsByKey] = useState<Record<string, any[]>>({});
    const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});

    // Add / Edit Box modal state
    const [boxModalVisible, setBoxModalVisible] = useState(false);
    const [editingPkg, setEditingPkg] = useState<any | null>(null);
    const [saving, setSaving] = useState(false);
    const [boxLabel, setBoxLabel] = useState('');
    const [weightKg, setWeightKg] = useState('');
    const [dimensions, setDimensions] = useState('');
    const [boxStatus, setBoxStatus] = useState<'OPEN' | 'PACKED'>('OPEN');
    const [remarks, setRemarks] = useState('');
    const [boxRows, setBoxRows] = useState<BoxRow[]>([]);
    const [swapPairs, setSwapPairs] = useState<{ old_code: string; new_code: string }[]>([]);

    // Delete box confirm
    const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

    // Serial scanner modal state
    const [scanRowIdx, setScanRowIdx] = useState<number | null>(null);
    const [scanInput, setScanInput] = useState('');
    const [scanBusy, setScanBusy] = useState(false);
    const [scanError, setScanError] = useState('');
    const [pendingSwap, setPendingSwap] = useState<{
        rowIdx: number;
        newCode: string;
        oldCode: string;
        message: string;
    } | null>(null);

    const activeItems = useMemo(
        () => (Array.isArray(dcItems)
            ? dcItems.filter((it) => (isDraftMode ? Boolean(getItemKey(it)) : Boolean(it?.dc_item_id)))
            : []),
        [dcItems, isDraftMode]
    );

    const packages = isDraftMode ? (Array.isArray(localPackages) ? localPackages : []) : apiPackages;

    const loadPackages = useCallback(async () => {
        if (isDraftMode || !dcId) return;
        setLoading(true);
        try {
            const res = await getDcPackages(dcId);
            const data = res?.data || {};
            setApiPackages(Array.isArray(data.packages) ? data.packages : []);
        } catch (err) {
            console.error('Failed to load DC packages:', err);
        } finally {
            setLoading(false);
        }
    }, [dcId, isDraftMode]);

    const loadDcSerials = useCallback(async () => {
        if (isDraftMode || !dcId) return {};
        try {
            const sRes = await getSerialCodesByDc(dcId);
            const byItem = sRes?.data?.by_dc_item || {};
            setDcSerialsByKey(byItem);
            return byItem;
        } catch {
            return {};
        }
    }, [dcId, isDraftMode]);

    useEffect(() => {
        loadPackages();
    }, [loadPackages]);

    const { packedQtyByKey, progress, totalBoxes, totalWeightKg, hasUnpacked } = useMemo(() => {
        const qtyMap: Record<string, number> = {};
        let wSum = 0;
        packages.forEach((px: any) => {
            const w = px.weight_kg !== null && px.weight_kg !== undefined ? Number(px.weight_kg) : 0;
            if (Number.isFinite(w)) wSum += w;
            (px.items || []).forEach((it: any) => {
                const k = getItemKey(it);
                if (!k) return;
                qtyMap[k] = Number(qtyMap[k] || 0) + Number(it.qty || 0);
            });
        });

        let unpackedFlag = false;
        const prog = activeItems.map((di: any) => {
            const k = getItemKey(di);
            const dcQty = Number(di.delivery_qty || 0);
            const packedQty = Number(qtyMap[k] || 0);
            const remQty = Math.max(0, Number((dcQty - packedQty).toFixed(6)));
            if (remQty > 0) unpackedFlag = true;
            return {
                key: k,
                dc_item_id: di.dc_item_id || null,
                product_variant_name: di.item_name || di.product_variant_name || di.variant_name || '-',
                uom_code: di.uom_code || '',
                dc_qty: dcQty,
                packed_qty: packedQty,
                remaining_qty: remQty,
            };
        });

        return {
            packedQtyByKey: qtyMap,
            progress: prog,
            totalBoxes: packages.length,
            totalWeightKg: Number(wSum.toFixed(3)),
            hasUnpacked: unpackedFlag,
        };
    }, [packages, activeItems]);

    useEffect(() => {
        if (typeof onSummaryChange === 'function') {
            onSummaryChange({
                total_boxes: totalBoxes,
                total_weight_kg: totalWeightKg,
                has_unpacked: hasUnpacked,
            });
        }
    }, [totalBoxes, totalWeightKg, hasUnpacked, onSummaryChange]);

    const getPackedInOtherBoxesMap = useCallback((excludePkgKey: string | null = null) => {
        const map: Record<string, number> = {};
        packages.forEach((px: any) => {
            const pxKey = String(px.package_id || px.temp_id || '');
            if (excludePkgKey && pxKey === excludePkgKey) return;
            (px.items || []).forEach((pi: any) => {
                (pi.serial_codes || []).forEach((sc: any) => {
                    const txt = getCodeText(sc);
                    if (txt) map[txt.toLowerCase()] = Number(px.box_no || 0);
                });
            });
        });
        return map;
    }, [packages]);

    const getDcScannedSerialsForKey = useCallback((itemKey: string, freshApiMap: Record<string, any[]> | null = null): string[] => {
        if (isDraftMode) {
            const match = activeItems.find((di) => getItemKey(di) === itemKey);
            const raw = Array.isArray(match?.serial_codes) ? match.serial_codes : [];
            return raw.map(getCodeText).filter(Boolean);
        }
        const src = freshApiMap || dcSerialsByKey;
        const apiList = Array.isArray(src?.[itemKey]) ? src[itemKey] : [];
        if (apiList.length > 0) {
            return apiList.map(getCodeText).filter(Boolean);
        }
        const match = activeItems.find((di) => getItemKey(di) === itemKey);
        return (Array.isArray(match?.serial_codes) ? match.serial_codes : [])
            .map(getCodeText)
            .filter(Boolean);
    }, [isDraftMode, activeItems, dcSerialsByKey]);

    const buildRowsForEditor = async (pkg: any | null = null, prefillRemaining = false): Promise<BoxRow[]> => {
        const freshSerialMap = !isDraftMode ? await loadDcSerials() : null;
        const excludeKey = pkg ? String(pkg.package_id || pkg.temp_id || '') : null;
        const otherSerialsMap = getPackedInOtherBoxesMap(excludeKey);

        const thisBoxMap: Record<string, any> = {};
        if (pkg && Array.isArray(pkg.items)) {
            pkg.items.forEach((it: any) => {
                thisBoxMap[getItemKey(it)] = it;
            });
        }

        return activeItems.map((di: any) => {
            const key = getItemKey(di);
            const dcQty = Number(di.delivery_qty || 0);
            const existingInPkg = thisBoxMap[key];
            const prevInThisPkgQty = Number(existingInPkg?.qty || 0);
            const totalPackedAllBoxes = Number(packedQtyByKey[key] || 0);
            const otherBoxesQty = Math.max(0, Number((totalPackedAllBoxes - prevInThisPkgQty).toFixed(6)));
            const remainingForThisBox = Math.max(0, Number((dcQty - otherBoxesQty).toFixed(6)));

            let initialQty = prevInThisPkgQty;
            let initialSerials: string[] = Array.isArray(existingInPkg?.serial_codes)
                ? existingInPkg.serial_codes.map(getCodeText).filter(Boolean)
                : [];

            if (prefillRemaining && !pkg) {
                initialQty = remainingForThisBox;
                const dcScanned = getDcScannedSerialsForKey(key, freshSerialMap);
                if (isIntegerQty(initialQty) && dcScanned.length > 0) {
                    initialSerials = dcScanned
                        .filter((code) => !otherSerialsMap[code.toLowerCase()])
                        .slice(0, Math.round(initialQty));
                }
            }

            return {
                key,
                dc_item_id: di.dc_item_id || null,
                so_item_id: di.so_item_id || null,
                variant_id: di.variant_id || null,
                product_variant_name: di.item_name || di.product_variant_name || di.variant_name || '-',
                uom_code: di.uom_code || '',
                is_decimal_allow: di.is_decimal_allow,
                dc_qty: dcQty,
                other_boxes_qty: otherBoxesQty,
                max_qty: remainingForThisBox,
                qty: initialQty,
                qtyText: initialQty > 0 ? String(initialQty) : '',
                serial_codes: initialSerials,
            };
        });
    };

    const handleOpenNewBox = async (prefillRemaining = false) => {
        if (activeItems.length === 0) {
            Toast.show({
                type: 'info',
                text1: p.save_dc_first || 'Please add Delivery Challan items before packing boxes.',
            });
            return;
        }
        setEditingPkg(null);
        setBoxLabel('');
        setWeightKg('');
        setDimensions('');
        setBoxStatus(prefillRemaining ? 'PACKED' : 'OPEN');
        setRemarks('');
        setSwapPairs([]);
        const rows = await buildRowsForEditor(null, prefillRemaining);
        setBoxRows(rows);
        setBoxModalVisible(true);
    };

    const handleOpenEditBox = async (pkg: any) => {
        setEditingPkg(pkg);
        setBoxLabel(pkg.package_label || '');
        setWeightKg(pkg.weight_kg !== null && pkg.weight_kg !== undefined ? String(pkg.weight_kg) : '');
        setDimensions(pkg.dimensions || '');
        setBoxStatus(pkg.status === 'PACKED' ? 'PACKED' : 'OPEN');
        setRemarks(pkg.remarks || '');
        setSwapPairs([]);
        const rows = await buildRowsForEditor(pkg, false);
        setBoxRows(rows);
        setBoxModalVisible(true);
    };

    const handleQtyChange = (idx: number, raw: string) => {
        const cleaned = raw.replace(/[^0-9.]/g, '');
        setBoxRows((prev) =>
            prev.map((row, i) => {
                if (i !== idx) return row;
                if (cleaned === '' || cleaned === '.') {
                    return { ...row, qty: 0, qtyText: cleaned, serial_codes: [] };
                }
                const num = Number(cleaned);
                const clamped = Number.isFinite(num) ? Math.max(0, Math.min(num, row.max_qty)) : 0;
                const nextSerials = isIntegerQty(clamped)
                    ? row.serial_codes.slice(0, Math.round(clamped))
                    : [];
                return {
                    ...row,
                    qty: clamped,
                    qtyText: num > row.max_qty ? String(clamped) : cleaned,
                    serial_codes: nextSerials,
                };
            })
        );
    };

    const handleRemoveSerial = (rowIdx: number, codeToRemove: string) => {
        setBoxRows((prev) =>
            prev.map((row, i) =>
                i === rowIdx
                    ? { ...row, serial_codes: row.serial_codes.filter((sc) => sc !== codeToRemove) }
                    : row
            )
        );
        setSwapPairs((prev) =>
            prev.filter((sp) => String(sp.new_code).toLowerCase() !== String(codeToRemove).toLowerCase())
        );
    };

    const handleQuickPickDcSerial = (rowIdx: number, code: string) => {
        const row = boxRows[rowIdx];
        if (!row) return;
        setScanError('');
        if (!isIntegerQty(row.qty)) {
            setScanError(p.decimal_disabled || 'Serial scanning is disabled for decimal quantities.');
            return;
        }
        if (row.serial_codes.some((sc) => sc.toLowerCase() === code.toLowerCase())) return;
        if (row.serial_codes.length >= Math.round(Number(row.qty))) {
            setScanError(p.limit_reached || `Maximum ${Math.round(Number(row.qty))} code(s) allowed.`);
            return;
        }
        setBoxRows((prev) =>
            prev.map((r, i) => (i === rowIdx ? { ...r, serial_codes: [...r.serial_codes, code] } : r))
        );
    };

    const handleScanSubmit = async () => {
        if (pendingSwap || scanBusy || scanRowIdx === null || !boxRows[scanRowIdx]) return;
        const row = boxRows[scanRowIdx];
        const code = String(scanInput || '').trim();
        setScanError('');
        if (!code) return;

        if (!isIntegerQty(row.qty)) {
            setScanError(p.decimal_disabled || 'Serial scanning is disabled for decimal quantities.');
            return;
        }
        if (row.serial_codes.some((sc) => sc.toLowerCase() === code.toLowerCase())) {
            setScanError(p.duplicate_code || `Code "${code}" is already added in this box.`);
            setScanInput('');
            return;
        }
        if (row.serial_codes.length >= Math.round(Number(row.qty))) {
            setScanError(p.limit_reached || `Maximum ${Math.round(Number(row.qty))} code(s) allowed.`);
            return;
        }

        const otherMap = getPackedInOtherBoxesMap(
            editingPkg ? String(editingPkg.package_id || editingPkg.temp_id || '') : null
        );
        if (otherMap[code.toLowerCase()]) {
            setScanError(`Code "${code}" is already packed in Box ${otherMap[code.toLowerCase()]}.`);
            return;
        }

        if (isDraftMode || !row.dc_item_id) {
            const dcScanned = getDcScannedSerialsForKey(row.key);
            const matched = dcScanned.find((sc) => sc.toLowerCase() === code.toLowerCase());
            const canonical = matched || code;
            setBoxRows((prev) =>
                prev.map((r, i) =>
                    i === scanRowIdx ? { ...r, serial_codes: [...r.serial_codes, canonical] } : r
                )
            );
            setScanInput('');
            return;
        }

        setScanBusy(true);
        try {
            const res = await validateDcPackageSerial({
                dc_item_id: row.dc_item_id,
                package_id: editingPkg?.package_id || null,
                code,
                current_codes: row.serial_codes,
            });
            const data = res?.data || {};
            if (!data.valid || data.action === 'blocked') {
                setScanError(data.message || p.invalid_code || 'Code cannot be packed.');
                return;
            }
            const canonicalCode = data?.serial?.code || code;
            if (data.action === 'swap_warning') {
                const candidates = Array.isArray(data.swap_candidates) ? data.swap_candidates : [];
                const oldCode = candidates[0]?.code || '';
                setPendingSwap({
                    rowIdx: scanRowIdx,
                    newCode: canonicalCode,
                    oldCode,
                    message: data.warning || `Code "${canonicalCode}" differs from reserved code "${oldCode}". Swap and release "${oldCode}" back to In Stock?`,
                });
                return;
            }
            setBoxRows((prev) =>
                prev.map((r, i) =>
                    i === scanRowIdx ? { ...r, serial_codes: [...r.serial_codes, canonicalCode] } : r
                )
            );
            setScanInput('');
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.message || 'Failed to validate code.';
            setScanError(msg);
        } finally {
            setScanBusy(false);
        }
    };

    const confirmPendingSwap = () => {
        if (!pendingSwap) return;
        const { rowIdx, newCode, oldCode } = pendingSwap;
        setBoxRows((prev) =>
            prev.map((r, i) =>
                i === rowIdx ? { ...r, serial_codes: [...r.serial_codes, newCode] } : r
            )
        );
        if (oldCode && newCode) {
            setSwapPairs((prev) => [...prev, { old_code: oldCode, new_code: newCode }]);
        }
        setPendingSwap(null);
        setScanInput('');
        setScanError('');
        Toast.show({
            type: 'info',
            text1: p.swap_scheduled || 'Serial Swap',
            text2: `"${oldCode}" will be released and "${newCode}" packed on save.`,
        });
    };

    const handleSaveBox = async () => {
        const itemsToSave = boxRows
            .filter((r) => Number(r.qty || 0) > 0)
            .map((r) => ({
                key: r.key,
                dc_item_id: r.dc_item_id,
                so_item_id: r.so_item_id,
                variant_id: r.variant_id,
                product_variant_name: r.product_variant_name,
                uom_code: r.uom_code,
                qty: Number(r.qty),
                serial_codes: Array.isArray(r.serial_codes) ? r.serial_codes : [],
            }));

        if (itemsToSave.length === 0) {
            Toast.show({
                type: 'error',
                text1: p.min_one_item || 'Please enter quantity for at least one item.',
            });
            return;
        }

        const weightNum = weightKg.trim() === '' ? null : Number(weightKg.trim());
        if (weightNum !== null && (!Number.isFinite(weightNum) || weightNum < 0)) {
            Toast.show({
                type: 'error',
                text1: p.invalid_weight || 'Please enter a valid non-negative weight.',
            });
            return;
        }

        if (isDraftMode) {
            const list = Array.isArray(localPackages) ? [...localPackages] : [];
            if (editingPkg?.temp_id) {
                const updated = list.map((px: any) =>
                    px.temp_id === editingPkg.temp_id
                        ? {
                            ...px,
                            package_label: boxLabel.trim() || null,
                            weight_kg: weightNum,
                            dimensions: dimensions.trim() || null,
                            status: boxStatus,
                            remarks: remarks.trim() || null,
                            items: itemsToSave.map((it, idx) => ({
                                ...it,
                                package_item_id: `${px.temp_id}_${idx}`,
                                serial_codes: it.serial_codes.map((code) => ({ code })),
                            })),
                        }
                        : px
                );
                onLocalPackagesChange?.(updated);
            } else {
                const nextBoxNo = list.reduce((mx: number, px: any) => Math.max(mx, Number(px.box_no || 0)), 0) + 1;
                const tempId = `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
                const newPkg = {
                    temp_id: tempId,
                    box_no: nextBoxNo,
                    package_code: `BOX-${nextBoxNo}`,
                    package_label: boxLabel.trim() || null,
                    weight_kg: weightNum,
                    dimensions: dimensions.trim() || null,
                    status: boxStatus,
                    remarks: remarks.trim() || null,
                    items: itemsToSave.map((it, idx) => ({
                        ...it,
                        package_item_id: `${tempId}_${idx}`,
                        serial_codes: it.serial_codes.map((code) => ({ code })),
                    })),
                };
                onLocalPackagesChange?.([...list, newPkg]);
            }
            setBoxModalVisible(false);
            setEditingPkg(null);
            Toast.show({
                type: 'success',
                text1: editingPkg ? (p.box_updated || 'Box updated.') : (p.box_created || 'Box added. Will be saved with DC.'),
            });
            return;
        }

        const payload = {
            package_label: boxLabel.trim() || null,
            weight_kg: weightNum,
            dimensions: dimensions.trim() || null,
            status: boxStatus,
            remarks: remarks.trim() || null,
            items: itemsToSave.map((r) => ({
                dc_item_id: r.dc_item_id,
                qty: r.qty,
                serial_codes: r.serial_codes,
            })),
            swap_pairs: swapPairs,
        };

        setSaving(true);
        try {
            if (editingPkg?.package_id) {
                await updateDcPackage(editingPkg.package_id, payload);
                Toast.show({ type: 'success', text1: p.box_updated || 'Box updated successfully.' });
            } else {
                await createDcPackage(dcId as string, payload);
                Toast.show({ type: 'success', text1: p.box_created || 'Box created successfully.' });
            }
            setBoxModalVisible(false);
            setEditingPkg(null);
            await loadPackages();
        } catch (err: any) {
            Toast.show({
                type: 'error',
                text1: err?.response?.data?.message || err?.message || 'Failed to save box.',
            });
        } finally {
            setSaving(false);
        }
    };

    const handleConfirmDeleteBox = async () => {
        if (!deleteTarget) return;
        if (isDraftMode) {
            const next = (Array.isArray(localPackages) ? localPackages : [])
                .filter((px: any) => px.temp_id !== deleteTarget.temp_id)
                .map((px: any, idx: number) => ({ ...px, box_no: idx + 1, package_code: `BOX-${idx + 1}` }));
            onLocalPackagesChange?.(next);
            setDeleteTarget(null);
            Toast.show({ type: 'success', text1: p.box_deleted || 'Box removed.' });
            return;
        }
        if (!deleteTarget.package_id) return;
        try {
            await deleteDcPackage(deleteTarget.package_id);
            Toast.show({ type: 'success', text1: p.box_deleted || 'Box deleted successfully.' });
            setDeleteTarget(null);
            await loadPackages();
        } catch (err: any) {
            Toast.show({
                type: 'error',
                text1: err?.response?.data?.message || err?.message || 'Failed to delete box.',
            });
        }
    };

    const handlePrint = async (mode: 'slip' | 'labels', packageId: string | null = null) => {
        if (!dcId) return;
        const key = `${mode}_${packageId || 'all'}`;
        setPrintingKey(key);
        try {
            const res = await getDcPackingReceipt(dcId, packageId);
            const data = res?.data;
            if (!data) {
                Toast.show({ type: 'error', text1: 'Unable to load packing data.' });
                return;
            }
            const dcNo = data?.dc_number || dcSingle?.dc_number || dcId;
            if (mode === 'slip') {
                const html = generatePackingSlipHtml(data);
                await exportPackingHtmlPdf(html, `Packing_Slip_${dcNo}.pdf`);
            } else {
                const html = generateBoxLabelsHtml(data);
                const suffix = packageId ? `_Box` : `_All_Labels`;
                await exportPackingHtmlPdf(html, `Box_Label_${dcNo}${suffix}.pdf`);
            }
        } catch (err: any) {
            Toast.show({
                type: 'error',
                text1: err?.response?.data?.message || err?.message || 'Failed to export PDF.',
            });
        } finally {
            setPrintingKey(null);
        }
    };

    const toggleExpand = (pkgKey: string) => {
        setExpandedKeys((prev) => ({ ...prev, [pkgKey]: !prev[pkgKey] }));
    };

    const activeScanRow = scanRowIdx !== null ? boxRows[scanRowIdx] : null;
    const activeScanDcSerials = useMemo(() => {
        if (!activeScanRow) return [];
        return getDcScannedSerialsForKey(activeScanRow.key);
    }, [activeScanRow, getDcScannedSerialsForKey]);
    const otherBoxSerialMap = useMemo(
        () => getPackedInOtherBoxesMap(editingPkg ? String(editingPkg.package_id || editingPkg.temp_id || '') : null),
        [getPackedInOtherBoxesMap, editingPkg]
    );

    if (!isDraftMode && !dcId) return null;

    return (
        <Surface style={[inventoryStyles.summaryCard, styles.card]} elevation={1}>
            {/* Header */}
            <View style={styles.headerRow}>
                <View style={styles.headerTitleWrap}>
                    <MaterialCommunityIcons name="package-variant-closed" size={18} color={selectedTheme.primary} />
                    <Text style={styles.title}>{p.title || 'Packaging & Boxes'}</Text>
                </View>
                <Text style={styles.metaText}>
                    {p.boxes_label || 'Boxes'}: {totalBoxes} · {totalWeightKg.toFixed(3)} kg
                </Text>
            </View>

            {/* Action buttons */}
            <View style={styles.actionsWrap}>
                {totalBoxes > 0 && canPrint && (
                    <>
                        <TouchableOpacity
                            onPress={() => handlePrint('slip')}
                            disabled={Boolean(printingKey)}
                            style={[styles.outlineBtn, { borderColor: selectedTheme.primary }]}
                        >
                            {printingKey === 'slip_all' ? (
                                <ActivityIndicator size={14} color={selectedTheme.primary} />
                            ) : (
                                <MaterialCommunityIcons name="printer-outline" size={15} color={selectedTheme.primary} />
                            )}
                            <Text style={[styles.outlineBtnText, { color: selectedTheme.primary }]}>
                                {p.print_packing_slip || 'Packing Slip'}
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => handlePrint('labels')}
                            disabled={Boolean(printingKey)}
                            style={[styles.outlineBtn, { borderColor: selectedTheme.primary }]}
                        >
                            {printingKey === 'labels_all' ? (
                                <ActivityIndicator size={14} color={selectedTheme.primary} />
                            ) : (
                                <MaterialCommunityIcons name="label-outline" size={15} color={selectedTheme.primary} />
                            )}
                            <Text style={[styles.outlineBtnText, { color: selectedTheme.primary }]}>
                                {p.print_all_labels || 'All Labels'}
                            </Text>
                        </TouchableOpacity>
                    </>
                )}
                {canEdit && hasUnpacked && (
                    <TouchableOpacity
                        onPress={() => handleOpenNewBox(true)}
                        style={[styles.outlineBtn, { borderColor: selectedTheme.primary }]}
                    >
                        <MaterialCommunityIcons name="checkbox-marked-outline" size={15} color={selectedTheme.primary} />
                        <Text style={[styles.outlineBtnText, { color: selectedTheme.primary }]}>
                            {p.pack_remaining || 'Pack Remaining'}
                        </Text>
                    </TouchableOpacity>
                )}
                {canEdit && (
                    <TouchableOpacity
                        onPress={() => handleOpenNewBox(false)}
                        style={[styles.primaryBtn, { backgroundColor: selectedTheme.primary }]}
                    >
                        <MaterialCommunityIcons name="plus" size={15} color="#fff" />
                        <Text style={styles.primaryBtnText}>{p.add_box || 'Add Box'}</Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* Packing Progress strip */}
            {progress.length > 0 && (
                <View style={styles.progressBox}>
                    <Text style={styles.progressTitle}>{p.progress_title || 'Packing Progress (Optional)'}</Text>
                    <View style={styles.chipsWrap}>
                        {progress.map((pr) => {
                            const done = Number(pr.remaining_qty) <= 0 && Number(pr.dc_qty) > 0;
                            const partial = Number(pr.packed_qty) > 0 && Number(pr.remaining_qty) > 0;
                            return (
                                <View key={pr.key} style={styles.progressChip}>
                                    <Text style={styles.progressChipName} numberOfLines={1}>
                                        {pr.product_variant_name}
                                    </Text>
                                    <View
                                        style={[
                                            styles.badgePill,
                                            {
                                                backgroundColor: done ? '#DCFCE7' : partial ? '#FEF3C7' : '#E2E8F0',
                                            },
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.badgePillText,
                                                { color: done ? '#15803D' : partial ? '#B45309' : '#475569' },
                                            ]}
                                        >
                                            {pr.packed_qty}/{pr.dc_qty} {pr.uom_code || ''}
                                        </Text>
                                    </View>
                                    {!done && (
                                        <Text style={styles.remText}>
                                            ({p.remaining || 'Rem'}: {pr.remaining_qty})
                                        </Text>
                                    )}
                                </View>
                            );
                        })}
                    </View>
                </View>
            )}

            {/* Accordion Box List */}
            {loading ? (
                <View style={styles.centerPad}>
                    <ActivityIndicator size="small" color={selectedTheme.primary} />
                </View>
            ) : packages.length === 0 ? (
                <Text style={styles.emptyText}>
                    {p.empty_state || 'No boxes added yet. Packaging is optional — tap Add Box to pack items and print box labels.'}
                </Text>
            ) : (
                <View style={styles.boxesList}>
                    {packages.map((pkg: any) => {
                        const pkgKey = String(pkg.package_id || pkg.temp_id || pkg.box_no);
                        const isExpanded = Boolean(expandedKeys[pkgKey]);
                        const itemsList = Array.isArray(pkg.items) ? pkg.items : [];
                        const isPacked = pkg.status === 'PACKED';

                        return (
                            <View key={pkgKey} style={styles.boxCard}>
                                <TouchableOpacity
                                    activeOpacity={0.75}
                                    onPress={() => toggleExpand(pkgKey)}
                                    style={styles.boxHeader}
                                >
                                    <View style={styles.boxHeaderLeft}>
                                        <MaterialCommunityIcons
                                            name={isExpanded ? 'chevron-down' : 'chevron-right'}
                                            size={18}
                                            color="#475569"
                                        />
                                        <View style={{ flex: 1 }}>
                                            <View style={styles.boxTitleRow}>
                                                <Text style={styles.boxTitle}>
                                                    {p.box_label_title || 'BOX'} {pkg.box_no} {p.of_label || 'OF'} {totalBoxes}
                                                </Text>
                                                <Text style={styles.boxCode}>· {pkg.package_code}</Text>
                                                <View
                                                    style={[
                                                        styles.badgePill,
                                                        { backgroundColor: isPacked ? '#DCFCE7' : '#FEF3C7' },
                                                    ]}
                                                >
                                                    <Text
                                                        style={[
                                                            styles.badgePillText,
                                                            { color: isPacked ? '#15803D' : '#B45309' },
                                                        ]}
                                                    >
                                                        {isPacked ? (p.status_packed || 'PACKED') : (p.status_open || 'OPEN')}
                                                    </Text>
                                                </View>
                                            </View>
                                            <Text style={styles.boxSubMeta} numberOfLines={1}>
                                                {itemsList.length} {itemsList.length === 1 ? 'item' : 'items'}
                                                {pkg.weight_kg !== null && pkg.weight_kg !== undefined
                                                    ? ` · ${Number(pkg.weight_kg).toFixed(3)} kg`
                                                    : ''}
                                                {pkg.dimensions ? ` · ${pkg.dimensions}` : ''}
                                                {pkg.package_label ? ` · ${pkg.package_label}` : ''}
                                            </Text>
                                        </View>
                                    </View>

                                    <View style={styles.boxIconActions}>
                                        {canPrint && (
                                            <TouchableOpacity
                                                style={styles.iconBtn}
                                                disabled={Boolean(printingKey)}
                                                onPress={() => handlePrint('labels', pkg.package_id)}
                                                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                                            >
                                                {printingKey === `labels_${pkg.package_id}` ? (
                                                    <ActivityIndicator size={14} color={selectedTheme.primary} />
                                                ) : (
                                                    <MaterialCommunityIcons name="printer-outline" size={18} color="#334155" />
                                                )}
                                            </TouchableOpacity>
                                        )}
                                        {canEdit && (
                                            <>
                                                <TouchableOpacity
                                                    style={styles.iconBtn}
                                                    onPress={() => handleOpenEditBox(pkg)}
                                                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                                                >
                                                    <MaterialCommunityIcons name="pencil-outline" size={18} color={selectedTheme.primary} />
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    style={styles.iconBtn}
                                                    onPress={() => setDeleteTarget(pkg)}
                                                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                                                >
                                                    <MaterialCommunityIcons name="trash-can-outline" size={18} color="#DC2626" />
                                                </TouchableOpacity>
                                            </>
                                        )}
                                    </View>
                                </TouchableOpacity>

                                {isExpanded && (
                                    <View style={styles.boxBody}>
                                        <View style={styles.tableHeadRow}>
                                            <Text style={[styles.th, { flex: 1.6 }]}>{p.col_item || 'Product / Variant'}</Text>
                                            <Text style={[styles.th, { flex: 0.7 }]}>{p.col_qty || 'Qty'}</Text>
                                            <Text style={[styles.th, { flex: 1.2 }]}>{p.col_serials || 'Serials'}</Text>
                                        </View>
                                        {itemsList.map((it: any, idx: number) => {
                                            const serials = Array.isArray(it.serial_codes)
                                                ? it.serial_codes.map(getCodeText).filter(Boolean).join(', ')
                                                : '';
                                            return (
                                                <View key={it.package_item_id || idx} style={styles.tableRow}>
                                                    <Text style={[styles.td, { flex: 1.6, fontWeight: '600' }]}>
                                                        {it.product_variant_name || '-'}
                                                    </Text>
                                                    <Text style={[styles.td, { flex: 0.7 }]}>
                                                        {Number(it.qty || 0)} {it.uom_code || ''}
                                                    </Text>
                                                    <Text style={[styles.td, { flex: 1.2, fontSize: 11, color: '#475569' }]}>
                                                        {serials || '-'}
                                                    </Text>
                                                </View>
                                            );
                                        })}
                                        {pkg.remarks ? (
                                            <Text style={styles.boxRemarks}>
                                                <Text style={{ fontWeight: '700' }}>{p.remarks || 'Remarks'}: </Text>
                                                {pkg.remarks}
                                            </Text>
                                        ) : null}
                                    </View>
                                )}
                            </View>
                        );
                    })}
                </View>
            )}

            {/* Add / Edit Box Modal */}
            <BottomModal
                visible={boxModalVisible}
                onHide={() => {
                    if (scanRowIdx !== null || pendingSwap) return;
                    setBoxModalVisible(false);
                    setEditingPkg(null);
                }}
                onCancel={() => {
                    setBoxModalVisible(false);
                    setEditingPkg(null);
                }}
                onSubmit={handleSaveBox}
                loading={saving}
                title={
                    editingPkg
                        ? `${p.edit_box || 'Edit Box'} — BOX ${editingPkg.box_no}`
                        : (p.add_box || 'Add Box')
                }
                submitLabel={editingPkg ? (p.update_box || 'Update Box') : (p.save_box || 'Save Box')}
                cancelLabel={c?.cancel || 'Cancel'}
            >
                <View style={styles.modalGap}>
                    <TextInput
                        label={p.box_name_label || 'Box Label / Description'}
                        placeholder={p.box_name_placeholder || 'e.g. Fragile - Glass'}
                        value={boxLabel}
                        onChangeText={setBoxLabel}
                        mode="outlined"
                        dense
                        style={styles.input}
                        outlineStyle={styles.inputOutline}
                    />

                    <View style={styles.rowGap}>
                        <TextInput
                            label={p.weight_kg || 'Weight (kg)'}
                            placeholder="0.000"
                            value={weightKg}
                            onChangeText={setWeightKg}
                            keyboardType="decimal-pad"
                            mode="outlined"
                            dense
                            style={[styles.input, { flex: 1 }]}
                            outlineStyle={styles.inputOutline}
                        />
                        <TextInput
                            label={p.dimensions || 'Dimensions (L×W×H)'}
                            placeholder={p.dimensions_placeholder || 'e.g. 40x30x25 cm'}
                            value={dimensions}
                            onChangeText={setDimensions}
                            mode="outlined"
                            dense
                            style={[styles.input, { flex: 1.2 }]}
                            outlineStyle={styles.inputOutline}
                        />
                    </View>

                    <View>
                        <Text style={styles.fieldLabel}>{p.status || 'Status'}</Text>
                        <View style={styles.statusToggleRow}>
                            {(['OPEN', 'PACKED'] as const).map((st) => {
                                const active = boxStatus === st;
                                return (
                                    <TouchableOpacity
                                        key={st}
                                        onPress={() => setBoxStatus(st)}
                                        style={[
                                            styles.statusChip,
                                            active
                                                ? { backgroundColor: selectedTheme.primary, borderColor: selectedTheme.primary }
                                                : { backgroundColor: '#fff', borderColor: '#CBD5E1' },
                                        ]}
                                    >
                                        <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#fff' : '#334155' }}>
                                            {st === 'PACKED' ? (p.status_packed || 'Packed') : (p.status_open || 'Open')}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>

                    <TextInput
                        label={p.remarks || 'Remarks'}
                        placeholder={p.remarks_placeholder || 'Optional handling notes'}
                        value={remarks}
                        onChangeText={setRemarks}
                        mode="outlined"
                        dense
                        style={styles.input}
                        outlineStyle={styles.inputOutline}
                    />

                    <Text style={[styles.fieldLabel, { marginTop: 4 }]}>{p.col_item || 'Items in this Box'}</Text>
                    {boxRows.map((row, idx) => {
                        const qtyNum = Number(row.qty || 0);
                        const intOk = isIntegerQty(qtyNum);
                        const dcScanned = getDcScannedSerialsForKey(row.key);
                        return (
                            <View key={row.key} style={styles.editorItemCard}>
                                <Text style={styles.editorItemTitle}>{row.product_variant_name}</Text>
                                <Text style={styles.editorItemMeta}>
                                    {p.dc_qty || 'DC Qty'}: {row.dc_qty} {row.uom_code}
                                    {' · '}
                                    {p.other_boxes || 'Other Boxes'}: {row.other_boxes_qty}
                                    {' · '}
                                    {p.max_label || 'Max'}: {row.max_qty}
                                </Text>
                                {dcScanned.length > 0 && (
                                    <Text style={styles.dcScannedHint}>
                                        {p.dc_scanned_count || 'Scanned in DC'}: {dcScanned.length}
                                    </Text>
                                )}
                                {row.serial_codes.length > 0 && (
                                    <Text style={styles.selectedSerialsPreview}>
                                        {row.serial_codes.join(', ')}
                                    </Text>
                                )}
                                <View style={styles.editorItemControls}>
                                    <RNTextInput
                                        value={row.qtyText}
                                        onChangeText={(val) => handleQtyChange(idx, val)}
                                        placeholder="0"
                                        keyboardType={row.is_decimal_allow ? 'decimal-pad' : 'number-pad'}
                                        style={styles.qtyInput}
                                    />
                                    <TouchableOpacity
                                        disabled={!intOk}
                                        onPress={() => {
                                            setScanRowIdx(idx);
                                            setScanInput('');
                                            setScanError('');
                                        }}
                                        style={[
                                            styles.qrBtn,
                                            {
                                                opacity: intOk ? 1 : 0.4,
                                                borderColor: selectedTheme.primary,
                                            },
                                        ]}
                                    >
                                        <MaterialCommunityIcons name="qrcode-scan" size={16} color={selectedTheme.primary} />
                                        <Text style={[styles.qrBtnText, { color: selectedTheme.primary }]}>
                                            {row.serial_codes.length}{intOk ? `/${Math.round(qtyNum)}` : ''}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        );
                    })}
                </View>
            </BottomModal>

            {/* Serial Scanner Modal — also displays codes scanned in DC Item */}
            <BottomModal
                visible={scanRowIdx !== null && Boolean(activeScanRow)}
                onHide={() => {
                    if (pendingSwap) return;
                    setScanRowIdx(null);
                    setScanInput('');
                    setScanError('');
                }}
                onCancel={() => {
                    if (pendingSwap) return;
                    setScanRowIdx(null);
                    setScanInput('');
                    setScanError('');
                }}
                onSubmit={() => {
                    if (pendingSwap) return;
                    setScanRowIdx(null);
                    setScanInput('');
                    setScanError('');
                }}
                title={`${p.scan_serials || 'Scan Serial / IMEI'}`}
                submitLabel={c?.done || 'Done'}
                cancelLabel={c?.close || 'Close'}
            >
                {activeScanRow && (
                    <View style={styles.modalGap}>
                        <Text style={styles.editorItemTitle}>{activeScanRow.product_variant_name}</Text>
                        <Text style={styles.editorItemMeta}>
                            {p.scanned_label || 'Packed in this box'}: {activeScanRow.serial_codes.length} / {Math.round(Number(activeScanRow.qty || 0))}
                        </Text>

                        <View style={styles.scanRow}>
                            <RNTextInput
                                value={scanInput}
                                onChangeText={setScanInput}
                                placeholder={p.scan_placeholder || 'Scan or type serial / IMEI'}
                                onSubmitEditing={handleScanSubmit}
                                returnKeyType="done"
                                autoCapitalize="none"
                                autoCorrect={false}
                                style={[styles.qtyInput, { flex: 1, textAlign: 'left' }]}
                            />
                            <TouchableOpacity
                                onPress={handleScanSubmit}
                                disabled={scanBusy || !scanInput.trim() || activeScanRow.serial_codes.length >= Math.round(Number(activeScanRow.qty || 0))}
                                style={[
                                    styles.primaryBtn,
                                    {
                                        backgroundColor: selectedTheme.primary,
                                        height: 40,
                                        opacity: scanBusy || !scanInput.trim() ? 0.5 : 1,
                                    },
                                ]}
                            >
                                {scanBusy ? (
                                    <ActivityIndicator size={14} color="#fff" />
                                ) : (
                                    <Text style={styles.primaryBtnText}>{c?.add || 'Add'}</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                        {scanError ? <Text style={styles.errorText}>{scanError}</Text> : null}

                        {activeScanDcSerials.length > 0 && (
                            <View style={styles.progressBox}>
                                <Text style={styles.progressTitle}>
                                    {p.scanned_in_dc || 'Scanned in DC Item'} ({activeScanDcSerials.length})
                                </Text>
                                <View style={styles.chipsWrap}>
                                    {activeScanDcSerials.map((code) => {
                                        const inThisBox = activeScanRow.serial_codes.some((sc) => sc.toLowerCase() === code.toLowerCase());
                                        const inOtherBoxNo = otherBoxSerialMap[code.toLowerCase()];
                                        const disabled = inThisBox || Boolean(inOtherBoxNo) || activeScanRow.serial_codes.length >= Math.round(Number(activeScanRow.qty || 0));
                                        return (
                                            <TouchableOpacity
                                                key={code}
                                                disabled={disabled}
                                                onPress={() => handleQuickPickDcSerial(scanRowIdx as number, code)}
                                                style={[
                                                    styles.dcSerialChip,
                                                    {
                                                        borderColor: inThisBox ? '#16A34A' : (inOtherBoxNo ? '#CBD5E1' : selectedTheme.primary),
                                                        backgroundColor: inThisBox ? '#F0FDF4' : (inOtherBoxNo ? '#F1F5F9' : '#FFFFFF'),
                                                    },
                                                ]}
                                            >
                                                <Text
                                                    style={{
                                                        fontSize: 12,
                                                        fontWeight: '600',
                                                        color: inThisBox ? '#15803D' : (inOtherBoxNo ? '#64748B' : '#0F172A'),
                                                    }}
                                                >
                                                    {code}
                                                </Text>
                                                {inThisBox && <MaterialCommunityIcons name="check" size={13} color="#15803D" />}
                                                {inOtherBoxNo ? (
                                                    <Text style={{ fontSize: 11, color: '#64748B' }}>(Box {inOtherBoxNo})</Text>
                                                ) : null}
                                                {!inThisBox && !inOtherBoxNo && (
                                                    <MaterialCommunityIcons name="plus" size={13} color={selectedTheme.primary} />
                                                )}
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                            </View>
                        )}

                        <View style={styles.selectedListBox}>
                            <Text style={styles.progressTitle}>
                                {p.in_this_box || 'Selected in this Box'} ({activeScanRow.serial_codes.length})
                            </Text>
                            {activeScanRow.serial_codes.length === 0 ? (
                                <Text style={styles.emptyText}>
                                    {p.no_serials_in_box || 'No serial codes scanned for this item in this box.'}
                                </Text>
                            ) : (
                                activeScanRow.serial_codes.map((sc) => (
                                    <View key={sc} style={styles.serialListRow}>
                                        <Text style={{ fontSize: 13, color: '#0F172A', flex: 1 }}>{sc}</Text>
                                        <TouchableOpacity
                                            onPress={() => handleRemoveSerial(scanRowIdx as number, sc)}
                                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                                        >
                                            <MaterialCommunityIcons name="trash-can-outline" size={18} color="#DC2626" />
                                        </TouchableOpacity>
                                    </View>
                                ))
                            )}
                        </View>
                    </View>
                )}
            </BottomModal>

            {/* Serial Swap Warning Confirm Dialog */}
            <ConfirmDialog
                visible={Boolean(pendingSwap)}
                message={pendingSwap?.message || ''}
                onConfirm={confirmPendingSwap}
                onCancel={() => {
                    setPendingSwap(null);
                    setScanInput('');
                }}
            />

            {/* Delete Box Confirm Dialog */}
            <ConfirmDialog
                visible={Boolean(deleteTarget)}
                type="delete"
                message={
                    deleteTarget
                        ? (p.delete_confirm || `Delete Box ${deleteTarget.box_no} (${deleteTarget.package_code})? Assigned serial codes will remain reserved on this DC.`)
                        : ''
                }
                onConfirm={handleConfirmDeleteBox}
                onCancel={() => setDeleteTarget(null)}
            />
        </Surface>
    );
};

const styles = StyleSheet.create({
    card: {
        marginBottom: 12,
        padding: 12,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    headerTitleWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    title: {
        fontSize: 15,
        fontWeight: '700',
        color: '#0F172A',
    },
    metaText: {
        fontSize: 12,
        color: '#475569',
        fontWeight: '600',
    },
    actionsWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 10,
    },
    outlineBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 6,
        backgroundColor: '#fff',
    },
    outlineBtnText: {
        fontSize: 12,
        fontWeight: '600',
    },
    primaryBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 6,
    },
    primaryBtnText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '700',
    },
    progressBox: {
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 8,
        padding: 8,
        marginBottom: 10,
    },
    progressTitle: {
        fontSize: 11,
        fontWeight: '700',
        color: '#475569',
        marginBottom: 6,
    },
    chipsWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
    },
    progressChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 6,
        paddingHorizontal: 7,
        paddingVertical: 4,
        maxWidth: '100%',
    },
    progressChipName: {
        fontSize: 11,
        fontWeight: '600',
        color: '#0F172A',
        maxWidth: 150,
    },
    badgePill: {
        borderRadius: 10,
        paddingHorizontal: 6,
        paddingVertical: 2,
    },
    badgePillText: {
        fontSize: 10,
        fontWeight: '700',
    },
    remText: {
        fontSize: 10,
        color: '#64748B',
    },
    centerPad: {
        paddingVertical: 14,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 12,
        color: '#64748B',
        paddingVertical: 6,
    },
    boxesList: {
        gap: 8,
    },
    boxCard: {
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 8,
        backgroundColor: '#fff',
        overflow: 'hidden',
    },
    boxHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 10,
        paddingVertical: 9,
        backgroundColor: '#F8FAFC',
        gap: 8,
    },
    boxHeaderLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        flex: 1,
    },
    boxTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 5,
    },
    boxTitle: {
        fontSize: 12,
        fontWeight: '700',
        color: '#0F172A',
    },
    boxCode: {
        fontSize: 11,
        color: '#64748B',
    },
    boxSubMeta: {
        fontSize: 11,
        color: '#64748B',
        marginTop: 2,
    },
    boxIconActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    iconBtn: {
        padding: 3,
    },
    boxBody: {
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
        padding: 8,
    },
    tableHeadRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
        paddingBottom: 4,
        marginBottom: 4,
    },
    th: {
        fontSize: 11,
        fontWeight: '700',
        color: '#475569',
    },
    tableRow: {
        flexDirection: 'row',
        paddingVertical: 4,
        borderBottomWidth: 0.5,
        borderBottomColor: '#F1F5F9',
    },
    td: {
        fontSize: 12,
        color: '#0F172A',
        paddingRight: 4,
    },
    boxRemarks: {
        fontSize: 11,
        color: '#475569',
        marginTop: 6,
    },
    modalGap: {
        gap: 10,
    },
    rowGap: {
        flexDirection: 'row',
        gap: 8,
    },
    input: {
        backgroundColor: '#fff',
        height: 40,
    },
    inputOutline: {
        borderRadius: 10,
        borderColor: '#E2E8F0',
    },
    fieldLabel: {
        fontSize: 12,
        fontWeight: '700',
        color: '#334155',
        marginBottom: 4,
    },
    statusToggleRow: {
        flexDirection: 'row',
        gap: 8,
    },
    statusChip: {
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 8,
        borderWidth: 1,
    },
    editorItemCard: {
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 8,
        padding: 10,
        backgroundColor: '#F8FAFC',
        gap: 4,
    },
    editorItemTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: '#0F172A',
    },
    editorItemMeta: {
        fontSize: 11,
        color: '#64748B',
    },
    dcScannedHint: {
        fontSize: 11,
        color: '#0F766E',
        fontWeight: '600',
    },
    selectedSerialsPreview: {
        fontSize: 11,
        color: '#334155',
    },
    editorItemControls: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        marginTop: 6,
    },
    qtyInput: {
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 8,
        backgroundColor: '#fff',
        height: 38,
        minWidth: 96,
        paddingHorizontal: 10,
        fontSize: 13,
        color: '#0F172A',
        textAlign: 'center',
    },
    qrBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 10,
        height: 38,
        backgroundColor: '#fff',
    },
    qrBtnText: {
        fontSize: 12,
        fontWeight: '700',
    },
    scanRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    errorText: {
        fontSize: 12,
        color: '#DC2626',
    },
    dcSerialChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        borderWidth: 1,
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: 5,
    },
    selectedListBox: {
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 8,
        padding: 8,
        backgroundColor: '#fff',
    },
    serialListRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 6,
        borderBottomWidth: 0.5,
        borderBottomColor: '#E2E8F0',
    },
});

export default DcPackagingSection;
