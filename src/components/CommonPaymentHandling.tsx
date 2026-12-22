import React, { useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Checkbox } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import CustomDropdown from '@components/CustomDropdown';
import InputNumber from '@components/InputNumber';
import { theme } from '@theme';
import { Utils } from '@services';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { GetPendingCustomerAmount, GetPendingVendorAmount } from '../screens/accounts/coa/coaSlice';
import { AppDispatch, currentScreenLangData } from '@store';

interface PaymentRow {
    payment_mode: string;
    amount: number;
    payment_reference?: string;
    payment_reference_date?: Date;
    remarks?: string;
}

interface CommonPaymentHandlingProps {
    type?: 'SO' | 'PO';
    party_id: any;
    totalNetPayable: number;
    company_id?: any;
    onPaymentChange?: (payments: PaymentRow[], totalPaid: number, balance: number) => void;
    isViewMode?: boolean;
    initialPayments?: PaymentRow[];
    resetTrigger?: number;
    is_refund?: boolean;
    setIs_refund?: (val: boolean) => void;
    userHasToggled?: boolean;
    setUserHasToggled?: (val: boolean) => void;
}

const CommonPaymentHandling: React.FC<CommonPaymentHandlingProps> = ({
    type = 'SO',
    party_id,
    totalNetPayable = 0,
    company_id,
    onPaymentChange,
    isViewMode = false,
    initialPayments = [],
    resetTrigger = 0,
    is_refund = false,
    setIs_refund,
    userHasToggled: propUserHasToggled,
    setUserHasToggled: propSetUserHasToggled,
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const tSales = useSelector(currentScreenLangData('sales')) || {} as any;
    const tPurchase = useSelector(currentScreenLangData('purchase')) || {} as any;
    const tCommon = useSelector(currentScreenLangData('common')) || {} as any;
    const t = useMemo(() => ({
        ...tCommon,
        ...(type === 'PO' ? tPurchase : tSales),
        cash: (type === 'PO' ? tPurchase?.cash : tSales?.cash) || tPurchase?.cash || tSales?.cash || 'Cash',
        upi: (type === 'PO' ? tPurchase?.upi : tSales?.upi) || tPurchase?.upi || tSales?.upi || 'UPI',
    }), [type, tCommon, tPurchase, tSales]);

    // Flow 1: Component Initialization
    const getDefaultPaymentRow = (): PaymentRow => ({
        payment_mode: 'Cash',
        amount: 0,
        payment_reference: '',
        payment_reference_date: new Date(),
        remarks: ''
    });

    const getInitialPaymentState = () => (
        initialPayments.length > 0 ? initialPayments : [{ ...getDefaultPaymentRow() }]
    );

    const [payments, setPayments] = useState<PaymentRow[]>(getInitialPaymentState);
    const [partyAdvance, setPartyAdvance] = useState(0);
    const [localUserHasToggled, setLocalUserHasToggled] = useState(false);
    const userHasToggled = propUserHasToggled !== undefined ? propUserHasToggled : localUserHasToggled;
    const setUserHasToggled = propSetUserHasToggled !== undefined ? propSetUserHasToggled : setLocalUserHasToggled;

    const allModes = useMemo(() => [
        { label: t.cash || 'Cash', value: 'Cash' },
        { label: t.upi || 'UPI', value: 'UPI' },
    ], [t.cash, t.upi]);

    // Flow 2: Advance Amount Fetch
    useEffect(() => {
        if (party_id) {
            fetchPartyAdvance();
        } else {
            setPartyAdvance(0);
        }
    }, [party_id, type]);

    // Flow 3: Reset Handler
    useEffect(() => {
        if (resetTrigger > 0) {
            setPayments([{ ...getDefaultPaymentRow() }]);
            setPartyAdvance(0);
        }
    }, [resetTrigger]);

    const fetchPartyAdvance = async () => {
        try {
            const action = type === 'PO' ? GetPendingVendorAmount : GetPendingCustomerAmount;
            const res: any = await dispatch(action({
                party_id,
                ...(company_id ? { company_id } : {})
            }));

            if (res?.payload?.data?.summary?.advance) {
                setPartyAdvance(Math.abs(res.payload.data.summary.advance));
            } else {
                setPartyAdvance(0);
            }
        } catch (error) {
            console.error('Error fetching party advance:', error);
            setPartyAdvance(0);
        }
    };

    // Flow 3: Add Payment Row
    const handleAddRow = () => {
        const availableModes = allModes.filter(m => !payments.some(p => p.payment_mode === m.value));
        const nextMode = availableModes.length > 0 ? availableModes[0].value : 'Cash';
        setPayments([...payments, { ...getDefaultPaymentRow(), payment_mode: nextMode }]);
    };

    // Flow 5: Remove Payment Row
    const handleRemoveRow = (index: number) => {
        const updated = payments.filter((_, i) => i !== index);
        setPayments(updated);
    };

    // Flow 4: Edit Payment Row
    const handleChange = (index: number, field: keyof PaymentRow, value: any) => {
        const updated = [...payments];
        updated[index] = { ...updated[index], [field]: value };
        setPayments(updated);
    };

    // Flow 6: Summary Calculation
    const totalPaid = useMemo(() => {
        return payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    }, [payments]);

    const balance = useMemo(() => {
        return Math.max(0, totalNetPayable - totalPaid);
    }, [totalNetPayable, totalPaid]);

    const refundAmount = useMemo(() => {
        return Math.max(0, totalPaid - totalNetPayable);
    }, [totalNetPayable, totalPaid]);

    // Refund auto-toggle effect
    useEffect(() => {
        const isOverpaid = totalPaid > totalNetPayable;
        if (!isOverpaid) {
            setUserHasToggled(false);
            if (is_refund && setIs_refund) setIs_refund(false);
        } else if (!userHasToggled && setIs_refund && !is_refund) {
            setIs_refund(true);
        }
    }, [totalPaid, totalNetPayable, setIs_refund, is_refund, userHasToggled]);

    // Flow 7: Parent Synchronization
    useEffect(() => {
        if (onPaymentChange) {
            onPaymentChange(payments, totalPaid, balance);
        }
    }, [payments, totalPaid, balance]);

    return (
        <View style={styles.container}>
            <View style={styles.advanceRow}>
                <Text style={styles.advanceLabel}>{t.available_advance || 'Available Advance'}:</Text>
                <Text style={styles.advanceValue}>{Utils.RupeesDisplay(partyAdvance)}</Text>
            </View>

            <View style={styles.tableHeader}>
                <Text style={styles.tableTitle}>{t.payment_details || 'Payment Details'}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    {!isViewMode && totalPaid > totalNetPayable && (
                        <TouchableOpacity
                            style={{ flexDirection: 'row', alignItems: 'center' }}
                            onPress={() => {
                                setUserHasToggled(true);
                                if (setIs_refund) setIs_refund(!is_refund);
                            }}
                            activeOpacity={0.7}
                        >
                            <Checkbox
                                status={is_refund ? 'checked' : 'unchecked'}
                                onPress={() => {
                                    setUserHasToggled(true);
                                    if (setIs_refund) setIs_refund(!is_refund);
                                }}
                                disabled={isViewMode}
                                color="green"
                            />
                            <Text style={{ fontSize: 13, color: 'green', fontWeight: '600', marginRight: 4 }}>
                                {t.refund || 'Refund'}
                            </Text>
                        </TouchableOpacity>
                    )}
                    {!isViewMode && payments.length < allModes.length && (
                        <TouchableOpacity onPress={handleAddRow} style={styles.addButton}>
                            <MaterialCommunityIcons name="plus-circle-outline" size={24} color={theme.colors.primary} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <View style={styles.tableBody}>
                {payments.map((payment, index) => (
                    <View key={index} style={styles.paymentRow}>
                        <View style={styles.modeCol}>
                            <CustomDropdown
                                options={allModes.filter(m =>
                                    m.value === payment.payment_mode ||
                                    !payments.some(p => p.payment_mode === m.value)
                                )}
                                value={payment.payment_mode}
                                onSelect={(val) => handleChange(index, 'payment_mode', val)}
                                placeholder={t.mode || 'Mode'}
                                disabled={isViewMode}
                                dense={true}
                                containerStyle={{ marginVertical: 0, width: '100%' }}
                                style={{ height: 38, minHeight: 38, width: '100%' }}
                            />
                        </View>
                        <View style={styles.amountCol}>
                            <InputNumber
                                label=""
                                value={payment.amount}
                                onChangeText={(val: any) => handleChange(index, 'amount', val)}
                                placeholder={payment.payment_mode === 'Cash' ? (t.cash || 'Cash') : payment.payment_mode === 'UPI' ? (t.upi || 'UPI') : (t.amount || 'Amount')}
                                disabled={isViewMode}
                                dense={true}
                                style={{ height: 38, width: '100%', backgroundColor: '#fff' }}
                            />
                        </View>
                        {/* Flow 5 Condition */}
                        {!isViewMode && payments.length > 1 && (
                            <TouchableOpacity onPress={() => handleRemoveRow(index)} style={styles.removeBtn}>
                                <MaterialCommunityIcons name="delete-outline" size={24} color={theme.colors.error} />
                            </TouchableOpacity>
                        )}
                    </View>
                ))}
            </View>

            <View style={styles.summaryContainer}>
                <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>{t.total_payable || 'Total Payable'}</Text>
                    <Text style={styles.summaryValue}>{Utils.RupeesDisplay(totalNetPayable)}</Text>
                </View>
                <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>{t.total_paid || 'Total Paid'}</Text>
                    <Text style={[styles.summaryValue, { color: theme.colors.success }]}>{Utils.RupeesDisplay(totalPaid)}</Text>
                </View>
                <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>{t.balance_amount || 'Balance Amount'}</Text>
                    <Text style={[styles.summaryValue, { color: theme.colors.error }]}>{Utils.RupeesDisplay(balance)}</Text>
                </View>
                {totalPaid > totalNetPayable && (
                    <View style={styles.summaryItem}>
                        <Text style={styles.summaryLabel}>{t.refund_amount || 'Refund Amount'}</Text>
                        <Text style={[styles.summaryValue, { color: theme.colors.success }]}>{Utils.RupeesDisplay(refundAmount)}</Text>
                    </View>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginTop: 4,
        padding: 8,
        backgroundColor: '#fff',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: theme.colors.outline,
    },
    advanceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 6,
        paddingBottom: 4,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    advanceLabel: {
        fontSize: 13,
        color: '#64748B',
        fontWeight: '600',
    },
    advanceValue: {
        fontSize: 13,
        color: theme.colors.primary,
        fontWeight: '700',
    },
    tableHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    tableTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: theme.colors.secondary,
    },
    addButton: {
        padding: 2,
    },
    tableBody: {
        gap: 4,
        marginBottom: 6,
    },
    paymentRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    modeCol: {
        flex: 1,
    },
    amountCol: {
        flex: 1,
    },
    removeBtn: {
        padding: 2,
    },
    summaryContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        backgroundColor: '#F8FAFC',
        padding: 8,
        borderRadius: 8,
        gap: 4,
    },
    summaryItem: {
        flex: 1,
        minWidth: 70,
        alignItems: 'center',
    },
    summaryLabel: {
        fontSize: 11,
        color: '#64748B',
        marginBottom: 2,
        textAlign: 'center',
    },
    summaryValue: {
        fontSize: 13,
        fontWeight: '700',
        color: '#0F172A',
        textAlign: 'center',
    },
});

export default CommonPaymentHandling;
