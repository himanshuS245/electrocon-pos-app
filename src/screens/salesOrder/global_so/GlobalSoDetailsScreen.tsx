import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Surface, Divider, Menu } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import moment from 'moment';
import * as Print from 'expo-print';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import { AppDispatch, currentScreenLangData, setGlobalLoading, userTheme } from '@store';
import { Utils } from '@services';
import { theme } from '@theme';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { receipt_const } from '@/src/constants/common-constants';
import { useReceiptActions } from '@/src/hooks/useReceiptActions';
import { generateThermalPrint, generateSequentialThermalPrint } from '@/src/components/receipt/html/generateThermalPrint';
import ROUTES from '@/src/constants/route-constants';
import { getGlobalSaleOrderDetailsAction } from '../salesOrderSlice';
import VipDiscountInfo from '@components/VipDiscountInfo';
import { formatSignedRoundOff } from '@/src/helpers/decimalHelper';

export const buildThermalDataFromSO = (soData: any) => {
    const items = (soData?.sales_items || []).map((it: any) => ({
        qty: Number(it.quantity || it.qty || 0),
        particulars: it.product_variant_name || it.particulars || '',
        item_sub_total: Number(it.sub_total || 0),
        gst_rate: Number(it.gst_rate || 0),
        hsn_code: it.hsn_code || it.hsn || '',
        rate: Number(it.unit_price || it.selling_price || 0),
        taxable_amt: Number(it.taxable_amt || 0),
        cgst_price: Number(it.cgst_amt || it.cgst_price || 0),
        sgst_price: Number(it.sgst_amt || it.sgst_price || 0),
        igst_price: Number(it.igst_amt || it.igst_price || 0),
        cgst_rate: Number(it.cgst_rate || 0),
        sgst_rate: Number(it.sgst_rate || 0),
        igst_rate: Number(it.igst_rate || 0),
        value: Number(it.total_price || it.total || 0),
        discount_amt: Number(it.discount_amt || 0),
        vip_discount_amt: Number(it.vip_discount_amt || 0),
    }));

    return {
        items,
        totalDiscount: Number(soData?.discount_amt || 0),
        so_total_price: Number(soData?.so_total_price || 0),
        so_sub_total: Number(soData?.so_sub_total || 0),
        sub_total: Number(soData?.so_total_price || soData?.so_sub_total || soData?.sub_total || 0),
        savings: Number(soData?.discount_amt || 0),
        special_discount: Number(soData?.very_special_discount_amt || 0),
        special_discount_type: soData?.very_special_discount_type,
        special_discount_value: soData?.very_special_discount_value,
        special_discount_on: soData?.very_special_discount_on,
        totalCharge: Number(soData?.total_charge || 0),
        total_charge_gst: Number(soData?.total_charge_gst || 0),
        charges: Array.isArray(soData?.charges) ? soData.charges : [],
        total_taxable: Number(soData?.taxable_amt || soData?.total_taxable_amt || 0),
        total_cgst: Number(soData?.cgst_amt || soData?.total_cgst_amt || 0),
        total_sgst: Number(soData?.sgst_amt || soData?.total_sgst_amt || 0),
        total_igst: Number(soData?.igst_amt || soData?.total_igst_amt || 0),
        grand_total: Number(soData?.so_net_payable || 0),
        company_name: soData?.company_name,
        customer_name: soData?.customer_name,
        phone_no: soData?.phone_no,
        store_name: soData?.store_name,
        store_address: `${soData?.store_line1 || ''}, ${soData?.store_line2 || ''}, ${soData?.store_city || ''}, ${soData?.store_state || ''}-${soData?.store_zipcode || ''}`.replace(/(, )+/g, ', ').trim(),
        store_gstin: soData?.store_gstin,
        store_phone: soData?.store_phone,
        bill_no: soData?.so_number,
        date: soData?.so_date || soData?.created_on,
        cashier: soData?.created_by_name || soData?.sales_person_name || 'ADMIN',
        sales_person_name: soData?.sales_person_name || soData?.created_by_name || 'ADMIN',
        sales_person_phone: soData?.sales_person_phone || soData?.created_by_phone || '',
        discountedAmount: Number(soData?.so_net_payable || 0),
        due_date: soData?.due_date,
        total_payable: Number(soData?.so_net_payable || 0),
        bankDetails: soData?.bankDetails || (soData?.company_bank_data?.[0]) || (soData?.store_bank_data?.[0]) || null,
    };
};

const GlobalSoDetailsScreen: React.FC = () => {
    const { so_ids } = useLocalSearchParams<{ so_ids?: string }>();
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const selectedTheme = useSelector(userTheme);

    const t = useSelector(currentScreenLangData('sales')) || {} as any;
    const c = useSelector(currentScreenLangData('common')) || {} as any;

    const [soList, setSoList] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isPrintingThermal, setIsPrintingThermal] = useState(false);
    const [menuVisibleId, setMenuVisibleId] = useState<string | number | null>(null);

    const { downloadReceipt, isDownloading } = useReceiptActions({
        onError: (error: any) => {
            Toast.show({
                type: 'error',
                text1: t.error || c.error || 'Error',
                text2: error?.message || t.unable_print_receipt || 'Unable to print receipt',
            });
        },
    });

    const fetchDetails = useCallback(async () => {
        const rawIds = so_ids || '';
        const idList = rawIds.split(',').map((s) => s.trim()).filter(Boolean);

        if (idList.length === 0) {
            setLoading(false);
            return;
        }

        setLoading(true);
        try {
            const res = await dispatch(getGlobalSaleOrderDetailsAction({ so_ids: idList }));
            if (getGlobalSaleOrderDetailsAction.fulfilled.match(res)) {
                setSoList(res.payload?.data || []);
            } else {
                Toast.show({
                    type: 'error',
                    text1: t.error || c.error || 'Error',
                    text2: String(res.payload) || t.failed_load_so_details || 'Failed to load Sales Order details',
                });
            }
        } finally {
            setLoading(false);
        }
    }, [dispatch, so_ids, t, c]);

    useEffect(() => {
        fetchDetails();
    }, [fetchDetails]);

    const handleDownloadSingle = (soId: string | number) => {
        downloadReceipt({
            type: receipt_const[2].type,
            id: soId,
            includeImage: false,
            itemKey: 'sales_items',
            productIdKey: 'product_id',
            productNameKey: 'product_variant_name',
            translationKeys: t,
        });
    };

    const handlePrintA4Single = (soId: string | number) => {
        setMenuVisibleId(null);
        downloadReceipt({
            type: receipt_const[2].type,
            id: soId,
            includeImage: false,
            itemKey: 'sales_items',
            productIdKey: 'product_id',
            productNameKey: 'product_variant_name',
            templateType: 'standard',
            translationKeys: t,
            isPrint: true,
        });
    };

    const handleThermalPrintSingle = async (so: any) => {
        setMenuVisibleId(null);
        try {
            setIsPrintingThermal(true);
            const thermalData = buildThermalDataFromSO(so);
            const fullHtml = generateThermalPrint({
                data: thermalData,
                translationKeys: t,
            });
            await Print.printAsync({ html: fullHtml });
        } catch (error: any) {
            Toast.show({
                type: 'error',
                text1: t.error || c.error || 'Error',
                text2: error?.message || t.unable_print_receipt || 'Unable to print receipt',
            });
        } finally {
            setIsPrintingThermal(false);
        }
    };

    const handlePrintThermalAll = async () => {
        if (!soList || soList.length === 0) return;
        try {
            setIsPrintingThermal(true);
            const fullHtml = generateSequentialThermalPrint({
                soList,
                buildDataFn: buildThermalDataFromSO,
                translationKeys: t,
            });
            await Print.printAsync({ html: fullHtml });
        } catch (error: any) {
            Toast.show({
                type: 'error',
                text1: t.error || c.error || 'Error',
                text2: error?.message || t.unable_print_receipt || 'Unable to print receipts',
            });
        } finally {
            setIsPrintingThermal(false);
        }
    };

    return (
        <PageContainer
            title={t.global_so_details || 'Global Sales Order Details'}
            rightAction={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <TouchableOpacity
                        style={[localStyles.thermalAllBtn, { borderColor: selectedTheme.primary }]}
                        onPress={handlePrintThermalAll}
                        disabled={loading || soList.length === 0 || isDownloading || isPrintingThermal}
                    >
                        {isPrintingThermal ? (
                            <ActivityIndicator size="small" color={selectedTheme.primary} />
                        ) : (
                            <MaterialCommunityIcons name="printer" size={16} color={selectedTheme.primary} />
                        )}
                        <Text style={[localStyles.thermalAllText, { color: selectedTheme.primary }]}>
                            {t.thermal_print_all || 'Print Thermal All'}
                        </Text>
                    </TouchableOpacity>
                </View>
            }
        >
            <ScrollView
                style={localStyles.container}
                contentContainerStyle={localStyles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {loading ? (
                    <View style={localStyles.loadingContainer}>
                        <ActivityIndicator size="large" color={selectedTheme.primary} />
                        <Text style={{ marginTop: 12, color: '#64748B' }}>{c.loading || 'Loading details...'}</Text>
                    </View>
                ) : soList.length === 0 ? (
                    <Surface style={localStyles.emptyCard} elevation={1}>
                        <MaterialCommunityIcons name="file-document-outline" size={48} color="#94A3B8" />
                        <Text style={localStyles.emptyText}>{t.no_so_found || 'No Sales Orders found'}</Text>
                        <TouchableOpacity
                            style={[localStyles.backBtn, { backgroundColor: selectedTheme.primary }]}
                            onPress={() => router.replace(ROUTES.MAIN.SALES as any)}
                        >
                            <Text style={localStyles.backBtnText}>{t.back_to_sales || 'Back to Sales Orders'}</Text>
                        </TouchableOpacity>
                    </Surface>
                ) : (
                    <View style={{ gap: 16 }}>
                        {soList.map((so: any, idx: number) => {
                            const items = so.sales_items || [];
                            const isSameState = so?.isSameState ?? (
                                (so?.billing_state && so?.store_state)
                                    ? so.billing_state.toString().toLowerCase().trim() === so.store_state.toString().toLowerCase().trim()
                                    : true
                            );

                            const cgstTotal = Number(so.cgst_amt || so.total_cgst_amt || 0) || items.reduce((acc: number, it: any) => acc + Number(it.cgst_amt || 0), 0);
                            const sgstTotal = Number(so.sgst_amt || so.total_sgst_amt || 0) || items.reduce((acc: number, it: any) => acc + Number(it.sgst_amt || 0), 0);
                            const igstTotal = Number(so.igst_amt || so.total_igst_amt || 0) || items.reduce((acc: number, it: any) => acc + Number(it.igst_amt || 0), 0);
                            const taxableTotal = Number(so.taxable_amt || so.total_taxable_amt || 0) || items.reduce((acc: number, it: any) => acc + Number(it.taxable_amt || 0), 0);

                            return (
                                <Surface key={so.so_id || idx} style={localStyles.soCard} elevation={2}>
                                    {/* Card Header */}
                                    <View style={localStyles.cardHeader}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={[localStyles.soNumber, { color: selectedTheme.primary }]}>
                                                {so.so_number || `Sales Order #${idx + 1}`}
                                            </Text>
                                            <Text style={localStyles.soMeta}>
                                                {t.store || 'Store'}: <Text style={{ fontWeight: '600' }}>{so.store_name || 'N/A'}</Text> | {t.date || 'Date'}: <Text style={{ fontWeight: '600' }}>{so.so_date ? moment(so.so_date).format('DD/MM/YYYY') : moment(so.created_on).format('DD/MM/YYYY')}</Text>
                                            </Text>
                                        </View>

                                        {/* Action buttons */}
                                        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                                            {/* Download Receipt */}
                                            <TouchableOpacity
                                                style={[localStyles.iconActionButton, { borderColor: selectedTheme.primary }]}
                                                onPress={() => handleDownloadSingle(so.so_id)}
                                                disabled={isDownloading}
                                            >
                                                <MaterialCommunityIcons name="download" size={18} color={selectedTheme.primary} />
                                            </TouchableOpacity>

                                            {/* Print Menu */}
                                            <Menu
                                                visible={menuVisibleId === so.so_id}
                                                onDismiss={() => setMenuVisibleId(null)}
                                                anchor={
                                                    <TouchableOpacity
                                                        style={[localStyles.iconActionButton, { borderColor: selectedTheme.primary }]}
                                                        onPress={() => setMenuVisibleId(so.so_id)}
                                                    >
                                                        <MaterialCommunityIcons name="printer" size={18} color={selectedTheme.primary} />
                                                    </TouchableOpacity>
                                                }
                                            >
                                                <Menu.Item
                                                    onPress={() => handlePrintA4Single(so.so_id)}
                                                    title={t.print_a4 || 'Print A4'}
                                                    leadingIcon="file-pdf-box"
                                                />
                                                <Menu.Item
                                                    onPress={() => handleThermalPrintSingle(so)}
                                                    title={t.print_thermal || 'Thermal Print'}
                                                    leadingIcon="receipt"
                                                />
                                            </Menu>
                                        </View>
                                    </View>

                                    <Divider style={{ marginVertical: 8 }} />

                                    {/* Customer Info */}
                                    <View style={localStyles.customerInfoRow}>
                                        <View style={localStyles.customerInfoCol}>
                                            <Text style={localStyles.infoLabel}>{t.customer || 'Customer'}</Text>
                                            <Text style={localStyles.infoValue}>{so.customer_name || 'N/A'}</Text>
                                        </View>
                                        <View style={localStyles.customerInfoCol}>
                                            <Text style={localStyles.infoLabel}>{t.phone || 'Phone'}</Text>
                                            <Text style={localStyles.infoValue}>{so.phone_no || 'N/A'}</Text>
                                        </View>
                                        <View style={localStyles.customerInfoCol}>
                                            <Text style={localStyles.infoLabel}>{t.gstin || 'GSTIN'}</Text>
                                            <Text style={localStyles.infoValue}>{so.customer_gstin || so.gstin || 'N/A'}</Text>
                                        </View>
                                    </View>

                                    <Divider style={{ marginVertical: 8 }} />

                                    {/* Items List */}
                                    <View style={{ marginBottom: 10 }}>
                                        <Text style={localStyles.itemsTitle}>
                                            {t.items || 'Items'} ({items.length})
                                        </Text>

                                        {items.map((item: any, itemIdx: number) => {
                                            const cgstAmt = Number(item.cgst_amt || 0);
                                            const sgstAmt = Number(item.sgst_amt || 0);
                                            const igstAmt = Number(item.igst_amt || 0);

                                            return (
                                                <View key={item.so_item_id || itemIdx} style={localStyles.itemRow}>
                                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                                        <View style={{ flex: 1, marginRight: 8 }}>
                                                            <Text style={localStyles.itemName}>
                                                                {itemIdx + 1}. {item.product_variant_name || item.product_name || 'N/A'}
                                                            </Text>
                                                            <Text style={localStyles.itemSubText}>
                                                                {item.uom_code || item.uom_name || '-'} | {t.rate || 'Rate'}: {Utils.RupeesDisplay(item.unit_price || item.selling_price || 0)} x {item.quantity}
                                                            </Text>
                                                        </View>
                                                        <Text style={localStyles.itemTotal}>
                                                            {Utils.RupeesDisplay(item.net_payable || item.total_price || item.total || 0)}
                                                        </Text>
                                                    </View>

                                                    {/* Tax & Discount line */}
                                                    <View style={localStyles.itemTaxRow}>
                                                        <Text style={localStyles.itemTaxText}>
                                                            {t.taxable || 'Taxable'}: {Utils.RupeesDisplay(item.taxable_amt || 0)}
                                                        </Text>
                                                        {Number(item.discount_amt) > 0 && (
                                                            <Text style={[localStyles.itemTaxText, { color: '#10B981' }]}>
                                                                {t.disc || 'Disc'}: -{Utils.RupeesDisplay(item.discount_amt)}
                                                            </Text>
                                                        )}
                                                        {Number(item.vip_discount_amt || 0) > 0 && (
                                                            <Text style={[localStyles.itemTaxText, { color: theme.colors.error }]}>
                                                                {t.vip_discount || 'VIP'}: -{Utils.RupeesDisplay(item.vip_discount_amt)}
                                                            </Text>
                                                        )}
                                                        {isSameState ? (
                                                            <>
                                                                {cgstAmt > 0 && (
                                                                    <Text style={localStyles.itemTaxText}>
                                                                        {t.cgst || 'CGST'} ({item.cgst_rate || (Number(item.gst_rate) / 2 || 0)}%): {Utils.RupeesDisplay(cgstAmt)}
                                                                    </Text>
                                                                )}
                                                                {sgstAmt > 0 && (
                                                                    <Text style={localStyles.itemTaxText}>
                                                                        {t.sgst || 'SGST'} ({item.sgst_rate || (Number(item.gst_rate) / 2 || 0)}%): {Utils.RupeesDisplay(sgstAmt)}
                                                                    </Text>
                                                                )}
                                                            </>
                                                        ) : (
                                                            <>
                                                                {igstAmt > 0 && (
                                                                    <Text style={localStyles.itemTaxText}>
                                                                        {t.igst || 'IGST'} ({item.igst_rate || item.gst_rate || 0}%): {Utils.RupeesDisplay(igstAmt)}
                                                                    </Text>
                                                                )}
                                                            </>
                                                        )}
                                                    </View>
                                                </View>
                                            );
                                        })}
                                    </View>

                                    {/* Order Summary Card */}
                                    <View style={localStyles.summaryContainer}>
                                        {(() => {
                                            const isBeforeTaxVip = so.very_special_discount_on === 'before_tax';
                                            const hasRoundOff = so.round_off !== undefined && so.round_off !== null && Number(so.round_off) !== 0;
                                            return (
                                                <>
                                                    <View style={localStyles.summaryLine}>
                                                        <Text style={localStyles.summaryLabel}>{t.sub_total || 'Sub Total'}:</Text>
                                                        <Text style={localStyles.summaryValue}>
                                                            {Utils.RupeesDisplay(so.so_total_price || (taxableTotal + Number(so.discount_amt || 0)))}
                                                        </Text>
                                                    </View>

                                                    {Number(so.discount_amt) > 0 && (
                                                        <View style={localStyles.summaryLine}>
                                                            <Text style={[localStyles.summaryLabel, { color: '#10B981' }]}>{t.item_discount || t.discount || 'Discount'}:</Text>
                                                            <Text style={[localStyles.summaryValue, { color: '#10B981' }]}>-{Utils.RupeesDisplay(so.discount_amt)}</Text>
                                                        </View>
                                                    )}

                                                    {isBeforeTaxVip && Number(so.very_special_discount_amt) > 0 && (
                                                        <View style={localStyles.summaryLine}>
                                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                                <Text style={[localStyles.summaryLabel, { color: theme.colors.error }]}>
                                                                    {t.vip_discount || 'VIP Discount'} ({t.before_tax || 'Before Tax'}):
                                                                </Text>
                                                                <VipDiscountInfo />
                                                            </View>
                                                            <Text style={[localStyles.summaryValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(so.very_special_discount_amt)}</Text>
                                                        </View>
                                                    )}

                                                    <View style={localStyles.summaryLine}>
                                                        <Text style={localStyles.summaryLabel}>{t.taxable_amt || 'Taxable Amount'}:</Text>
                                                        <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(taxableTotal)}</Text>
                                                    </View>

                                                    {cgstTotal > 0 && (
                                                        <View style={localStyles.summaryLine}>
                                                            <Text style={localStyles.summaryLabel}>{t.cgst || 'CGST'}:</Text>
                                                            <Text style={localStyles.summaryValue}>+{Utils.RupeesDisplay(cgstTotal)}</Text>
                                                        </View>
                                                    )}

                                                    {sgstTotal > 0 && (
                                                        <View style={localStyles.summaryLine}>
                                                            <Text style={localStyles.summaryLabel}>{t.sgst || 'SGST'}:</Text>
                                                            <Text style={localStyles.summaryValue}>+{Utils.RupeesDisplay(sgstTotal)}</Text>
                                                        </View>
                                                    )}

                                                    {igstTotal > 0 && (
                                                        <View style={localStyles.summaryLine}>
                                                            <Text style={localStyles.summaryLabel}>{t.igst || 'IGST'}:</Text>
                                                            <Text style={localStyles.summaryValue}>+{Utils.RupeesDisplay(igstTotal)}</Text>
                                                        </View>
                                                    )}

                                                    <View style={[localStyles.summaryLine, { borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 4 }]}>
                                                        <Text style={[localStyles.summaryLabel, { fontWeight: '700' }]}>{t.total || 'Total'}:</Text>
                                                        <Text style={[localStyles.summaryValue, { fontWeight: '700' }]}>
                                                            {Utils.RupeesDisplay(so.so_sub_total || (taxableTotal + cgstTotal + sgstTotal + igstTotal))}
                                                        </Text>
                                                    </View>

                                                    {!isBeforeTaxVip && Number(so.very_special_discount_amt) > 0 && (
                                                        <View style={localStyles.summaryLine}>
                                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                                <Text style={[localStyles.summaryLabel, { color: theme.colors.error }]}>
                                                                    {t.vip_discount || 'VIP Discount'} ({t.after_tax || 'After Tax'}):
                                                                </Text>
                                                                <VipDiscountInfo />
                                                            </View>
                                                            <Text style={[localStyles.summaryValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(so.very_special_discount_amt)}</Text>
                                                        </View>
                                                    )}

                                                    {/* Charge Breakdown: Net → GST → Gross (mirrors thermal receipt) */}
                                                    {Number(so.total_charge) > 0 && (() => {
                                                        const chargesArr = Array.isArray(so.charges) ? so.charges : [];
                                                        const chargeNet = chargesArr.length > 0
                                                            ? chargesArr.reduce((s: number, c: any) => s + Number(c.amount || 0), 0)
                                                            : Math.max(0, Number(so.total_charge) - Number(so.total_charge_gst || 0));
                                                        const chargeGst = Number(so.total_charge_gst || 0) ||
                                                            chargesArr.reduce((s: number, c: any) => s + Number(c.gst_amount || 0), 0);
                                                        const chargeGross = Number(so.total_charge);
                                                        return (
                                                            <>
                                                                <View style={localStyles.summaryLine}>
                                                                    <Text style={localStyles.summaryLabel}>{t.total_charges || 'Total Charges (Net)'}:</Text>
                                                                    <Text style={localStyles.summaryValue}>+{Utils.RupeesDisplay(chargeNet)}</Text>
                                                                </View>
                                                                {chargeGst > 0 && (
                                                                    <View style={localStyles.summaryLine}>
                                                                        <Text style={localStyles.summaryLabel}>{t.total_charge_gst || 'Total Charge GST'}:</Text>
                                                                        <Text style={localStyles.summaryValue}>+{Utils.RupeesDisplay(chargeGst)}</Text>
                                                                    </View>
                                                                )}
                                                                <View style={localStyles.summaryLine}>
                                                                    <Text style={[localStyles.summaryLabel, { fontWeight: '700' }]}>{t.gross_total || 'Total Gross'}:</Text>
                                                                    <Text style={[localStyles.summaryValue, { fontWeight: '700' }]}>+{Utils.RupeesDisplay(chargeGross)}</Text>
                                                                </View>
                                                            </>
                                                        );
                                                    })()}

                                                    {hasRoundOff && (
                                                        <View style={localStyles.summaryLine}>
                                                            <Text style={localStyles.summaryLabel}>{t.round_off || 'Round Off'}:</Text>
                                                            <Text style={localStyles.summaryValue}>{formatSignedRoundOff(so.round_off, Utils.RupeesDisplay)}</Text>
                                                        </View>
                                                    )}

                                                    <View style={[localStyles.summaryLine, { borderTopWidth: 1, borderTopColor: '#CBD5E1', paddingTop: 6, marginTop: 4 }]}>
                                                        <Text style={[localStyles.summaryLabel, { fontWeight: '800', fontSize: 15 }]}>{t.net_payable || 'Net Payable'}:</Text>
                                                        <Text style={[localStyles.summaryValue, { fontWeight: '800', fontSize: 16, color: selectedTheme.primary }]}>
                                                            {Utils.RupeesDisplay(so.so_net_payable || 0)}
                                                        </Text>
                                                    </View>
                                                </>
                                            );
                                        })()}
                                    </View>
                                </Surface>
                            );
                        })}
                    </View>
                )}
            </ScrollView>
        </PageContainer>
    );
};

const localStyles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        padding: 12,
        paddingBottom: 32,
    },
    loadingContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 40,
    },
    emptyCard: {
        padding: 32,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fff',
        marginVertical: 20,
    },
    emptyText: {
        fontSize: 15,
        color: '#64748B',
        marginTop: 12,
        marginBottom: 16,
    },
    backBtn: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
    },
    backBtnText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 14,
    },
    thermalAllBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 6,
        gap: 4,
    },
    thermalAllText: {
        fontSize: 12,
        fontWeight: '600',
    },
    soCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 14,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    soNumber: {
        fontSize: 16,
        fontWeight: '700',
    },
    soMeta: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 2,
    },
    iconActionButton: {
        width: 34,
        height: 34,
        borderRadius: 8,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    customerInfoRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    customerInfoCol: {
        flex: 1,
        minWidth: 90,
    },
    infoLabel: {
        fontSize: 11,
        color: '#94A3B8',
        fontWeight: '600',
        textTransform: 'uppercase',
    },
    infoValue: {
        fontSize: 13,
        fontWeight: '600',
        color: '#1E293B',
        marginTop: 1,
    },
    itemsTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#334155',
        marginBottom: 8,
    },
    itemRow: {
        backgroundColor: '#F8FAFC',
        borderRadius: 8,
        padding: 10,
        marginBottom: 6,
    },
    itemName: {
        fontSize: 13,
        fontWeight: '600',
        color: '#1E293B',
    },
    itemSubText: {
        fontSize: 11,
        color: '#64748B',
        marginTop: 2,
    },
    itemTotal: {
        fontSize: 13,
        fontWeight: '700',
        color: '#0F172A',
    },
    itemTaxRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 4,
        paddingTop: 4,
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
    },
    itemTaxText: {
        fontSize: 11,
        color: '#64748B',
    },
    summaryContainer: {
        backgroundColor: '#F1F5F9',
        borderRadius: 8,
        padding: 10,
        gap: 4,
    },
    summaryLine: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    summaryLabel: {
        fontSize: 12,
        color: '#475569',
    },
    summaryValue: {
        fontSize: 12,
        fontWeight: '600',
        color: '#1E293B',
    },
    bottomBackBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 10,
        gap: 6,
        marginTop: 8,
    },
    bottomBackBtnText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 15,
    },
});

export default GlobalSoDetailsScreen;
