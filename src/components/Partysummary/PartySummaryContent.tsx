import React from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { Utils } from '@constants/utils';
import { theme } from '@theme';
import { CommonStyles } from '@styles/common-styles';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface PartySummaryProps {
    type?: string;
    summary?: any;
    partyInfo?: any;
    orders?: any[];
    paymentHistory?: any[];
    t: any;
    c: any;
    party_details?: boolean;
    label?: string;
    dense?: boolean;
}

export const PartySummaryContent: React.FC<PartySummaryProps> = ({
    type,
    summary,
    partyInfo,
    orders = [],
    paymentHistory = [],
    t,
    c,
    party_details,
    dense = false,
}) => {
    //# Advance Amount (Always positive)
    let advanceAmount = Math.abs(Number(Number(summary?.advance || 0).toFixed(2)));
    let OutstandingAmount = summary?.total_outstanding_amount ? Number(summary?.total_outstanding_amount).toFixed(2) : '0';
    let InterestAmount = summary?.total_interest_amount ? Number(summary?.total_interest_amount).toFixed(2) : '0';
    let totalOutstanding = parseFloat(OutstandingAmount);

    const showInfo = (message: string) => {
        Toast.show({
            type: 'info',
            text1: message,
        });
    };

    const renderRow = (label: string, value: string | React.ReactNode, isLast = false, valueStyle = {}) => {
        return <View style={[styles.dataRow, dense && { paddingVertical: 4 }, isLast && { borderBottomWidth: 0 }]}>
            <Text style={[styles.rowLabel, dense && { fontSize: 12 }]}>{label}</Text>
            <View style={CommonStyles.rowAlignCenter}>
                {typeof value === 'string' ? (
                    <Text style={[styles.rowValue, dense && { fontSize: 12 }, valueStyle]}>{value == undefined || value == "undefined" || value == null ? "-" : value}</Text>
                ) : (
                    value == undefined ? "" : value
                )}
            </View>
        </View>;
    };

    return (
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
            <View style={[styles.card, dense && { padding: 6 }]}>
                {party_details && partyInfo && (
                    <View style={[styles.section, dense && { marginBottom: 8 }]}>
                        <Text style={[styles.sectionTitle, dense && { fontSize: 13, marginBottom: 4 }]}>{type === "GRN" ? t.vendor_details : t.customer_details}</Text>
                        <View style={[styles.infoBox, dense && { padding: 6 }]}>
                            {(partyInfo.vendor_name || partyInfo.customer_name) &&
                                renderRow(t.name + ":", partyInfo.vendor_name || partyInfo.customer_name)
                            }
                            {partyInfo.phone_no &&
                                renderRow((t.phone || "Phone") + ":", partyInfo.phone_no, true)
                            }
                        </View>
                    </View>
                )}

                {summary && (
                    <View style={[styles.section, dense && { marginBottom: 8 }]}>
                        <Text style={[styles.sectionTitle, dense && { fontSize: 13, marginBottom: 4 }]}>{c.party_summary}</Text>
                        <View style={[styles.infoBox, dense && { padding: 6 }]}>
                            {renderRow(
                                (type === "PO" ? t.pending_pos : type === "GRN" ? t.pending_grn_payments : t.pending_sos) + ":",
                                String(type === "PO" ? summary.total_pending_pos : type === "GRN" ? summary.total_pending_grn : summary.total_pending_sos)
                            )}
                            {renderRow(
                                t.advance_amount + ":",
                                Utils.RupeesDisplay(advanceAmount),
                                false,
                                { color: '#10B981' }
                            )}
                            {renderRow(
                                t.total_outstanding + ":",
                                <View style={CommonStyles.rowAlignCenter}>
                                    {type === "SO" && Number(InterestAmount) > 0 && (
                                        <MaterialCommunityIcons
                                            name="information-outline"
                                            size={16}
                                            color={theme.colors.primary}
                                            style={{ marginRight: 4 }}
                                            onPress={() => showInfo(`${Utils.RupeesDisplay(totalOutstanding - (InterestAmount as any))} + ${Utils.RupeesDisplay(InterestAmount)}`)}
                                        />
                                    )}
                                    <Text style={[styles.rowValue, dense && { fontSize: 12 }, { color: theme.colors.error }]}>
                                        {Utils.RupeesDisplay(totalOutstanding)}
                                    </Text>
                                </View>,
                                true
                            )}
                        </View>
                    </View>
                )}

                {orders.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>{type === "PO" ? t.pending_pos : type === "GRN" ? t.pending_grn_payments : t.pending_sos}</Text>
                        <View style={styles.cardList}>
                            {orders.map((order, idx) => (
                                <View key={idx} style={styles.itemCard}>
                                    <View style={styles.itemHeader}>
                                        <Text style={styles.itemNumber}>{order.number ?? order[type?.toLowerCase() + "_number"]}</Text>
                                        <TouchableOpacity
                                            onPress={() => type === "SO" && Number(order.total_interest_amount) > 0 && showInfo(`${Utils.RupeesDisplay(order.total_amount)} + ${Utils.RupeesDisplay(order.total_interest_amount)}`)}
                                            activeOpacity={0.7}
                                        >
                                            <Text style={styles.itemTotal}>
                                                {type === "SO" ? Utils.RupeesDisplay(order.total_with_interest) : Utils.RupeesDisplay(order.total_amount)}
                                                {type === "SO" && Number(order.total_interest_amount) > 0 && (
                                                    <MaterialCommunityIcons name="information-outline" size={14} color={theme.colors.secondary} style={{ marginLeft: 4 }} />
                                                )}
                                            </Text>
                                        </TouchableOpacity>
                                    </View>
                                    <View style={styles.itemSubHeader}>
                                        <Text style={styles.itemMeta}>{order.company_name || "N/A"} • {order.store_name || "N/A"}</Text>
                                    </View>
                                    <View style={styles.itemFooter}>
                                        <View style={styles.footerCol}>
                                            <Text style={styles.footerLabel}>{type === "GRN" ? c.paid : c.received}</Text>
                                            <TouchableOpacity
                                                onPress={() => type === "SO" && Number(order.interestAmountPaid) > 0 && showInfo(`${Utils.RupeesDisplay(order.amountPaid)} + ${Utils.RupeesDisplay(order.interestAmountPaid)}`)}
                                                activeOpacity={0.7}
                                            >
                                                <Text style={[styles.footerValue, { color: '#10B981' }]}>
                                                    {type === "SO" ? Utils.RupeesDisplay(order.paid_amount) : Utils.RupeesDisplay(order.paid_amount)}
                                                    {type === "SO" && Number(order.interestAmountPaid) > 0 && (
                                                        <MaterialCommunityIcons name="information-outline" size={12} color="#10B981" style={{ marginLeft: 4 }} />
                                                    )}
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                        <View style={styles.footerCol}>
                                            <Text style={styles.footerLabel}>{c.outstanding}</Text>
                                            <TouchableOpacity
                                                onPress={() => type === "SO" && Number(order.interest_amount) > 0 && showInfo(`${Utils.RupeesDisplay(order.amount_outstanding)} + ${Utils.RupeesDisplay(order.interest_amount)}`)}
                                                activeOpacity={0.7}
                                            >
                                                <Text style={[styles.footerValue, { color: theme.colors.error }]}>
                                                    {type === "SO" ? Utils.RupeesDisplay(order.outstanding_amount) : Utils.RupeesDisplay(order.outstanding_amount)}
                                                    {type === "SO" && Number(order.interest_amount) > 0 && (
                                                        <MaterialCommunityIcons name="information-outline" size={12} color={theme.colors.error} style={{ marginLeft: 4 }} />
                                                    )}
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {partyInfo && paymentHistory?.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>{c.payment_history}</Text>
                        <View style={styles.cardList}>
                            {paymentHistory.map((order, idx) => (
                                <View key={idx} style={styles.itemCard}>
                                    <View style={styles.itemHeader}>
                                        <Text style={styles.paymentAmount}>{Utils.RupeesDisplay(order?.amount_paid)}</Text>
                                        <View style={styles.modeBadge}>
                                            <Text style={styles.modeText}>{order?.mode_of_payment}</Text>
                                            {order?.mode_of_payment === 'Cheque' && order?.cheque_details && (
                                                <MaterialCommunityIcons
                                                    name="information-outline"
                                                    size={14}
                                                    color={theme.colors.primary}
                                                    style={{ marginLeft: 4 }}
                                                    onPress={() => showInfo(`Bank: ${order.cheque_details.bank_name || 'N/A'}, No: ${order.cheque_details.check_number || 'N/A'}`)}
                                                />
                                            )}
                                        </View>
                                    </View>
                                    <View style={styles.itemSubHeader}>
                                        <Text style={styles.itemMeta}>{order?.so_number || order?.grn_number} • {Utils.DateFormate(order?.payment_date)}</Text>
                                    </View>
                                    <Text style={styles.itemMeta}>{order?.company_name || "N/A"} - {order?.store_name || "N/A"}</Text>
                                    {Number(order?.cn_dn_amount || 0) > 0 && (
                                        <Text style={[styles.itemMeta, { color: '#0d47a1', fontWeight: '600', marginTop: 2 }]}>
                                            {c?.credit_debit_amount || t?.credit_debit_amount || "Credit / Debit Amount"}: {Utils.RupeesDisplay(order.cn_dn_amount)}
                                        </Text>
                                    )}
                                </View>
                            ))}
                        </View>
                    </View>
                )}
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: theme.spacing.m,
    },
    section: {
        marginBottom: theme.spacing.l,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: theme.colors.secondary,
        marginBottom: theme.spacing.s,
    },
    infoBox: {
        backgroundColor: '#F9FAFB',
        borderRadius: 8,
        padding: theme.spacing.s,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    dataRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    rowLabel: {
        fontSize: 14,
        color: '#6B7280',
    },
    rowValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111827',
    },
    table: {
        minWidth: 500,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 8,
        overflow: 'hidden',
    },
    tableHeader: {
        flexDirection: 'row',
        backgroundColor: '#F3F4F6',
        padding: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    headerText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#374151',
    },
    tableRow: {
        flexDirection: 'row',
        padding: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    cellText: {
        fontSize: 12,
        color: '#4B5563',
    },
    rightAlign: {
        textAlign: 'right',
    },
    cardList: {
        gap: theme.spacing.m,
    },
    itemCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 10,
        padding: theme.spacing.m,
        borderWidth: 1,
        borderColor: '#F3F4F6',
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    itemHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    itemNumber: {
        fontSize: 14,
        fontWeight: '700',
        color: theme.colors.onSurface,
    },
    itemTotal: {
        fontSize: 15,
        fontWeight: '800',
        color: theme.colors.secondary,
    },
    itemSubHeader: {
        marginBottom: 12,
    },
    itemMeta: {
        fontSize: 12,
        color: '#6B7280',
    },
    itemFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
    },
    footerCol: {
        alignItems: 'flex-start',
    },
    footerLabel: {
        fontSize: 10,
        color: '#9CA3AF',
        textTransform: 'uppercase',
        marginBottom: 2,
    },
    footerValue: {
        fontSize: 13,
        fontWeight: '700',
    },
    paymentAmount: {
        fontSize: 16,
        fontWeight: '800',
        color: '#10B981',
    },
    modeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    modeText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#4B5563',
    },
});
