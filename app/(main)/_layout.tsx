import React, { useEffect, useMemo, useState, useRef } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { AppText as Text } from '@components/AppText';
import { Stack, useRouter, useSegments } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import {
  AppDispatch,
  CreateClientQr,
  currentScreenLangData,
  NotificationList,
  RootState,
  userTheme,
  clearClientQR,
} from '@store';
import { ROUTES } from '@constants/route-constants';
import { theme } from '@theme';

import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import ReportSidebar from '@/src/screens/history/report-history/ReportSidebar';
import FollowUpPopup from '@components/FollowUpPopup';

const notificationPayload = {
  pageSize: 25,
  pageIndex: 1,
  sortColumn: '',
  orderBy: 'desc',
  searchValue: '',
};

// Moved into the NavigationDrawer component to support translations.

export default function MainLayout() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const segments = useSegments();
  const insets = useSafeAreaInsets();
  const selectedTheme = useSelector(userTheme);
  const { hasPermission } = usePermission();

  const { notifications, clientQR } = useSelector((state: RootState) => state.themeConfig);
  const [qrVisible, setQrVisible] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [reportSidebarVisible, setReportSidebarVisible] = useState(false);
  const viewRef = useRef<View>(null);
  const [screenshotUri, setScreenshotUri] = useState<string | null>(null);

  const handleBugPress = async () => {
    try {
      const uri = await captureRef(viewRef, {
        format: 'png',
        quality: 0.8,
      });
      setScreenshotUri(uri);
    } catch (err) {
      console.warn('Failed to capture screenshot:', err);
      setScreenshotUri(null);
    }
    setReportSidebarVisible(true);
  };

  const isNotificationsRoute = segments.some((segment) => String(segment) === 'notifications');
  const t = useSelector(currentScreenLangData('layout'));

  const pendingNotifications = useMemo(
    () => notifications?.data.filter((item) => item?.is_read === 0 && item?.status === 'pending'),
    [notifications?.data]
  );

  useEffect(() => {
    dispatch(NotificationList(notificationPayload));
  }, [dispatch]);

  const openNotifications = () => {
    dispatch(NotificationList(notificationPayload));
    router.push(ROUTES.MAIN.NOTIFICATIONS as any);
  };

  const openQR = async () => {
    dispatch(clearClientQR());
    setQrVisible(true);
    const resultAction = await dispatch(CreateClientQr());
    if (!CreateClientQr.fulfilled.match(resultAction)) {
      Toast.show({
        type: 'error',
        text1: 'QR unavailable',
        text2: (resultAction.payload as string) || 'Failed to generate QR code',
      });
    }
  };

  const navigateFromDrawer = (route: string) => {
    setDrawerVisible(false);
    router.replace(route as any);
  };

  return (
    <View ref={viewRef} collapsable={false} style={styles.screen}>
      {!isNotificationsRoute && <View style={[styles.header, { paddingTop: Math.max(insets.top, 8) }]}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => router.replace(ROUTES.MAIN.DASHBOARD as any)}
          style={styles.logoWrap}
        >
          <Image source={require('../../assets/images/logo.png')} style={styles.logo} resizeMode="contain" />
        </TouchableOpacity>

        <View style={styles.headerActions}>
          <HeaderButton icon="bug-outline" color={selectedTheme.primary} onPress={handleBugPress} />
          <HeaderButton icon="menu" color={selectedTheme.primary} onPress={() => setDrawerVisible(true)} />
        </View>
      </View>}

      <View style={styles.tabHost}>
        <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
          <Stack.Screen name="(tabs)" />
        </Stack>
      </View>

      <QRModal
        visible={qrVisible}
        onClose={() => setQrVisible(false)}
        isLoading={clientQR?.isLoading || false}
        qrData={clientQR?.data}
      />
      <NavigationDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        onNavigate={navigateFromDrawer}
        selectedColor={selectedTheme.primary}
        topInset={insets.top}
        bottomInset={insets.bottom}
      />

      {/* Due follow-ups (FOLLOW_UP_POPUP scheduler job), only for users with the Follow-up Popup permission */}
      {hasPermission(permissionModule.FOLLOW_UP_POPUP, permissionActions.VIEW) && <FollowUpPopup />}

      {/* Global Report Ticket — accessible from any screen */}
      <ReportSidebar
        visible={reportSidebarVisible}
        autoFill={true}
        initialScreenshotUri={screenshotUri}
        onHide={() => {
          setReportSidebarVisible(false);
          setScreenshotUri(null);
        }}
      />
    </View>
  );
}

interface HeaderButtonProps {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  color: string;
  badge?: number;
  onPress: () => void;
}

const HeaderButton: React.FC<HeaderButtonProps> = ({ icon, color, badge = 0, onPress }) => (
  <TouchableOpacity activeOpacity={0.75} onPress={onPress} style={styles.headerButton}>
    <MaterialCommunityIcons name={icon} size={23} color={color} />
    {badge > 0 && (
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
      </View>
    )}
  </TouchableOpacity>
);

interface QRModalProps {
  visible: boolean;
  isLoading: boolean;
  qrData: { qr?: string; upiLink?: string; upiId?: string } | null;
  onClose: () => void;
}

const QRModal: React.FC<QRModalProps> = ({ visible, isLoading, qrData, onClose }) => {
  const t: any = useSelector(currentScreenLangData('layout')) || {};
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.qrCard}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t.payment_qr || 'Payment QR'}</Text>
            <TouchableOpacity onPress={onClose}>
              <MaterialCommunityIcons name="close" size={24} color={theme.colors.onSurface} />
            </TouchableOpacity>
          </View>
          {isLoading ? (
            <View style={styles.centerBlock}>
              <ActivityIndicator color={theme.colors.primary} />
              <Text style={styles.mutedText}>{t.loading || 'Loading...'}</Text>
            </View>
          ) : qrData?.qr ? (
            <>
              <Image key={qrData.qr} source={{ uri: qrData.qr }} style={styles.qrImage} resizeMode="contain" />
              <Text style={styles.qrUpiText} numberOfLines={2}>{qrData.upiId || ''}</Text>
              {/* {!!qrData.upiLink && <Text style={styles.qrLinkText} numberOfLines={3}>{qrData.upiLink}</Text>} */}
            </>
          ) : (
            <Text style={styles.mutedText}>{t.no_qr_code_available || 'No QR code available'}</Text>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

interface NavigationDrawerProps {
  visible: boolean;
  selectedColor: string;
  topInset: number;
  bottomInset: number;
  onClose: () => void;
  onNavigate: (route: string) => void;
}

const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  visible,
  selectedColor,
  topInset,
  bottomInset,
  onClose,
  onNavigate,
}) => {
  const t: any = useSelector(currentScreenLangData("common")) || {};
  const s: any = useSelector(currentScreenLangData("layout")) || {};
  const { hasPermission } = usePermission();

  const [openGroups, setOpenGroups] = useState<string[]>(['Dashboard']);

  useEffect(() => {
    if (!visible) {
      setOpenGroups(['Dashboard']);
    }
  }, [visible]);

  const NAV_GROUPS = useMemo(() => {
    const rawGroups: {
      label: string;
      icon: keyof typeof MaterialCommunityIcons.glyphMap;
      children: { label: string; icon: keyof typeof MaterialCommunityIcons.glyphMap; route: string; permission?: boolean }[];
    }[] = [
        {
          label: s?.dashboard || 'Dashboard',
          icon: 'view-dashboard-outline',
          children: [
            { label: s?.dashboard || 'Dashboard', icon: 'view-dashboard', route: ROUTES.MAIN.DASHBOARD, permission: true },
          ],
        },
        {
          label: s?.inventory || 'Inventory',
          icon: 'package-variant-closed',
          children: [
            { label: s?.stock || 'Stock', icon: 'package-variant', route: ROUTES.MAIN.STOCK, permission: hasPermission(permissionModule.STOCK, permissionActions.VIEW) },
            { label: s?.location_stock || 'Location Stock', icon: 'map-marker-path', route: ROUTES.MAIN.LOCATION_STOCK, permission: hasPermission(permissionModule.LOCATION_STOCK, permissionActions.VIEW) },
            { label: s?.serial_codes || 'Serial Codes', icon: 'qrcode', route: ROUTES.MAIN.SERIAL_CODES, permission: hasPermission(permissionModule.SERIAL_CODES, permissionActions.VIEW) },
            { label: s?.projects || 'Projects', icon: 'briefcase-outline', route: ROUTES.MAIN.PROJECTS, permission: hasPermission(permissionModule.PROJECTS, permissionActions.VIEW) },
            { label: s?.project_quotations || 'Project Quotations', icon: 'file-document-edit-outline', route: ROUTES.MAIN.PROJECT_QUOTATIONS, permission: hasPermission(permissionModule.PROJECT_QUOTATIONS, permissionActions.VIEW) },
            { label: s?.project_bom || 'Project BOM', icon: 'clipboard-list-outline', route: ROUTES.MAIN.PROJECT_BOMS, permission: hasPermission(permissionModule.PROJECT_BOM, permissionActions.VIEW) },
            { label: s?.production || 'Production', icon: 'factory', route: ROUTES.MAIN.PRODUCTIONS, permission: hasPermission(permissionModule.PRODUCTION, permissionActions.VIEW) },
            { label: s?.stock_counting || 'Stock Counting', icon: 'counter', route: ROUTES.MAIN.STOCK_COUNTING, permission: hasPermission(permissionModule.STOCK_COUNTING, permissionActions.VIEW) },
            { label: s?.msl || s?.minimum_stock_limit || 'Min Stock Limit (MSL)', icon: 'package-down', route: ROUTES.MAIN.MSL, permission: hasPermission(permissionModule.MSL, permissionActions.VIEW) },
            { label: s?.payment_receipt || 'Payment Receipt', icon: 'receipt', route: '/inventory/payment-receipt', permission: hasPermission(permissionModule.PAYMENT_RECEIPT, permissionActions.VIEW) },
            { label: s?.purchase_enquiry || 'Purchase Enquiry', icon: 'file-question-outline', route: ROUTES.MAIN.NEW_PURCHASE_ENQUIRY, permission: hasPermission(permissionModule.PURCHASE_ENQUIRY, permissionActions.ADD) },
            { label: s?.purchase_enquiry_history || 'Purchase Enquiry History', icon: 'file-document-outline', route: ROUTES.MAIN.PURCHASE_ENQUIRY, permission: hasPermission(permissionModule.PURCHASE_ENQUIRY, permissionActions.VIEW) },
            { label: s?.direct_purchase || 'Direct Purchase', icon: 'cart-plus', route: ROUTES.MAIN.DIRECT_PURCHASE || '/direct-po', permission: hasPermission(permissionModule.DIRECT_PURCHASE, permissionActions.ADD) },
            { label: s?.purchase || 'Purchase', icon: 'cart-arrow-down', route: ROUTES.MAIN.NEW_PURCHASE_ORDER, permission: hasPermission(permissionModule.PURCHASE, permissionActions.ADD) },
            { label: s?.purchase_history || 'Purchase History', icon: 'clipboard-list-outline', route: ROUTES.MAIN.PURCHASE, permission: hasPermission(permissionModule.PURCHASE, permissionActions.VIEW) },
            { label: s?.purchase_return || 'Purchase Return', icon: 'cart-off', route: ROUTES.MAIN.NEW_PURCHASE_RETURN, permission: hasPermission(permissionModule.PURCHASE_RETURN, permissionActions.ADD) },
            { label: s?.purchase_order_return_history || 'Purchase Return History', icon: 'clipboard-text-off-outline', route: ROUTES.MAIN.PURCHASE_RETURN, permission: hasPermission(permissionModule.PURCHASE_RETURN, permissionActions.VIEW) },
            { label: s?.grn || 'GRN', icon: 'receipt-text-outline', route: ROUTES.MAIN.NEW_GRN, permission: hasPermission(permissionModule.GRN, permissionActions.ADD) },
            { label: s?.grn_history || 'GRN History', icon: 'history', route: ROUTES.MAIN.GRN, permission: hasPermission(permissionModule.GRN, permissionActions.VIEW) },
            { label: s?.direct_sales || 'Direct Sales', icon: 'cash-register', route: ROUTES.MAIN.DIRECT_SALES || '/direct-so', permission: hasPermission(permissionModule.DIRECT_SALES, permissionActions.ADD) },
            { label: s?.direct_sale_drafts || 'Direct Sale Drafts', icon: 'file-document-edit-outline', route: ROUTES.MAIN.DIRECT_SALE_DRAFTS, permission: hasPermission(permissionModule.DIRECT_SALE_DRAFT, permissionActions.VIEW) },
            { label: s?.global_sales || 'Global Sales', icon: 'earth', route: ROUTES.MAIN.GLOBAL_SALES, permission: hasPermission(permissionModule.GLOBAL_SALES, permissionActions.ADD) },
            { label: s?.new_sale || 'New Sale', icon: 'currency-inr', route: `${ROUTES.MAIN.SALES}/new`, permission: hasPermission(permissionModule.SALES, permissionActions.ADD) },
            { label: s?.sales_history || 'Sales History', icon: 'poll', route: ROUTES.MAIN.SALES, permission: hasPermission(permissionModule.SALES, permissionActions.VIEW) },
            { label: s?.sales_return || 'Sales Return', icon: 'keyboard-return', route: ROUTES.MAIN.NEWSALEORDERRETURN, permission: hasPermission(permissionModule.SALES_RETURN, permissionActions.ADD) },
            { label: s?.sales_order_return_history || 'Sales Return History', icon: 'history', route: ROUTES.MAIN.SALEORDERRETURN, permission: hasPermission(permissionModule.SALES_RETURN, permissionActions.VIEW) },
            { label: s?.delivery_challan || 'Delivery Challan', icon: 'truck-delivery-outline', route: ROUTES.MAIN.NEW_DELIVERY_CHALLAN, permission: hasPermission(permissionModule.DELIVERY_CHALLAN, permissionActions.ADD) },
            { label: s?.delivery_challan_history || 'Delivery Challan History', icon: 'history', route: ROUTES.MAIN.DELIVERY_CHALLAN, permission: hasPermission(permissionModule.DELIVERY_CHALLAN, permissionActions.VIEW) },
            { label: s?.sales_enquiry || 'Sales Enquiry', icon: 'message-text-outline', route: ROUTES.MAIN.NEW_SALES_ENQUIRY, permission: hasPermission(permissionModule.SALES_ENQUIRY, permissionActions.ADD) },
            { label: s?.sales_enquiry_history || 'Sales Enquiry History', icon: 'message-bulleted', route: ROUTES.MAIN.SALES_ENQUIRY, permission: hasPermission(permissionModule.SALES_ENQUIRY, permissionActions.VIEW) },
            { label: s?.cart || 'Cart', icon: 'cart', route: `${ROUTES.MAIN.CART}`, permission: hasPermission(permissionModule.CART, permissionActions.VIEW) },
            { label: s?.transfer || 'Transfer', icon: 'swap-horizontal', route: `${ROUTES.MAIN.TRANSFER}`, permission: hasPermission(permissionModule.TRANSFER, permissionActions.VIEW) }
          ],
        },
        {
          label: s?.reports || 'Reports',
          icon: 'chart-box-outline',
          children: [
            { label: s?.inward_report || 'Inward Report', icon: 'file-document', route: ROUTES.MAIN.INWARD_REPORT, permission: hasPermission(permissionModule.INWARD, permissionActions.VIEW) },
            { label: s?.sales_report || 'Sales Report', icon: 'chart-bar', route: ROUTES.MAIN.SALE_REPORT, permission: hasPermission(permissionModule.SALES_REPORT, permissionActions.VIEW) },
            { label: s?.salesperson_report || 'Sales Person Report', icon: 'account-tie', route: ROUTES.MAIN.SALESPERSON_REPORT, permission: hasPermission(permissionModule.SALESPERSON_REPORT, permissionActions.VIEW) },
            { label: s?.sales_enquiry_report || 'Sales Enquiry Report', icon: 'chart-line', route: ROUTES.MAIN.SALES_ENQUIRY_REPORT, permission: hasPermission(permissionModule.SALES_ENQUIRY_REPORT, permissionActions.VIEW) },
            { label: s?.purchase_enquiry_report || 'Purchase Enquiry Report', icon: 'chart-timeline', route: ROUTES.MAIN.PURCHASE_ENQUIRY_REPORT, permission: hasPermission(permissionModule.PURCHASE_ENQUIRY_REPORT, permissionActions.VIEW) },
            { label: s?.customer_report || 'Customer Report', icon: 'account-box-outline', route: ROUTES.MAIN.CUSTOMER_REPORT, permission: hasPermission(permissionModule.CUSTOMER_REPORT, permissionActions.VIEW) },
            { label: s?.receivable_gst || 'Receivable GST', icon: 'file-percent', route: ROUTES.MAIN.RECEIVABLE_GST_REPORT, permission: hasPermission(permissionModule.RECEIVABLE_GST, permissionActions.VIEW) },
            { label: s?.payable_gst || 'Payable GST', icon: 'file-percent', route: ROUTES.MAIN.PAYABLE_GST_REPORT, permission: hasPermission(permissionModule.PAYABLE_GST, permissionActions.VIEW) },
            { label: s?.pending_delivery || 'Pending Delivery', icon: 'truck-fast', route: ROUTES.MAIN.PENDING_DELIVERY_REPORT, permission: hasPermission(permissionModule.PENDING_DELIVERY, permissionActions.VIEW) },
            { label: s?.pending_grn || 'Pending GRN', icon: 'truck-check', route: ROUTES.MAIN.PENDING_GRN_REPORT, permission: hasPermission(permissionModule.PENDING_GRN, permissionActions.VIEW) },
            { label: s?.item_wise_po_report || 'Item-wise PO Report', icon: 'file-table-outline', route: ROUTES.MAIN.ITEM_WISE_PO_REPORT, permission: hasPermission(permissionModule.ITEM_WISE_PO_REPORT, permissionActions.VIEW) },
            { label: s?.item_wise_so_report || 'Item-wise SO Report', icon: 'file-table-outline', route: ROUTES.MAIN.ITEM_WISE_SO_REPORT, permission: hasPermission(permissionModule.ITEM_WISE_SO_REPORT, permissionActions.VIEW) },
            { label: s?.item_wise_profit_report || 'Item Wise Profit Report', icon: 'chart-line', route: ROUTES.MAIN.ITEM_WISE_PROFIT_REPORT, permission: hasPermission(permissionModule.ITEM_WISE_PROFIT_REPORT, permissionActions.VIEW) },
            { label: s?.price_history || 'Price History', icon: 'history', route: ROUTES.MAIN.PRICE_HISTORY_REPORT, permission: hasPermission(permissionModule.CONFIRM_PRICE_REPORT, permissionActions.VIEW) },
          ]
        },
        {
          label: s?.master || 'Masters',
          icon: 'database-cog-outline',
          children: [
            { label: s?.users || 'Users', icon: 'account-group', route: ROUTES.MAIN.USERS, permission: hasPermission(permissionModule.USERS, permissionActions.VIEW) },
            { label: s?.customers || 'Customers', icon: 'account-tie', route: ROUTES.MAIN.CUSTOMER, permission: hasPermission(permissionModule.CUSTOMERS, permissionActions.VIEW) },
            { label: s?.vendors || 'Vendors', icon: 'storefront', route: ROUTES.MAIN.VENDOR, permission: hasPermission(permissionModule.VENDORS, permissionActions.VIEW) },
            { label: s?.product_category || 'Product Category', icon: 'shape-plus', route: ROUTES.MAIN.PRODUCT_CATEGORY, permission: hasPermission(permissionModule.PRODUCT_CATEGORY, permissionActions.VIEW) },
            { label: s?.products || 'Products', icon: 'package', route: ROUTES.MAIN.PRODUCT, permission: hasPermission(permissionModule.PRODUCTS, permissionActions.VIEW) },
            { label: s?.companies || 'Companies', icon: 'office-building', route: '/masters/companies', permission: hasPermission(permissionModule.COMPANIES, permissionActions.VIEW) },
            { label: s?.stores || 'Stores', icon: 'store', route: ROUTES.MAIN.STORE, permission: hasPermission(permissionModule.STORES, permissionActions.VIEW) },
            { label: s?.uom || 'UOM', icon: 'ruler', route: ROUTES.MAIN.UOM, permission: hasPermission(permissionModule.UOM, permissionActions.VIEW) },
            { label: s?.bom_templates || 'BOM Templates', icon: 'file-tree-outline', route: ROUTES.MAIN.BOM_TEMPLATES, permission: hasPermission(permissionModule.BOM_TEMPLATES, permissionActions.VIEW) },
            { label: s?.financial_year || 'Financial Year', icon: 'calendar-range', route: ROUTES.MAIN.FINANCIAL_YEAR, permission: hasPermission(permissionModule.FINANCIAL_YEAR, permissionActions.VIEW) },
            { label: s?.bin_locations || 'Bin Location', icon: 'map-marker-multiple', route: ROUTES.MAIN.BIN_LOCATION, permission: hasPermission(permissionModule.BIN_LOCATIONS, permissionActions.VIEW) },
            { label: s?.product_gst_revised || 'Product GST Revised', icon: 'percent', route: ROUTES.MAIN.PRODUCT_GST_REVISED, permission: hasPermission(permissionModule.PRODUCT_GST_REVISED, permissionActions.VIEW) },
            { label: s?.product_price_change || 'Product Price Change', icon: 'tag-outline', route: ROUTES.MAIN.PRODUCT_PRICE_CHANGE, permission: hasPermission(permissionModule.PRODUCT_PRICE_CHANGE, permissionActions.VIEW) },
            { label: s?.cart_token || 'Cart Token', icon: 'ticket-outline', route: ROUTES.MAIN.CARTTOKEN, permission: hasPermission(permissionModule.CART_TOKEN, permissionActions.VIEW) },
            { label: s?.roles || 'Roles', icon: 'badge-account-horizontal', route: ROUTES.MAIN.ROLES, permission: hasPermission(permissionModule.ROLES, permissionActions.VIEW) },
            { label: s?.terms_condition || 'Terms & Condition', icon: 'file-sign', route: ROUTES.MAIN.TERMS_CONDITION, permission: hasPermission(permissionModule.TEARMS_CONDITION, permissionActions.VIEW) },
            { label: s?.permission_templates || 'Permission Templates', icon: 'shield-key-outline', route: ROUTES.MAIN.PERMISSION_TEMPLATE, permission: hasPermission(permissionModule.PERMISSION_TEMPLATE, permissionActions.VIEW) },
            { label: s?.charge_master || 'Charge Master', icon: 'tag-plus-outline', route: ROUTES.MAIN.CHARGE_MASTER, permission: hasPermission(permissionModule.CHARGE_MASTER, permissionActions.VIEW) },
            { label: s?.customer_category || 'Customer Category', icon: 'account-group-outline', route: ROUTES.MAIN.CUSTOMER_CATEGORY, permission: hasPermission(permissionModule.CUSTOMER_CATEGORY, permissionActions.VIEW) },
            { label: s?.scheduler || 'Scheduler', icon: 'timer-cog-outline', route: ROUTES.MAIN.SCHEDULER, permission: hasPermission(permissionModule.SCHEDULER, permissionActions.VIEW) },
          ],
        },
        {
          label: s?.account || 'Accounts',
          icon: 'account-cash',
          children: [
            { label: s?.chart_of_accounts || 'Chart of Accounts', icon: 'chart-tree', route: '/accounts/coa', permission: hasPermission(permissionModule.CHART_OF_ACCOUNTS, permissionActions.VIEW) },
            { label: s?.journal_voucher || 'Journal Voucher', icon: 'book-open-page-variant', route: '/accounts/journal-voucher', permission: hasPermission(permissionModule.JOURNAL_VOUCHER, permissionActions.VIEW) },
            { label: s?.debit_credit_note || 'Debit / Credit Note', icon: 'note-text-outline', route: '/accounts/debit-credit-note', permission: hasPermission(permissionModule.DEBIT_CREDIT_NOTE, permissionActions.VIEW) },
            { label: s?.general_ledger || 'General Ledger', icon: 'book', route: '/accounts/general-ledger', permission: hasPermission(permissionModule.GENERAL_LEDGER, permissionActions.VIEW) },
            { label: s?.trial_balance || 'Trial Balance', icon: 'scale-balance', route: '/accounts/trial-balance', permission: hasPermission(permissionModule.TRIAL_BALANCE, permissionActions.VIEW) },
            { label: s?.balance_sheet || 'Balance Sheet', icon: 'file-chart', route: '/accounts/balance-sheet', permission: hasPermission(permissionModule.BALANCE_SHEET, permissionActions.VIEW) },
            { label: s?.profit_loss || 'Profit & Loss', icon: 'chart-arc', route: '/accounts/profit-loss', permission: hasPermission(permissionModule.PROFIT_AND_LOSS, permissionActions.VIEW) },
            { label: s?.accounts_receivable || 'Accounts Receivable', icon: 'cash-plus', route: '/accounts/receivable', permission: hasPermission(permissionModule.ACCOUNT_RECEIVABLE, permissionActions.VIEW) },
            { label: s?.accounts_payable || 'Accounts Payable', icon: 'cash-minus', route: '/accounts/payable', permission: hasPermission(permissionModule.ACCOUNT_PAYABLE, permissionActions.VIEW) },
            { label: s?.cash_bank_book || 'Cash & Bank Book', icon: 'bank', route: '/accounts/cash-bank', permission: hasPermission(permissionModule.CASH_BANK_BOOK, permissionActions.VIEW) },
            { label: s?.customer_ledger || 'Customer Ledger', icon: 'account-details', route: '/accounts/customer-ledger', permission: hasPermission(permissionModule.CUSTOMER_LEDGER, permissionActions.VIEW) },
            { label: s?.capital_ledger || 'Capital Ledger', icon: 'cash-multiple', route: '/accounts/capital-ledger', permission: hasPermission(permissionModule.CAPITAL_LEDGER, permissionActions.VIEW) },
            { label: s?.customer_outstanding_report || 'Customer Outstanding Report', icon: 'account-alert', route: '/accounts/customer-outstanding', permission: hasPermission(permissionModule.CUSTOMER_OUTSTANDING_REPORT, permissionActions.VIEW) },
            { label: s?.vendor_outstanding_report || 'Vendor Outstanding Report', icon: 'store-alert', route: '/accounts/vendor-outstanding', permission: hasPermission(permissionModule.VENDOR_OUTSTANDING_REPORT, permissionActions.VIEW) },
          ],
        },
        {
          label: s?.history || 'History',
          icon: 'history',
          children: [
            { label: s?.email_history || 'Email History', icon: 'email-outline', route: '/history/email', permission: hasPermission(permissionModule.EMAIL_HISTORY, permissionActions.VIEW) },
            { label: s?.login_history || 'Login History', icon: 'login', route: '/history/login', permission: hasPermission(permissionModule.LOGIN_HISTORY, permissionActions.VIEW) },
            { label: s?.report_history || 'Report History', icon: 'ticket-outline', route: ROUTES.MAIN.REPORT_HISTORY, permission: hasPermission(permissionModule.SUPPORT_TICKET, permissionActions.VIEW) },
            { label: s?.storage_usage || 'Storage Usage', icon: 'database-outline', route: ROUTES.MAIN.STORAGE_USAGE, permission: hasPermission(permissionModule.EMAIL_HISTORY, permissionActions.VIEW) },
            { label: s?.scheduler_history || 'Scheduler History', icon: 'timer-cog-outline', route: ROUTES.MAIN.SCHEDULER_HISTORY, permission: hasPermission(permissionModule.SCHEDULER, permissionActions.HISTORY) || hasPermission(permissionModule.SCHEDULER, permissionActions.VIEW) },
          ]
        }
      ];

    return rawGroups
      .map(group => ({
        ...group,
        children: group.children.filter(child => child.permission)
      }))
      .filter(group => group.children.length > 0);
  }, [s, hasPermission]);

  const toggleGroup = (label: string, isLeaf?: boolean, route?: string) => {
    if (isLeaf && route) {
      onNavigate(route);
      return;
    }
    setOpenGroups((prev) =>
      prev.includes(label) ? prev.filter((g) => g !== label) : [...prev, label]
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.drawerOverlay} onPress={onClose}>
        <Pressable style={[styles.drawer, { paddingTop: Math.max(topInset, 12), paddingBottom: Math.max(bottomInset, 16) }]}>
          <View style={styles.drawerHeader}>
            <Image source={require('../../assets/images/logo.png')} style={styles.drawerLogo} resizeMode="contain" />
            <TouchableOpacity onPress={onClose} style={styles.drawerClose}>
              <MaterialCommunityIcons name="close" size={24} color={theme.colors.onSurface} />
            </TouchableOpacity>
          </View>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.drawerList} showsVerticalScrollIndicator={false}>
            {NAV_GROUPS.map((group) => {
              const isOpen = openGroups.includes(group.label);
              const isSingleChild = group.children.length === 1;
              return (
                <View key={group.label}>
                  {/* Parent Group Row */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={[styles.drawerItem, isOpen && styles.drawerItemOpen]}
                    onPress={() =>
                      isSingleChild
                        ? toggleGroup(group.label, true, group.children[0].route)
                        : toggleGroup(group.label)
                    }
                  >
                    <View style={[styles.drawerIcon, { backgroundColor: `${selectedColor}1A` }]}>
                      <MaterialCommunityIcons name={group.icon} size={21} color={selectedColor} />
                    </View>
                    <Text style={styles.drawerItemText}>{group.label}</Text>
                    {!isSingleChild && (
                      <MaterialCommunityIcons
                        name={isOpen ? 'chevron-down' : 'chevron-right'}
                        size={20}
                        color="#9CA3AF"
                      />
                    )}
                    {/* {isSingleChild && (
                      <MaterialCommunityIcons name="chevron-right" size={20} color="#9CA3AF" />
                    )} */}
                  </TouchableOpacity>

                  {/* Children (shown when expanded) */}
                  {!isSingleChild && isOpen && (
                    <View style={styles.childrenContainer}>
                      {group.children.map((child) => (
                        <TouchableOpacity
                          key={child.label}
                          activeOpacity={0.8}
                          style={styles.childItem}
                          onPress={() => onNavigate(child.route)}
                        >
                          <View style={styles.childDot} />
                          <MaterialCommunityIcons name={child.icon} size={18} color={selectedColor} style={{ marginRight: 8 }} />
                          <Text style={styles.childItemText}>{child.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
          <View style={styles.drawerFooter}>
            <Text style={styles.footerText}>
              © {new Date().getFullYear()} Powered By WeServe Codes Pvt. Ltd.
            </Text>
            <Image 
              source={require('../../assets/images/Weserve_logo.png')} 
              style={styles.footerLogo} 
              resizeMode="contain" 
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  header: {
    minHeight: 66,
    paddingHorizontal: theme.spacing.m,
    paddingBottom: theme.spacing.s,
    backgroundColor: theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.outline,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoWrap: {
    flexShrink: 1,
    minWidth: 0,
  },
  logo: {
    width: 132,
    height: 42,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.s,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: theme.colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  tabHost: {
    flex: 1,
    minHeight: 0,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    padding: theme.spacing.m,
  },
  qrCard: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: 8,
    padding: theme.spacing.m,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.m,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.onSurface,
  },
  centerBlock: {
    minHeight: 120,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.s,
  },
  mutedText: {
    color: '#6B7280',
    textAlign: 'center',
  },
  qrImage: {
    width: 220,
    height: 220,
    alignSelf: 'center',
  },
  qrUpiText: {
    marginTop: theme.spacing.m,
    color: theme.colors.onSurface,
    fontWeight: '800',
    textAlign: 'center',
  },
  qrLinkText: {
    marginTop: theme.spacing.s,
    color: '#6B7280',
    fontSize: 12,
    textAlign: 'center',
  },
  drawerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    alignItems: 'flex-end',
  },
  drawer: {
    width: '86%',
    maxWidth: 380,
    height: '100%',
    backgroundColor: theme.colors.background,
    paddingHorizontal: theme.spacing.m,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.m,
  },
  drawerLogo: {
    width: 132,
    height: 42,
  },
  drawerClose: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
  },
  drawerList: {
    paddingBottom: theme.spacing.xl,
  },
  drawerItem: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    padding: theme.spacing.s,
    marginBottom: theme.spacing.xs,
    backgroundColor: theme.colors.surface,
  },
  drawerIcon: {
    width: 38,
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.s,
  },
  drawerItemText: {
    flex: 1,
    color: theme.colors.onSurface,
    fontWeight: '800',
  },
  drawerItemOpen: {
    backgroundColor: '#f0fdf9',
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  childrenContainer: {
    marginLeft: theme.spacing.m,
    marginBottom: theme.spacing.xs,
    borderLeftWidth: 2,
    borderLeftColor: '#E5E7EB',
    paddingLeft: theme.spacing.s,
  },
  childItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: theme.spacing.s,
    borderRadius: 8,
  },
  childDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D1D5DB',
    marginRight: 10,
  },
  childItemText: {
    flex: 1,
    color: theme.colors.onSurface,
    fontWeight: '600',
    fontSize: 14,
  },
  drawerFooter: {
    alignItems: 'center',
    paddingTop: theme.spacing.m,
    paddingBottom: theme.spacing.xs,
    borderTopWidth: 1,
    borderTopColor: theme.colors.outline,
    marginTop: 'auto',
  },
  footerText: {
    fontSize: 12,
    color: theme.colors.onSurface,
    opacity: 0.7,
    marginBottom: 4,
  },
  footerLogo: {
    width: 100,
    height: 30,
  },
});
