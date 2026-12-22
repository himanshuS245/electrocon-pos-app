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
import { CommonStyles } from '@/src/styles/common-styles';
import { Utils } from '../services';

interface ConfirmDialogProps {
  visible: boolean;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  type?: 'delete' | 'confirm';
  loading?: boolean;
  confirmLabel?: string;
  cancelLabel?: string;
  forceItems?: any[];
  is_dc?: boolean;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  visible,
  message,
  onConfirm,
  onCancel,
  type = 'confirm',
  loading = false,
  confirmLabel,
  cancelLabel,
  forceItems = [],
  is_dc = false,
}) => {
  const selectedTheme = useSelector(userTheme);
  const c = useSelector(currentScreenLangData('common'));
  const isDelete = type === 'delete';

  const finalConfirmLabel = confirmLabel || c?.yes_btn || 'Yes';
  const finalCancelLabel = cancelLabel || c?.no_btn || 'No';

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
          {/* Icon */}
          <View style={[styles.iconContainer, isDelete ? styles.iconDelete : { backgroundColor: selectedTheme.primary }]}>
            <MaterialCommunityIcons
              name={isDelete ? 'delete-outline' : 'alert-outline'}
              size={32}
              color={isDelete ? '#fff' : '#fff'}
            />
          </View>

          {/* Message */}
          <Text style={styles.message}>{message}</Text>

          {/* Top message */}
          {forceItems && forceItems.length > 0 && (
            <Text style={styles.stockAlertHeader}>The following items have insufficient stock:</Text>
          )}

          {/* Low Stock Items List (Table Structure) */}
          {forceItems && forceItems.length > 0 && (
            <View style={styles.tableContainer}>
              <View style={styles.tableHeader}>
                {is_dc && <Text style={[styles.headerText, styles.colSo]}>SO #</Text>}
                <Text style={[styles.headerText, styles.colProduct]}>Product</Text>
                <Text style={[styles.headerText, styles.colQty]}>Ordered</Text>
                {is_dc && <Text style={[styles.headerText, styles.colQty]}>Delivered</Text>}
                {is_dc && <Text style={[styles.headerText, styles.colQty]}>Delivery Qty</Text>}
                <Text style={[styles.headerText, styles.colQty]}>Available</Text>
              </View>
              <ScrollView style={styles.tableBody} showsVerticalScrollIndicator={true}>
                {forceItems.map((item, idx) => {
                  const quantity = item.ordered_qty || 0;
                  const delivered_quantity = Number(item.delivered_quantity) || 0;
                  const delivery_qty = Number(item.delivery_qty) || 0;
                  const storeStock = item.available_qty || 0;

                  return (
                    <View key={idx} style={styles.tableRow}>
                      {is_dc && <Text style={[styles.rowText, styles.colSo]}>{item.so_number || "N/A"}</Text>}
                      <Text style={[styles.rowText, styles.colProduct]}>
                        {item.product_variant_name || item.product_name || "N/A"}
                      </Text>
                      <Text style={[styles.rowText, styles.colQty]}>{Utils.QUANTITY_DECIMAL(quantity)}</Text>
                      {is_dc && <Text style={[styles.rowText, styles.colQty]}>{Utils.QUANTITY_DECIMAL(delivered_quantity)}</Text>}
                      {is_dc && <Text style={[styles.rowText, styles.colQty]}>{Utils.QUANTITY_DECIMAL(delivery_qty)}</Text>}
                      <Text style={[styles.rowText, styles.colQty]}>{Utils.QUANTITY_DECIMAL(storeStock)}</Text>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.btn, styles.btnCancel]}
              onPress={onCancel}
              activeOpacity={0.8}
              disabled={loading}
            >
              <Text style={styles.btnCancelText}>{finalCancelLabel}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btn, isDelete ? styles.btnDelete : { backgroundColor: selectedTheme.primary }]}
              onPress={onConfirm}
              activeOpacity={0.8}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.btnConfirmText}>{finalConfirmLabel}</Text>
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
    ...CommonStyles.modalOverlay,
    alignItems: 'center',
    paddingHorizontal: theme.spacing.l,
  },
  dialog: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: theme.colors.background,
    borderRadius: 16,
    padding: theme.spacing.l,
    alignItems: 'center',
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.m,
  },
  iconDelete: {
    backgroundColor: theme.colors.error,
  },
  message: {
    fontSize: 15,
    color: theme.colors.onSurface,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: theme.spacing.l,
    fontWeight: '500',
  },
  actions: {
    ...CommonStyles.rowAlignCenter,
    gap: theme.spacing.s,
    width: '100%',
  },
  btn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCancel: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.outline,
  },
  btnDelete: {
    backgroundColor: theme.colors.error,
  },
  btnCancelText: {
    color: theme.colors.onSurface,
    fontWeight: '600',
    fontSize: 15,
  },
  btnConfirmText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
  stockAlertHeader: {
    fontSize: 13,
    color: theme.colors.error,
    fontWeight: '600',
    marginBottom: 10,
    textAlign: 'center',
  },
  tableContainer: {
    width: '100%',
    maxHeight: 200,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: theme.spacing.m,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tableBody: {
    width: '100%',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  rowText: {
    fontSize: 11,
    color: '#1E293B',
  },
  colSo: {
    width: 60,
  },
  colProduct: {
    flex: 1,
    paddingRight: 4,
  },
  colQty: {
    width: 60,
    textAlign: 'right',
  },
});

export default ConfirmDialog;
