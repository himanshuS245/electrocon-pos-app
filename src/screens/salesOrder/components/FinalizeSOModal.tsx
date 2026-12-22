import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity, ActivityIndicator, StyleSheet, Keyboard } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData, userTheme } from '@store';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import InputNumber from '@components/InputNumber';
import SegmentedControl from '@components/SegmentedControl';
import ConfirmDialog from '@components/ConfirmDialog';
import { theme } from '@theme';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { Utils } from '@services';
import Toast from 'react-native-toast-message';
import useAllowNegativeStock from '@/src/hooks/useAllowNegativeStock';
import VipDiscountInfo from '@components/VipDiscountInfo';
import AppSwitch from '@components/AppSwitch';
import {
  calculateOrderSummary,
  calculateOrderWithVip,
  formatSignedRoundOff,
  resolveIsRoundOff,
  resolveVipDiscountOn,
  toCurrency,
} from '@/src/helpers/decimalHelper';
import {
  fetchSalesOrderItems,
  fetchSingleSalesOrder,
  finalizeSalesOrderAction,
  saveSalesOrderAction,
  selectSalesOrderItems,
  selectSingleSalesOrder,
  selectSingleSalesOrderLoading
} from '../salesOrderSlice';

interface FinalizeSOModalProps {
  visible: boolean;
  onHide: () => void;
  so_id: number | string | null;
  onSuccess: () => void;
}

const FinalizeSOModal: React.FC<FinalizeSOModalProps> = ({ visible, onHide, so_id, onSuccess }) => {
  const dispatch = useDispatch<AppDispatch>();
  const selectedTheme = useSelector(userTheme);
  const allowNegativeStock = useAllowNegativeStock();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const getInitialVipOn = (record: any) => {
    if (record?.very_special_discount_on) {
      return resolveVipDiscountOn(record, 'before_tax');
    }
    const hasLegacyDiscount =
      Number(record?.very_special_discount_amt || 0) > 0 ||
      Number(record?.very_special_discount_value || 0) > 0;
    return hasLegacyDiscount ? 'after_tax' : 'before_tax';
  };

  useEffect(() => {
    const showSubscription = Keyboard.addListener("keyboardDidShow", () => {
      setKeyboardVisible(true);
    });
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardVisible(false);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);
  const salesOrder = useSelector(selectSingleSalesOrder);
  const soItems = useSelector(selectSalesOrderItems);
  const isLoading = useSelector(selectSingleSalesOrderLoading);
  const t = useSelector(currentScreenLangData('sales')) || {} as any;
  const c = useSelector(currentScreenLangData('common')) || {} as any;

  const [submitLoading, setSubmitLoading] = useState(false);
  const [computedItems, setComputedItems] = useState<any[]>([]);
  const [confirmConfig, setConfirmConfig] = useState({
    visible: false,
    message: '',
    type: 'confirm' as 'confirm' | 'delete',
  });

  const [soSummary, setSoSummary] = useState<any>({
    total: 0,
    total_taxable_amt: 0,
    cgst: 0,
    sgst: 0,
    igst: 0,
    netTotal: 0,
    total_discount_amt: 0,
    very_special_discount_on: 'before_tax',
    very_special_discount_value: 0,
    very_special_discount_type: "percent",
    very_special_discount_amt: 0,
    charges: [],
    total_charge: 0,
    total_charge_gst: 0,
    total_amount: 0,
    rawNetPayable: 0,
    round_off: 0,
    is_round_off: true,
    discountedAmount: 0,
    net_amount: 0,
    errors: {
      very_special_discount_value: ''
    }
  });

  useEffect(() => {
    if (visible && so_id) {
      dispatch(fetchSingleSalesOrder(so_id));
      dispatch(fetchSalesOrderItems(so_id));
    }
  }, [visible, so_id, dispatch]);

  const isSameState = (salesOrder?.shipping_state && salesOrder?.store_state)
    ? String(salesOrder.shipping_state).trim().toLowerCase() === String(salesOrder.store_state).trim().toLowerCase()
    : !(soItems || []).some((it: any) => Number(it.igst_rate || 0) > 0);

  const hydrateItemsFromSO = (rawItems: any[], order: any) => {
    const orderVipOn = getInitialVipOn(order);
    const isIncl = Number(order?.include_gst) === 1;
    return (rawItems || []).map((item: any) => {
      const igst = Number(item.igst_rate || 0);
      const cgst = Number(item.cgst_rate || 0);
      const sgst = Number(item.sgst_rate || 0);
      const gst_rate = item.gst_rate !== undefined && item.gst_rate !== null ? Number(item.gst_rate) : (igst + cgst + sgst);
      const gstMult = 1 + gst_rate / 100;
      const preVipLineTotal = Number(item.total_price || 0) + (orderVipOn === 'before_tax' ? Number(item.vip_discount_amt || 0) * gstMult : 0);

      return {
        ...item,
        selling_price: Number(item.unit_price || 0),
        ...(isIncl && Number(item.quantity) > 0 && !(item.discount_type !== 'fixed' && Number(item.discount_value) >= 100) && {
          price_inclusive: true,
          incl_price: Math.round(((item.discount_type === 'fixed'
            ? preVipLineTotal + Number(item.discount_value || 0)
            : preVipLineTotal / (1 - Number(item.discount_value || 0) / 100)
          ) / Number(item.quantity)) * 100) / 100,
        }),
        gst_rate,
        discount_type: item.discount_type || 'percent',
        discount_value: Number(item.discount_value || 0),
      };
    });
  };

  const recalculateWithItems = (sourceItems: any[], nextSummary: any) => {
    const vipOn = resolveVipDiscountOn(nextSummary, 'before_tax');
    const vipType = nextSummary.very_special_discount_type || 'percent';
    const vipVal = nextSummary.very_special_discount_value || 0;
    const isRoundOff = nextSummary.is_round_off !== undefined ? Boolean(nextSummary.is_round_off) : true;
    const calcResult = calculateOrderWithVip({
      items: sourceItems,
      isSameState,
      verySpecialDiscountType: vipType,
      verySpecialDiscountValue: vipVal,
      verySpecialDiscountOn: vipOn,
      charges: nextSummary.charges || [],
      totalCharge: nextSummary.total_charge || 0,
      totalChargeGst: nextSummary.total_charge_gst || 0,
      isRoundOff,
      decimals: 2,
    });

    const nextErrors = { ...(nextSummary.errors || {}) };
    if (calcResult.vipError) {
      nextErrors.very_special_discount_value = calcResult.vipError;
    } else {
      delete nextErrors.very_special_discount_value;
    }

    setComputedItems(calcResult.items);
    setSoSummary({
      ...nextSummary,
      ...calcResult,
      very_special_discount_type: vipType,
      very_special_discount_value: vipVal,
      very_special_discount_on: calcResult.very_special_discount_on,
      is_round_off: isRoundOff,
      errors: nextErrors,
    });
  };

  useEffect(() => {
    if (salesOrder) {
      const initialVipOn = getInitialVipOn(salesOrder);
      const initial = {
        total: salesOrder?.so_total_price || 0,
        total_discount_amt: salesOrder?.discount_amt || 0,
        total_taxable_amt: salesOrder?.total_taxable_amt || 0,
        cgst: salesOrder?.total_cgst_amt || 0,
        sgst: salesOrder?.total_sgst_amt || 0,
        igst: salesOrder?.total_igst_amt || 0,
        netTotal: salesOrder?.so_sub_total || 0,
        net_amount: salesOrder?.so_sub_total || 0,
        very_special_discount_on: initialVipOn,
        very_special_discount_amt: Number(salesOrder?.very_special_discount_amt) || 0,
        very_special_discount_type: salesOrder?.very_special_discount_type || 'percent',
        very_special_discount_value: Number(salesOrder?.very_special_discount_value) || 0,
        charges: Array.isArray(salesOrder?.charges) ? salesOrder.charges : [],
        total_charge: Number(salesOrder?.total_charge || 0),
        total_charge_gst: Number(salesOrder?.total_charge_gst || 0),
        total_amount: Number(salesOrder?.total_charge || 0) + Number(salesOrder?.total_charge_gst || 0),
        round_off: toCurrency(salesOrder?.round_off || 0),
        is_round_off: resolveIsRoundOff(salesOrder, salesOrder?.so_net_payable),
        discountedAmount: salesOrder?.so_net_payable || 0,
        errors: { very_special_discount_value: '' }
      };
      const matchedItems = (Array.isArray(soItems) ? soItems : []).filter(
        (it: any) => !it.so_id || String(it.so_id) === String(salesOrder?.so_id)
      );
      if (matchedItems.length > 0) {
        recalculateWithItems(hydrateItemsFromSO(matchedItems, salesOrder), initial);
      } else {
        setComputedItems([]);
        setSoSummary(calculateSummaryAndDiscount(initial));
      }
    }
  }, [salesOrder, soItems]);

  const calculateSummaryAndDiscount = (summary: any) => {
    const vipOn = resolveVipDiscountOn(summary, 'before_tax');
    const baseNetAmount = summary.net_amount ?? summary.netTotal ?? 0;
    const isRoundOff = summary.is_round_off !== undefined ? Boolean(summary.is_round_off) : true;
    const {
      very_special_discount_amt,
      vipError,
      rawNetPayable,
      round_off,
      discountedAmount,
    } = calculateOrderSummary({
      netTotal: baseNetAmount,
      verySpecialDiscountType: summary.very_special_discount_type || 'percent',
      verySpecialDiscountValue: summary.very_special_discount_value || 0,
      verySpecialDiscountOn: vipOn,
      precomputedVipAmt: vipOn === 'before_tax' ? (summary.very_special_discount_amt || 0) : null,
      charges: summary.charges || [],
      totalCharge: summary.total_charge || 0,
      totalChargeGst: summary.total_charge_gst || 0,
      totalAmountWithCharges: summary.total_amount || 0,
      isRoundOff,
    });

    const nextSummary: any = {
      ...summary,
      net_amount: baseNetAmount,
      very_special_discount_on: vipOn,
      very_special_discount_amt,
      rawNetPayable,
      round_off,
      is_round_off: isRoundOff,
      discountedAmount,
      errors: {
        ...(summary.errors || {}),
        ...(vipOn !== 'before_tax' ? { very_special_discount_value: vipError || '' } : {}),
      },
    };
    return nextSummary;
  };

  const onDiscountChange = (key: string, value: any) => {
    const updatedSummary = { ...soSummary, [key]: value };
    if (key === 'very_special_discount_type' && value === 'percent' && Number(updatedSummary.very_special_discount_value || 0) > 100) {
      updatedSummary.very_special_discount_value = 100;
    }
    const matchedItems = (Array.isArray(soItems) ? soItems : []).filter(
      (it: any) => !it.so_id || String(it.so_id) === String(salesOrder?.so_id)
    );
    if (matchedItems.length > 0) {
      recalculateWithItems(hydrateItemsFromSO(matchedItems, salesOrder), updatedSummary);
    } else {
      setSoSummary(calculateSummaryAndDiscount(updatedSummary));
    }
  };

  const onRoundOffChange = (val: boolean) => {
    setSoSummary((prev: any) => calculateSummaryAndDiscount({ ...prev, is_round_off: Boolean(val) }));
  };

  const handleSubmit = async () => {
    if (!so_id) return;
    setSubmitLoading(true);
    const resolvedVipOn = resolveVipDiscountOn(soSummary, 'before_tax');

    if (computedItems.length > 0 && (resolvedVipOn === 'before_tax' || getInitialVipOn(salesOrder) !== resolvedVipOn)) {
      const itemPayload = {
        items: computedItems.map((it: any) => ({
          variant_id: it.variant_id,
          quantity: it.quantity,
          store_stock_id: it.store_stock_id,
          so_item_id: it.so_item_id,
          unit_price: toCurrency(it.selling_price),
          igst_amt: toCurrency(it.igst_amt),
          cgst_amt: toCurrency(it.cgst_amt),
          sgst_amt: toCurrency(it.sgst_amt),
          cgst_rate: it.cgst_rate,
          sgst_rate: it.sgst_rate,
          igst_rate: it.igst_rate,
          total_price: toCurrency(it.total_price),
          sub_total: toCurrency(it.sub_total),
          discount_type: it.discount_type,
          discount_value: it.discount_value,
          discount_amt: toCurrency(it.discount_amt),
          vip_discount_amt: toCurrency(it.vip_discount_amt || 0),
          net_payable: toCurrency(it.net_payable),
          taxable_amt: toCurrency(it.taxable_amt),
          uom_id: it.uom_id,
        })),
      };
      const saveRes: any = await dispatch(saveSalesOrderAction({ data: itemPayload, so_id: String(so_id) }));
      if (!saveSalesOrderAction.fulfilled.match(saveRes)) {
        setSubmitLoading(false);
        Toast.show({ type: 'error', text1: String(saveRes.payload) || 'Failed to update SO items' });
        return;
      }
    }

    const payload = {
      so_id: so_id,
      data: {
        very_special_discount_on: resolvedVipOn,
        very_special_discount_value: soSummary.very_special_discount_value,
        very_special_discount_type: soSummary.very_special_discount_type,
        very_special_discount_amt: soSummary.very_special_discount_amt,
        so_total_price: toCurrency(soSummary.total),
        so_sub_total: toCurrency(soSummary.netTotal),
        total_taxable_amt: toCurrency(soSummary.total_taxable_amt),
        total_cgst_amt: toCurrency(soSummary.cgst),
        total_sgst_amt: toCurrency(soSummary.sgst),
        total_igst_amt: toCurrency(soSummary.igst),
        round_off: toCurrency(soSummary.round_off || 0),
        is_round_off: soSummary.is_round_off !== undefined ? Boolean(soSummary.is_round_off) : true,
        so_net_payable: soSummary.discountedAmount,
        discount_amt: soSummary.total_discount_amt,
      },
    };

    // console.log("Finalize SO Modal Payload:", JSON.stringify(payload, null, 2));

    const res: any = await dispatch(finalizeSalesOrderAction(payload));

    if (finalizeSalesOrderAction.fulfilled.match(res)) {
      let status = res?.payload?.data?.tempStatus;

      if (status === "1") {
        setSubmitLoading(false);
        setConfirmConfig({
          visible: true,
          message: "There is no item available. Can not finalize SO.",
          type: 'confirm'
        });
        return;
      }

      if (!allowNegativeStock && status === "2") {
        setSubmitLoading(false);
        setConfirmConfig({
          visible: true,
          message: "Can not finalize SO, items are low in stock.",
          type: 'confirm'
        });
        return;
      }

      Toast.show({ type: 'success', text1: 'SO Finalized Successfully' });
      setSubmitLoading(false);
      onHide();
      onSuccess();
    } else {
      Toast.show({ type: 'error', text1: res.payload || 'Failed to finalize SO' });
      setSubmitLoading(false);
    }
  };

  const isInvalid = !!soSummary.errors.very_special_discount_value || !(soSummary.discountedAmount && soSummary.discountedAmount > 0);

  return (
    <BottomModal
      visible={visible}
      onHide={onHide}
      title={t.finalize + ` ${salesOrder?.so_number ? salesOrder.so_number : "Sales Order"}`}
      onSubmit={handleSubmit}
      loading={submitLoading}
      submitDisabled={isInvalid}
      submitLabel={t.finalize}
    >
      {isLoading ? (
        <View style={{ padding: 40 }}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : (
        <View style={[localStyles.content, { paddingBottom: keyboardVisible ? 120 : 0 }]}>
          <View style={[styles.card, { padding: 12, gap: 10 }]}>
            <Text style={[styles.cardTitle, { marginBottom: 4 }]}>{t.order_summary}</Text>

            <View style={[styles.summaryRow, { alignItems: 'center', marginBottom: 4 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.summaryLabel}>{t.vip_before_tax || 'VIP Before Tax'}</Text>
                <Text style={{ fontSize: 11, fontWeight: '600', color: resolveVipDiscountOn(soSummary, 'before_tax') === 'before_tax' ? selectedTheme.primary : '#64748B' }}>
                  {resolveVipDiscountOn(soSummary, 'before_tax') === 'before_tax' ? (t.before_tax || 'Before Tax') : (t.after_tax || 'After Tax')}
                </Text>
              </View>
              <AppSwitch
                value={resolveVipDiscountOn(soSummary, 'before_tax') === 'before_tax'}
                onValueChange={(val) => onDiscountChange('very_special_discount_on', val ? 'before_tax' : 'after_tax')}
              />
            </View>

            <View style={localStyles.discountSection}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={[styles.label, { marginBottom: 6 }]}>{t.vip_discount}</Text><VipDiscountInfo /></View>
              <View style={localStyles.discountInputRow}>
                <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <InputNumber
                      label=""
                      value={soSummary.very_special_discount_value}
                      onChangeText={(val) => onDiscountChange('very_special_discount_value', val)}
                      placeholder={soSummary.very_special_discount_type === 'fixed' ? '₹' : '%'}
                      error={!!soSummary.errors.very_special_discount_value}
                      dense
                      style={{ height: 40, backgroundColor: '#fff' }}
                    />
                  </View>
                  <View style={{ width: 100 }}>
                    <SegmentedControl
                      options={[
                        { label: '%', value: 'percent' },
                        { label: '₹', value: 'fixed' }
                      ]}
                      value={soSummary.very_special_discount_type}
                      onSelect={(val) => onDiscountChange('very_special_discount_type', val)}
                      containerStyle={{ height: 40 }}
                    />
                  </View>
                </View>
                <View style={localStyles.discountAmtDisplay}>
                  <Text style={localStyles.discountAmtText}>
                    {Utils.RupeesDisplay(soSummary.very_special_discount_amt)}
                  </Text>
                </View>
              </View>
              {!!soSummary.errors.very_special_discount_value && (
                <Text style={localStyles.errorText}>{soSummary.errors.very_special_discount_value}</Text>
              )}
            </View>

            <View style={localStyles.summaryList}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{t.sub_total || 'Sub Total'}</Text>
                <Text style={styles.summaryValue}>{Utils.RupeesDisplay(soSummary.total)}</Text>
              </View>
              {Number(soSummary.total_discount_amt || 0) > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: '#10B981' }]}>{t.discount || 'Discount'}</Text>
                  <Text style={[styles.summaryValue, { color: '#10B981' }]}>- {Utils.RupeesDisplay(soSummary.total_discount_amt)}</Text>
                </View>
              )}
              {resolveVipDiscountOn(soSummary, 'before_tax') === 'before_tax' && Number(soSummary.very_special_discount_amt || 0) > 0 && (
                <View style={styles.summaryRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={[styles.summaryLabel, { color: theme.colors.error }]}>
                      {t.vip_discount} ({t.before_tax || 'Before Tax'})
                    </Text>
                    <VipDiscountInfo />
                  </View>
                  <Text style={[styles.summaryValue, { color: theme.colors.error }]}>
                    - {Utils.RupeesDisplay(soSummary.very_special_discount_amt)}
                  </Text>
                </View>
              )}
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{t.taxable_amt || 'Taxable Amount'}</Text>
                <Text style={styles.summaryValue}>{Utils.RupeesDisplay(soSummary.total_taxable_amt)}</Text>
              </View>
              {isSameState ? (
                <>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>{t.cgst || 'CGST'}</Text>
                    <Text style={styles.summaryValue}>+ {Utils.RupeesDisplay(soSummary.cgst)}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>{t.sgst || 'SGST'}</Text>
                    <Text style={styles.summaryValue}>+ {Utils.RupeesDisplay(soSummary.sgst)}</Text>
                  </View>
                </>
              ) : (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{t.igst || 'IGST'}</Text>
                  <Text style={styles.summaryValue}>+ {Utils.RupeesDisplay(soSummary.igst)}</Text>
                </View>
              )}
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { fontWeight: '600' }]}>{t.total || 'Total'}</Text>
                <Text style={[styles.summaryValue, { fontWeight: '600' }]}>{Utils.RupeesDisplay(soSummary.netTotal)}</Text>
              </View>
              {resolveVipDiscountOn(soSummary, 'before_tax') !== 'before_tax' && (
                <View style={styles.summaryRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={styles.summaryLabel}>{t.vip_discount} ({t.after_tax || 'After Tax'})</Text>
                    <VipDiscountInfo />
                  </View>
                  <Text style={[styles.summaryValue, { color: theme.colors.error }]}>
                    - {Utils.RupeesDisplay(soSummary.very_special_discount_amt)}
                  </Text>
                </View>
              )}
              {Number(soSummary.total_charge || soSummary.total_amount || 0) > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{t.additional_charges || 'Additional Charges'}</Text>
                  <Text style={styles.summaryValue}>
                    + {Utils.RupeesDisplay(Number(soSummary.total_charge || 0) + Number(soSummary.total_charge_gst || 0))}
                  </Text>
                </View>
              )}
              <View style={[styles.summaryRow, { alignItems: 'center', marginVertical: 2 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <AppSwitch
                    value={soSummary.is_round_off !== undefined ? Boolean(soSummary.is_round_off) : true}
                    onValueChange={(val) => onRoundOffChange(val)}
                  />
                  <Text style={styles.summaryLabel}>{t.round_off || 'Round Off'}</Text>
                </View>
                <Text style={styles.summaryValue}>
                  {formatSignedRoundOff(soSummary.round_off, Utils.RupeesDisplay)}
                </Text>
              </View>
              <View style={[styles.summaryRow, { borderTopWidth: 1, borderTopColor: '#E2E8F0', marginTop: 8, paddingTop: 8 }]}>
                <Text style={styles.netTotalLabel}>{t.net_payable}</Text>
                <Text style={styles.netTotalValue}>
                  {soSummary.discountedAmount > 0 ? Utils.RupeesDisplay(soSummary.discountedAmount) : '-'}
                </Text>
              </View>
            </View>
          </View>
        </View>
      )}

      <ConfirmDialog
        visible={confirmConfig.visible}
        message={confirmConfig.message}
        type={confirmConfig.type}
        onConfirm={() => setConfirmConfig(prev => ({ ...prev, visible: false }))}
        onCancel={() => setConfirmConfig(prev => ({ ...prev, visible: false }))}
        confirmLabel={c?.ok_btn || 'OK'}
      />
    </BottomModal>
  );
};

const localStyles = StyleSheet.create({
  content: {
    paddingBottom: 0,
  },
  discountSection: {
    marginBottom: 0,
  },
  discountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  discountAmtDisplay: {
    minWidth: 80,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  discountAmtText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.onSurface,
  },
  summaryList: {
    marginTop: 0,
    gap: 4,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: 12,
    marginTop: 4,
  }
});

export default FinalizeSOModal;
