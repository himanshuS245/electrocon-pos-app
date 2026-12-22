import React, { useEffect, useMemo } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { usePathname } from 'expo-router';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import { AppDispatch, currentScreenLangData } from '@store';
import { CreateReport } from './ReportHistorySlice';
import { theme } from '@theme';
import Toast from 'react-native-toast-message';
import CustomImageUpload from '@/src/components/CustomImageUpload';
import useImageUpload from '@/src/hooks/useImageUpload';

// ─── Route → Module Name map (mobile route paths) ────────────────────────────
const ROUTE_MODULE_MAP: { pattern: string; module_name: string }[] = [
  { pattern: '/history/report', module_name: 'History - Ticket History' },
  { pattern: '/history/email', module_name: 'History - Email History' },
  { pattern: '/history/login', module_name: 'History - Login History' },
  { pattern: '/reports/inward', module_name: 'Reports - Inward Report' },
  { pattern: '/reports/sales', module_name: 'Reports - Sales Report' },
  { pattern: '/reports/purchase-enquiry', module_name: 'Reports - Purchase Enquiry Report' },
  { pattern: '/reports/sales-enquiry', module_name: 'Reports - Sales Enquiry Report' },
  { pattern: '/reports/customer', module_name: 'Reports - Customer Report' },
  { pattern: '/reports/receivable-gst', module_name: 'Reports - Receivable GST' },
  { pattern: '/reports/payable-gst', module_name: 'Reports - Payable GST' },
  { pattern: '/reports/pending-delivery', module_name: 'Reports - Pending Delivery' },
  { pattern: '/reports/pending-grn', module_name: 'Reports - Pending GRN' },
  { pattern: '/reports/item-po', module_name: 'Reports - Item Wise PO Report' },
  { pattern: '/reports/item-so', module_name: 'Reports - Item Wise SO Report' },
  { pattern: '/reports/item-profit', module_name: 'Reports - Item Wise Profit Report' },
  { pattern: '/reports/price-history', module_name: 'Reports - Price History' },
  { pattern: '/inventory/purchase-enquiry', module_name: 'Inventory - Purchase Enquiry History' },
  { pattern: '/inventory/purchase-order', module_name: 'Inventory - Purchase Order History' },
  { pattern: '/inventory/purchase-order-return', module_name: 'Inventory - Purchase Return History' },
  { pattern: '/inventory/grn', module_name: 'Inventory - GRN History' },
  { pattern: '/inventory/direct-so', module_name: 'Inventory - Direct Sales' },
  { pattern: '/inventory/direct-po', module_name: 'Inventory - Direct Purchase' },
  { pattern: '/inventory/sales-order', module_name: 'Inventory - Sales Order History' },
  { pattern: '/inventory/sales-order-return', module_name: 'Inventory - Sales Return History' },
  { pattern: '/inventory/delivery-challan', module_name: 'Inventory - Delivery Challan History' },
  { pattern: '/inventory/sales-enquiry', module_name: 'Inventory - Sales Enquiry History' },
  { pattern: '/inventory/stock-counting', module_name: 'Inventory - Stock Counting' },
  { pattern: '/inventory/location-stock', module_name: 'Inventory - Location Stock' },
  { pattern: '/inventory/payment-receipt', module_name: 'Inventory - Payment Receipt' },
  { pattern: '/inventory/cart', module_name: 'Inventory - Cart' },
  { pattern: '/inventory/transfer', module_name: 'Inventory - Transfer' },
  { pattern: '/inventory/stock', module_name: 'Inventory - Stock' },
  { pattern: '/masters/product-category', module_name: 'Master - Product Category' },
  { pattern: '/masters/product', module_name: 'Master - Products' },
  { pattern: '/masters/companies', module_name: 'Master - Companies' },
  { pattern: '/masters/stores', module_name: 'Master - Stores' },
  { pattern: '/masters/customer', module_name: 'Master - Customers' },
  { pattern: '/masters/vendor', module_name: 'Master - Vendors' },
  { pattern: '/masters/uom', module_name: 'Master - UOM' },
  { pattern: '/masters/roles', module_name: 'Master - Roles' },
  { pattern: '/masters/users', module_name: 'Master - Users' },
  { pattern: '/masters/cart-token', module_name: 'Master - Cart Token' },
  { pattern: '/masters/terms-condition', module_name: 'Master - Terms & Conditions' },
  { pattern: '/masters/permission-templates', module_name: 'Master - Permission Templates' },
  { pattern: '/masters/bin-location', module_name: 'Master - BIN Locations' },
  { pattern: '/masters/product-gst-revised', module_name: 'Master - Product GST Revised' },
  { pattern: '/masters/product-price-change', module_name: 'Master - Product Price Change' },
  { pattern: '/accounts/coa', module_name: 'Account - Chart of Accounts' },
  { pattern: '/accounts/journal-voucher', module_name: 'Account - Journal Voucher' },
  { pattern: '/accounts/general-ledger', module_name: 'Account - General Ledger' },
  { pattern: '/accounts/trial-balance', module_name: 'Account - Trial Balance' },
  { pattern: '/accounts/balance-sheet', module_name: 'Account - Balance Sheet' },
  { pattern: '/accounts/profit-loss', module_name: 'Account - Profit & Loss' },
  { pattern: '/accounts/receivable', module_name: 'Account - Accounts Receivable' },
  { pattern: '/accounts/payable', module_name: 'Account - Accounts Payable' },
  { pattern: '/accounts/cash-bank', module_name: 'Account - Cash/Bank Book' },
  { pattern: '/accounts/customer-ledger', module_name: 'Account - Customer Ledger' },
  { pattern: '/accounts/capital-ledger', module_name: 'Account - Capital Ledger' },
  { pattern: '/accounts/customer-outstanding', module_name: 'Account - Customer Outstanding' },
  { pattern: '/accounts/vendor-outstanding', module_name: 'Account - Vendor Outstanding' },
  { pattern: '/dashboard', module_name: 'Dashboard' },
];

const getModuleFromPath = (pathname: string): string => {
  for (const entry of ROUTE_MODULE_MAP) {
    if (pathname === entry.pattern || pathname.startsWith(entry.pattern + '/')) {
      return entry.module_name;
    }
  }
  return '';
};

// ─── Props ────────────────────────────────────────────────────────────────────

interface ReportSidebarProps {
  visible: boolean;
  onHide: (isSuccess?: boolean) => void;
  autoFill?: boolean;
  initialScreenshotUri?: string | null;
}

// ─── Component ────────────────────────────────────────────────────────────────

const ReportSidebar: React.FC<ReportSidebarProps> = ({ visible, onHide, autoFill = true, initialScreenshotUri }) => {
  const dispatch = useDispatch<AppDispatch>();
  const pathname = usePathname();
  const t = useSelector(currentScreenLangData('report_history'));
  const { localImages, setLocalImages, pickImages, removeLocalImage, handleUpload } = useImageUpload('ticket');

  const [moduleName, setModuleName] = React.useState('');
  const [issueDescription, setIssueDescription] = React.useState('');
  const [pageUrl, setPageUrl] = React.useState('');
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Auto-fill on open
  useEffect(() => {
    if (visible) {
      if (autoFill) {
        setModuleName(getModuleFromPath(pathname));
        setPageUrl(pathname);
      } else {
        setModuleName('');
        setPageUrl('');
      }
      setIssueDescription('');
      setErrors({});
      if (initialScreenshotUri) {
        setLocalImages([{ uri: initialScreenshotUri }]);
      } else {
        setLocalImages([]);
      }
    }
  }, [visible, initialScreenshotUri]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!moduleName.trim()) newErrors.module_name = t?.module_name_required || 'Module Name is required';
    if (!issueDescription.trim()) newErrors.issue_description = t?.description_required || 'Issue Description is required';
    if (!pageUrl.trim()) newErrors.page_url = t?.page_url_required || 'Page URL is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setIsSubmitting(true);
    try {
      const res = await dispatch(CreateReport({
        module_name: moduleName.trim(),
        issue_description: issueDescription.trim(),
        page_url: pageUrl.trim(),
      }));
      if (CreateReport.fulfilled.match(res)) {
        const ticketId = res.payload?.ticket_id || res.payload?.data?.ticket_id;
        if (ticketId && localImages.length > 0) {
          await handleUpload(ticketId);
        }
        Toast.show({ type: 'success', text1: t?.report_submitted || 'Ticket submitted successfully' });
        onHide(true);
      } else {
        Toast.show({ type: 'error', text1: (res.payload as string) || 'Failed to submit ticket' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <BottomModal
      visible={visible}
      onHide={() => onHide(false)}
      title={t?.file_report || 'Generate a Ticket'}
      onSubmit={handleSubmit}
      onCancel={() => onHide(false)}
      submitLabel={t?.submit || 'Submit'}
      cancelLabel={t?.cancel || 'Cancel'}
      loading={isSubmitting}
    >
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Module Name */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>
            {t?.module_name || 'Module Name'} <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={[styles.input, errors.module_name ? styles.inputError : undefined]}
            value={moduleName}
            onChangeText={(v) => { setModuleName(v); setErrors(p => ({ ...p, module_name: '' })); }}
            placeholder={t?.enter_module || 'Enter Module Name'}
            placeholderTextColor="#9CA3AF"
          />
          {!!errors.module_name && <Text style={styles.errorText}>{errors.module_name}</Text>}
        </View>

        {/* Ticket Description */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>
            {t?.report_description || 'Ticket Description'} <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={[styles.input, styles.textArea, errors.issue_description ? styles.inputError : undefined]}
            value={issueDescription}
            onChangeText={(v) => { setIssueDescription(v); setErrors(p => ({ ...p, issue_description: '' })); }}
            placeholder={t?.enter_description || 'Enter Ticket Description'}
            placeholderTextColor="#9CA3AF"
            multiline
            numberOfLines={5}
            textAlignVertical="top"
          />
          {!!errors.issue_description && <Text style={styles.errorText}>{errors.issue_description}</Text>}
        </View>

        {/* Page URL */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>
            {t?.page_url || 'Page URL'} <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={[styles.input, errors.page_url ? styles.inputError : undefined]}
            value={pageUrl}
            onChangeText={(v) => { setPageUrl(v); setErrors(p => ({ ...p, page_url: '' })); }}
            placeholder={t?.enter_page_url || 'Enter Page URL'}
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {!!errors.page_url && <Text style={styles.errorText}>{errors.page_url}</Text>}
        </View>

        {/* Attachment Image Upload */}
        <CustomImageUpload
          backendImages={[]}
          localImages={localImages}
          onPickImages={pickImages}
          onRemoveLocal={removeLocalImage}
          onBackendDeleteSuccess={() => {}}
          limit={10}
          title={t?.attachment || 'Attachment'}
          disabled={isSubmitting}
        />
      </ScrollView>
      </KeyboardAvoidingView>
    </BottomModal>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  formGroup: {
    marginBottom: theme.spacing.m,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.onSurface,
    marginBottom: 6,
  },
  required: {
    color: theme.colors.error,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.outline,
    borderRadius: 8,
    paddingHorizontal: theme.spacing.s,
    paddingVertical: 10,
    fontSize: 14,
    color: theme.colors.onSurface,
    backgroundColor: theme.colors.surface,
  },
  textArea: {
    minHeight: 110,
    paddingTop: 10,
  },
  inputError: {
    borderColor: theme.colors.error,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: 12,
    marginTop: 4,
  },
});

export default ReportSidebar;
