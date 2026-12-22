import React from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import { useSelector } from 'react-redux';
import { userTheme, currentScreenLangData } from '@store';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Utils } from '../services';

interface UnassignedStockModalProps {
  visible: boolean;
  items?: any[];
  onConfirm: () => void;
  onCancel: () => void;
}

const UnassignedStockModal: React.FC<UnassignedStockModalProps> = ({
  visible,
  items = [],
  onConfirm,
  onCancel,
}) => {
  const selectedTheme = useSelector(userTheme);
  const poLang = useSelector(currentScreenLangData('purchase_order')) as any;
  const commonLang = useSelector(currentScreenLangData('common')) as any;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View style={styles.dialog}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <MaterialCommunityIcons
                name="alert-outline"
                size={24}
                color="#EAB308"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.title}>
                {poLang?.unassigned_stock_warning_title || 'Unassigned / Negative Stock Warning'}
              </Text>
            </View>
            <TouchableOpacity onPress={onCancel} style={styles.closeBtn}>
              <MaterialCommunityIcons name="close" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* Info Banner */}
          <View style={styles.infoBanner}>
            <Text style={styles.infoText}>
              {poLang?.unassigned_stock_warning_msg ||
                'The following item(s) currently have unassigned vendor, zero purchase price, or negative stock balance (sold prior to purchase). Proceeding will update their default Vendor, Purchase Price, and resolve negative stock balance:'}
            </Text>
          </View>

          {/* Items Table */}
          <View style={styles.tableContainer}>
            <View style={styles.tableHeader}>
              <Text style={[styles.headerCol, { flex: 2 }]}>
                {poLang?.variant_name || 'Variant Name'}
              </Text>
              <Text style={[styles.headerCol, { flex: 1, textAlign: 'right' }]}>
                {poLang?.current_quantity || 'Current Qty'}
              </Text>
              <Text style={[styles.headerCol, { flex: 1, textAlign: 'right' }]}>
                {poLang?.purchase_price || 'Purchase Price'}
              </Text>
            </View>

            <ScrollView style={styles.tableBody} showsVerticalScrollIndicator>
              {(items || []).map((item, idx) => {
                const qty = item.current_quantity !== undefined && item.current_quantity !== null ? item.current_quantity : 0;
                const isNegative = Number(qty) < 0;
                const price = item.purchase_price !== undefined && item.purchase_price !== null ? item.purchase_price : 0;

                return (
                  <View
                    key={item.variant_id || idx}
                    style={[
                      styles.tableRow,
                      idx % 2 === 1 ? { backgroundColor: '#F8FAFC' } : undefined,
                    ]}
                  >
                    <Text style={[styles.rowCol, { flex: 2, fontWeight: '500' }]} numberOfLines={2}>
                      {item.variant_name || item.product_variant_name || `Variant #${item.variant_id}`}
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
                    <Text style={[styles.rowCol, { flex: 1, textAlign: 'right', fontWeight: '600' }]}>
                      {Utils.RupeesDisplay(Number(price))}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={[styles.btn, styles.btnCancel]} onPress={onCancel}>
              <Text style={styles.btnCancelText}>
                {poLang?.cancel || commonLang?.cancel || 'Cancel'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btn, { backgroundColor: selectedTheme?.primary || theme.colors.primary }]}
              onPress={onConfirm}
            >
              <Text style={styles.btnConfirmText}>
                {poLang?.ok || commonLang?.ok || 'OK'}
              </Text>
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
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
  },
  closeBtn: {
    padding: 4,
  },
  infoBanner: {
    backgroundColor: '#FEFCE8',
    borderLeftWidth: 4,
    borderLeftColor: '#EAB308',
    borderRadius: 6,
    padding: 10,
    marginBottom: 14,
  },
  infoText: {
    fontSize: 13,
    color: '#854D0E',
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
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 90,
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

export default UnassignedStockModal;
