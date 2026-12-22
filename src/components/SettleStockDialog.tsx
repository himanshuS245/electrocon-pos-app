import React from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import { useSelector } from 'react-redux';
import { userTheme, currentScreenLangData } from '@store';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Utils } from '../services';

interface SettleStockDialogProps {
  visible: boolean;
  items?: any[];
  onConfirm: (settledItems: any[]) => void;
  onCancel: () => void;
  loading?: boolean;
}

const SettleStockDialog: React.FC<SettleStockDialogProps> = ({
  visible,
  items = [],
  onConfirm,
  onCancel,
  loading = false,
}) => {
  const selectedTheme = useSelector(userTheme);
  const grnLang = useSelector(currentScreenLangData('grn')) as any;
  const commonLang = useSelector(currentScreenLangData('common')) as any;

  const handleConfirm = () => {
    if (onConfirm) {
      const confirmedState = (items || []).map((i) => ({
        ...i,
        is_settle: true,
      }));
      onConfirm(confirmedState);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={loading ? undefined : onCancel}
    >
      <View style={styles.overlay}>
        <View style={styles.dialog}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <MaterialCommunityIcons
                name="alert-circle-outline"
                size={24}
                color="#F97316"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.title}>
                {grnLang?.settle_unassigned_stock || 'Settle Stock / Negative Balance'}
              </Text>
            </View>
            {!loading && (
              <TouchableOpacity onPress={onCancel} style={styles.closeBtn}>
                <MaterialCommunityIcons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            )}
          </View>

          {/* Info Banner */}
          <View style={styles.infoBanner}>
            <Text style={styles.infoText}>
              {grnLang?.settle_unassigned_stock_desc ||
                'The following item(s) currently have unassigned stock (0 Vendor / Purchase Price) or negative stock balance, and will be forcefully settled with the current vendor and purchase price.'}
            </Text>
          </View>

          {/* Items Table */}
          <View style={styles.tableContainer}>
            <View style={styles.tableHeader}>
              <Text style={[styles.headerCol, { flex: 2 }]}>
                {commonLang?.product || 'Product'} / {commonLang?.variant || 'Variant'}
              </Text>
              <Text style={[styles.headerCol, { flex: 1, textAlign: 'right' }]}>
                {grnLang?.current_zero_stock || 'Current Qty'}
              </Text>
            </View>

            <ScrollView style={styles.tableBody} showsVerticalScrollIndicator>
              {(items || []).map((item, idx) => {
                const qty = item.current_zero_qty !== undefined ? item.current_zero_qty : (item.quantity ?? 0);
                const isNegative = Number(qty) < 0;

                return (
                  <View
                    key={item.master_stock_id || `${item.variant_id}_${idx}` || idx}
                    style={[
                      styles.tableRow,
                      idx % 2 === 1 ? { backgroundColor: '#F8FAFC' } : undefined,
                    ]}
                  >
                    <Text style={[styles.rowCol, { flex: 2, fontWeight: '500' }]} numberOfLines={2}>
                      {item.product_variant_name || item.variant_name || item.product_name || `Variant #${item.variant_id}`}
                    </Text>
                    <Text
                      style={[
                        styles.rowCol,
                        {
                          flex: 1,
                          textAlign: 'right',
                          fontWeight: '700',
                          color: isNegative ? theme.colors.error : '#334155',
                        },
                      ]}
                    >
                      {qty}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.btn, styles.btnCancel]}
              onPress={onCancel}
              disabled={loading}
            >
              <Text style={styles.btnCancelText}>
                {commonLang?.cancel || 'Cancel'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btn, { backgroundColor: selectedTheme?.primary || theme.colors.primary }]}
              onPress={handleConfirm}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.btnConfirmText}>
                  {grnLang?.confirm_and_proceed || commonLang?.confirm || 'Confirm & Proceed'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  dialog: {
    backgroundColor: '#fff',
    borderRadius: 12,
    width: '100%',
    maxWidth: 500,
    maxHeight: '85%',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
  },
  closeBtn: {
    padding: 4,
  },
  infoBanner: {
    backgroundColor: '#FFF7ED',
    borderLeftWidth: 4,
    borderLeftColor: '#F97316',
    borderRadius: 6,
    padding: 10,
    marginBottom: 14,
  },
  infoText: {
    fontSize: 13,
    color: '#9A3412',
    lineHeight: 18,
  },
  tableContainer: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 16,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerCol: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
  },
  tableBody: {
    maxHeight: 220,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  rowCol: {
    fontSize: 13,
    color: '#1E293B',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  btn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 100,
  },
  btnCancel: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  btnCancelText: {
    color: '#475569',
    fontWeight: '600',
    fontSize: 14,
  },
  btnConfirmText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
});

export default SettleStockDialog;
