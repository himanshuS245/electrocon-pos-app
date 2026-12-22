import React, { useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { TextInput, Surface, Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';

import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import { AppDispatch, currentScreenLangData, userTheme } from '@store';
import { theme } from '@theme';
import { Utils } from '@/src/services';
import { sumDecimals, toCurrency } from '@/src/helpers/decimalHelper';
import {
    getActiveChargeTypes,
    selectActiveChargeTypes,
} from '@/src/screens/charge_master/chargeMasterSlice';

export interface ChargeLineItem {
    charge_id?: string;
    charge_type_id: string | number | null;
    charge_name: string;
    amount: number | string | null;
    gst_percentage: number;
    gst_amount: number;
    total_amount: number | string | null;
    is_gst_applicable: number | boolean;
    account_id?: string | number | null;
    purchase_accounting_treatment?: 'EXPENSE' | 'INVENTORY_COST';
    is_gst_overridden?: boolean;
}

export interface AdditionalChargesResult {
    charges: ChargeLineItem[];
    total_charge: number;
    total_charge_gst: number;
    total_amount: number;
}

interface AdditionalChargesModalProps {
    visible: boolean;
    onHide: () => void;
    value?: ChargeLineItem[];
    onChange: (result: AdditionalChargesResult) => void;
    module?: 'SO' | 'PO';
    cartItems?: any[];
    maxCharges?: number;
    readonly?: boolean;
}

const DEFAULT_GST_RATES = [0, 0.25, 3, 5, 6, 8, 9, 12, 15, 18, 28];

export const AdditionalChargesModal: React.FC<AdditionalChargesModalProps> = ({
    visible,
    onHide,
    value = [],
    onChange,
    module = 'SO',
    cartItems = [],
    maxCharges = 10,
    readonly = false,
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData('charge_master')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;
    const selectedTheme = useSelector(userTheme);
    const activeChargeTypes = useSelector(selectActiveChargeTypes);

    const [chargesList, setChargesList] = useState<ChargeLineItem[]>([]);

    useEffect(() => {
        if (visible) {
            dispatch(getActiveChargeTypes());
        }
    }, [visible, dispatch]);

    // Compute highest GST rate from cart items
    const highestCartGstRate = useMemo(() => {
        if (!Array.isArray(cartItems) || cartItems.length === 0) return 0;
        const rates = cartItems.map((item) => {
            const igst = Number(item.igst_rate || item.igst_percent || 0);
            const cgst = Number(item.cgst_rate || item.cgst_percent || 0);
            const sgst = Number(item.sgst_rate || item.sgst_percent || 0);
            const gstRate = Number(item.gst_rate || item.tax_rate || item.gst_percentage || 0);
            if (igst > 0) return igst;
            if (cgst + sgst > 0) return cgst + sgst;
            if (gstRate > 0) return gstRate;
            return 0;
        });
        return Math.max(0, ...rates);
    }, [cartItems]);

    // Filter available charge types for current module (excluding already selected)
    const availableChargeOptions = useMemo(() => {
        if (!Array.isArray(activeChargeTypes)) return [];
        return activeChargeTypes
            .filter((item) => {
                const mode = (item.applicable_for || 'SALES').toUpperCase();
                const matchesModule = module === 'SO' ? mode === 'SALES' : mode === 'PURCHASE';
                const notSelected = !chargesList.some(
                    (sc) => String(sc.charge_type_id) === String(item.charge_type_id)
                );
                return matchesModule && notSelected;
            })
            .map((item) => ({
                label: `${item.title} (${item.is_gst_applicable ? 'GST' : 'No GST'})`,
                value: item.charge_type_id,
                ...item,
            }));
    }, [activeChargeTypes, module, chargesList]);

    // Dynamic GST options
    const gstOptions = useMemo(() => {
        const dynamicRates = new Set(DEFAULT_GST_RATES);
        if (highestCartGstRate > 0) dynamicRates.add(highestCartGstRate);
        const sorted = Array.from(dynamicRates).sort((a, b) => a - b);
        return sorted.map((rate) => ({
            label: `${rate}%`,
            value: rate,
        }));
    }, [highestCartGstRate]);

    // Initialize list when modal opens
    useEffect(() => {
        if (visible) {
            if (Array.isArray(value) && value.length > 0) {
                setChargesList(JSON.parse(JSON.stringify(value)));
            } else {
                setChargesList([]);
            }
        }
    }, [visible, value]);

    // Totals calculation
    const totals = useMemo(() => {
        const chargeAmts = chargesList.map((item) => Number(item.amount) || 0);
        const gstAmts = chargesList.map((item) => Number(item.gst_amount) || 0);
        const totalAmts = chargesList.map((item) => {
            const amt = Number(item.amount) || 0;
            const gstAmt = Number(item.gst_amount) || 0;
            return Number(item.total_amount) || sumDecimals([amt, gstAmt]);
        });

        return {
            total_charge: sumDecimals(chargeAmts),
            total_charge_gst: sumDecimals(gstAmts),
            total_amount: sumDecimals(totalAmts),
        };
    }, [chargesList]);

    const handleAddCharge = (val: any) => {
        if (chargesList.length >= maxCharges) return;
        const typeId = typeof val === 'object' && val !== null ? val.value : val;
        const selected = (activeChargeTypes || []).find(
            (item: any) => String(item.charge_type_id) === String(typeId)
        );
        if (!selected) return;

        const isGstApp = selected?.is_gst_applicable == 1 || selected?.is_gst_applicable === true;
        const defaultGst = isGstApp ? highestCartGstRate || 0 : 0;

        setChargesList((prev) => [
            ...prev,
            {
                charge_type_id: selected.charge_type_id,
                charge_name: selected.title || '',
                amount: '',
                gst_percentage: defaultGst,
                gst_amount: 0,
                total_amount: '',
                is_gst_applicable: isGstApp ? 1 : 0,
                account_id: (selected.purchase_account_id && !isNaN(Number(selected.purchase_account_id)))
                    ? Number(selected.purchase_account_id)
                    : (selected.sales_account_id && !isNaN(Number(selected.sales_account_id)))
                    ? Number(selected.sales_account_id)
                    : null,
                purchase_accounting_treatment: selected.purchase_accounting_treatment || 'EXPENSE',
                is_gst_overridden: false,
            },
        ]);
    };

    const handleRemoveRow = (index: number) => {
        setChargesList((prev) => prev.filter((_, i) => i !== index));
    };

    const handleAmountChange = (index: number, text: string) => {
        setChargesList((prev) => {
            const next = [...prev];
            const cleanText = text.replace(/[^0-9.]/g, '');
            const amt = cleanText === '' ? '' : cleanText;
            const numAmt = Number(amt) || 0;
            const gstRate = Number(next[index].gst_percentage) || 0;
            const isGstApp = next[index].is_gst_applicable == 1 || next[index].is_gst_applicable === true;
            const gstAmt = isGstApp ? toCurrency((numAmt * gstRate) / 100) : 0;
            const totAmt = numAmt > 0 ? sumDecimals([numAmt, gstAmt]) : '';

            next[index] = {
                ...next[index],
                amount: amt,
                gst_amount: gstAmt,
                total_amount: totAmt,
            };
            return next;
        });
    };

    const handleGstRateChange = (index: number, val: any) => {
        const rate = Number(typeof val === 'object' && val !== null ? val.value : val) || 0;
        setChargesList((prev) => {
            const next = [...prev];
            const amt = Number(next[index].amount) || 0;
            const gstAmt = toCurrency((amt * rate) / 100);
            const totAmt = amt > 0 ? sumDecimals([amt, gstAmt]) : '';

            next[index] = {
                ...next[index],
                gst_percentage: rate,
                gst_amount: gstAmt,
                total_amount: totAmt,
                is_gst_overridden: true,
            };
            return next;
        });
    };

    const handleConfirm = () => {
        const validCharges = chargesList.filter(
            (c) => c.charge_type_id && Number(c.amount || 0) > 0
        );
        onChange({
            charges: validCharges,
            total_charge: totals.total_charge,
            total_charge_gst: totals.total_charge_gst,
            total_amount: totals.total_amount,
        });
        onHide();
    };

    return (
        <BottomModal
            visible={visible}
            onHide={onHide}
            title={t?.additional_charges || 'Additional Charges'}
            onSubmit={handleConfirm}
            onCancel={onHide}
            submitLabel={c?.apply || 'Apply'}
            cancelLabel={c?.cancel || 'Cancel'}
        >
            <View style={styles.container}>
                {/* Search & Select Charge Type Dropdown */}
                {!readonly && chargesList.length < maxCharges && (
                    <View style={styles.selectContainer}>
                        <CustomDropdown
                            label={t?.select_charge || 'Select Charge Type'}
                            data={availableChargeOptions}
                            value={null}
                            onSelect={handleAddCharge}
                            placeholder={t?.select_charge || 'Search & Select Charge Type...'}
                            dense
                            containerStyle={styles.dropdownContainer}
                            style={styles.selectDropdown}
                            searchable
                        />
                    </View>
                )}

                {/* Selected Charges Card List */}
                {chargesList.length > 0 ? (
                    <View style={styles.cardsList}>
                        {chargesList.map((charge, idx) => (
                            <Surface key={idx} style={styles.card} elevation={1}>
                                {/* Card Header */}
                                <View style={styles.cardHeader}>
                                    <View style={styles.chargeInfo}>
                                        <Text style={styles.chargeName} numberOfLines={1}>
                                            {charge.charge_name}
                                        </Text>
                                        <Text style={styles.chargeSubtext}>
                                            {charge.is_gst_applicable ? (t?.gst_applicable || 'GST Applicable') : (t?.non_gst || 'Non-GST')}
                                        </Text>
                                    </View>
                                    {!readonly && (
                                        <TouchableOpacity
                                            onPress={() => handleRemoveRow(idx)}
                                            style={styles.removeBtn}
                                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                                        >
                                            <MaterialCommunityIcons
                                                name="delete-outline"
                                                size={18}
                                                color={theme.colors.error}
                                            />
                                        </TouchableOpacity>
                                    )}
                                </View>

                                <Divider style={styles.cardDivider} />

                                {/* Card Body: 3-Column Compact Grid */}
                                <View style={styles.cardBody}>
                                    {/* Col 1: Amount */}
                                    <View style={styles.colGroup}>
                                        <Text style={styles.colHeader}>{t?.amount || 'Amount'} (₹)</Text>
                                        <TextInput
                                            mode="outlined"
                                            dense
                                            keyboardType="decimal-pad"
                                            placeholder="0.00"
                                            value={String(charge.amount ?? '')}
                                            onChangeText={(text) => handleAmountChange(idx, text)}
                                            style={styles.input}
                                            outlineStyle={styles.inputOutline}
                                            editable={!readonly}
                                        />
                                    </View>

                                    {/* Col 2: GST Rate */}
                                    <View style={styles.colGroup}>
                                        <Text style={styles.colHeader}>{t?.gst_percentage || 'GST Percentage'}</Text>
                                        {charge.is_gst_applicable ? (
                                            <CustomDropdown
                                               
                                                data={gstOptions}
                                                value={charge.gst_percentage}
                                                onSelect={(item) => handleGstRateChange(idx, item)}
                                                placeholder="0%"
                                                dense
                                                disabled={readonly}
                                                containerStyle={styles.dropdownContainer}
                                                style={styles.colDropdown}
                                            />
                                        ) : (
                                            <View style={styles.readOnlyBox}>
                                                <Text style={styles.readOnlyText}>0%</Text>
                                            </View>
                                        )}
                                    </View>

                                    {/* Col 3: Calculated Total */}
                                    <View style={styles.colGroup}>
                                        <Text style={styles.colHeader}>{t?.total || 'Total'}</Text>
                                        <View style={styles.amountBox}>
                                            <Text
                                                style={[styles.amountText, { color: selectedTheme?.primary || theme.colors.primary }]}
                                                numberOfLines={1}
                                            >
                                                {Utils.NumberFormate(Number(charge.total_amount) || Number(charge.amount) || 0)}
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                            </Surface>
                        ))}
                    </View>
                ) : (
                    <View style={styles.emptyContainer}>
                        <MaterialCommunityIcons name="tag-plus-outline" size={36} color={theme.colors.outline} />
                        <Text style={styles.emptyText}>
                            {t?.no_charges_selected || 'No charges added yet. Select a charge type above.'}
                        </Text>
                    </View>
                )}

                {/* Compact Summary Total Row */}
                {chargesList.length > 0 && (
                    <View style={styles.totalRow}>
                        <View style={styles.totalCol}>
                            <Text style={styles.totalSubLabel}>{t?.charges || 'Charges'}</Text>
                            <Text style={styles.totalSubVal}>{Utils.NumberFormate(totals.total_charge)}</Text>
                        </View>
                        <View style={styles.totalDivider} />
                        <View style={styles.totalCol}>
                            <Text style={styles.totalSubLabel}>GST</Text>
                            <Text style={styles.totalSubVal}>{Utils.NumberFormate(totals.total_charge_gst)}</Text>
                        </View>
                        <View style={styles.totalDivider} />
                        <View style={styles.totalCol}>
                            <Text style={[styles.totalSubLabel, { color: selectedTheme?.primary || theme.colors.primary }]}>
                                {t?.gross_total || 'Net Total'}
                            </Text>
                            <Text style={[styles.totalGrandVal, { color: selectedTheme?.primary || theme.colors.primary }]}>
                                {Utils.RupeesDisplay(totals.total_amount)}
                            </Text>
                        </View>
                    </View>
                )}
            </View>
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    container: {
        gap: 6,
        paddingBottom: 0,
    },
    selectContainer: {
        marginBottom: 2,
    },
    dropdownContainer: {
        marginVertical: 0,
    },
    selectDropdown: {
        height: 38,
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        borderColor: theme.colors.outline,
    },
    cardsList: {
        gap: 6,
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        gap: 6,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    chargeInfo: {
        flex: 1,
    },
    chargeName: {
        fontSize: 13,
        fontWeight: '700',
        color: '#1E293B',
    },
    chargeSubtext: {
        fontSize: 10,
        color: '#64748B',
        marginTop: 1,
    },
    removeBtn: {
        padding: 2,
    },
    cardDivider: {
        backgroundColor: '#F1F5F9',
    },
    cardBody: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    colGroup: {
        flex: 1,
        gap: 2,
    },
    colHeader: {
        fontSize: 10,
        fontWeight: '600',
        color: '#64748B',
    },
    colDropdown: {
        height: 34,
        backgroundColor: '#FFFFFF',
        borderRadius: 6,
        borderColor: '#CBD5E1',
        paddingHorizontal: 6,
    },
    input: {
        height: 34,
        backgroundColor: '#FFFFFF',
        fontSize: 12,
    },
    inputOutline: {
        borderRadius: 6,
        borderColor: '#CBD5E1',
    },
    readOnlyBox: {
        height: 34,
        backgroundColor: '#F8FAFC',
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 6,
    },
    readOnlyText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#64748B',
    },
    amountBox: {
        height: 34,
        backgroundColor: '#F0F9FF',
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#BAE6FD',
        justifyContent: 'center',
        paddingHorizontal: 6,
    },
    amountText: {
        fontSize: 12,
        fontWeight: '800',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 18,
        gap: 6,
    },
    emptyText: {
        fontSize: 12,
        color: '#94A3B8',
        textAlign: 'center',
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 10,
        backgroundColor: '#F8FAFC',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginTop: 2,
    },
    totalCol: {
        flex: 1,
        alignItems: 'center',
    },
    totalDivider: {
        width: 1,
        height: 24,
        backgroundColor: '#E2E8F0',
    },
    totalSubLabel: {
        fontSize: 10,
        color: '#64748B',
        fontWeight: '600',
        marginBottom: 1,
    },
    totalSubVal: {
        fontSize: 12,
        fontWeight: '700',
        color: '#1E293B',
    },
    totalGrandVal: {
        fontSize: 13,
        fontWeight: '800',
    },
});

export default AdditionalChargesModal;
