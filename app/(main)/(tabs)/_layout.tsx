import React, { useState, useCallback } from 'react';
import { Tabs, usePathname } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSelector, useDispatch } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  RootState,
  currentScreenLangData,
  userTheme,
  AppDispatch,
  CreateClientQr,
  clearClientQR,
  setLanguage,
  setClientUserLanguage,
  NotificationList,
} from '@store';
import NotificationSidebar from '@components/NotificationSidebar';


const notificationPayload = {
  pageSize: 25,
  pageIndex: 1,
  sortColumn: '',
  orderBy: 'desc',
  searchValue: '',
};
import { CommonStyles as styles } from '@/src/styles/common-styles';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  ActivityIndicator,
  Image,
  SafeAreaView,
} from 'react-native';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import Toast from 'react-native-toast-message';
import { useTranslation } from 'react-i18next';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@constants/permission-constants';

// ─── QR Modal ───────────────────────────────────────────────────────────────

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
      <Pressable style={tabStyles.modalOverlay} onPress={onClose}>
        <Pressable style={tabStyles.qrCard}>
          <View style={tabStyles.modalHeader}>
            <Text style={tabStyles.modalTitle}>{t.payment_qr || 'Payment QR'}</Text>
            <TouchableOpacity onPress={onClose}>
              <MaterialCommunityIcons name="close" size={24} color={theme.colors.onSurface} />
            </TouchableOpacity>
          </View>
          {isLoading ? (
            <View style={tabStyles.centerBlock}>
              <ActivityIndicator color={theme.colors.primary} />
              <Text style={tabStyles.mutedText}>{t.loading || 'Loading...'}</Text>
            </View>
          ) : qrData?.qr ? (
            <>
              <Image key={qrData.qr} source={{ uri: qrData.qr }} style={tabStyles.qrImage} resizeMode="contain" />
              <Text style={tabStyles.qrUpiText} numberOfLines={2}>{qrData.upiId || ''}</Text>
            </>
          ) : (
            <Text style={tabStyles.mutedText}>{t.no_qr_code_available || 'No QR code available'}</Text>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

// ─── Language Modal ──────────────────────────────────────────────────────────

interface LanguageModalProps {
  visible: boolean;
  currentLang: string;
  onClose: () => void;
  onSelect: (lang: string) => void;
}

const LANGUAGE_OPTIONS = [
  { label: 'English', value: 'en' },
  { label: 'हिंदी', value: 'hi' },
  { label: 'ગુજરાતી', value: 'gu' },
];

const LanguageModal: React.FC<LanguageModalProps> = ({ visible, currentLang, onClose, onSelect }) => {
  const t: any = useSelector(currentScreenLangData('layout')) || {};
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={tabStyles.modalOverlay} onPress={onClose}>
        <Pressable style={tabStyles.langCard}>
          <View style={tabStyles.modalHeader}>
            <Text style={tabStyles.modalTitle}>{t.select_language || 'Select Language'}</Text>
            <TouchableOpacity onPress={onClose}>
              <MaterialCommunityIcons name="close" size={24} color={theme.colors.onSurface} />
            </TouchableOpacity>
          </View>
          {LANGUAGE_OPTIONS.map((opt) => {
            const isSelected = currentLang === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                style={[tabStyles.langOption, isSelected && tabStyles.langOptionSelected]}
                onPress={() => onSelect(opt.value)}
                activeOpacity={0.8}
              >
                <Text style={[tabStyles.langLabel, isSelected && tabStyles.langLabelSelected]}>
                  {opt.label}
                </Text>
                {isSelected && (
                  <MaterialCommunityIcons name="check-circle" size={20} color={theme.colors.primary} />
                )}
              </TouchableOpacity>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

// ─── Tab Icon with Badge ──────────────────────────────────────────────────────

interface TabIconProps {
  name: keyof typeof MaterialCommunityIcons.glyphMap;
  color: string;
  size: number;
  badge?: number;
}

const TabIconWithBadge: React.FC<TabIconProps> = ({ name, color, size, badge }) => (
  <View style={{ width: size + 8, height: size + 8, alignItems: 'center', justifyContent: 'center' }}>
    <MaterialCommunityIcons name={name} size={size} color={color} />
    {badge != null && badge > 0 && (
      <View style={tabStyles.badge}>
        <Text style={tabStyles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
      </View>
    )}
  </View>
);

// ─── Main Layout ─────────────────────────────────────────────────────────────

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch<AppDispatch>();
  const selectedTheme = useSelector(userTheme);
  const fontSize = useSelector((state: RootState) => state.themeConfig.fontSize);
  const language = useSelector((state: RootState) => state.themeConfig.language);
  const { clientQR } = useSelector((state: RootState) => state.themeConfig);
  const { notifications } = useSelector((state: RootState) => state.themeConfig);
  const t = useSelector(currentScreenLangData('layout'));
  const { i18n } = useTranslation();

  const [qrVisible, setQrVisible] = useState(false);
  const [langVisible, setLangVisible] = useState(false);
  const [followUpsVisible, setFollowUpsVisible] = useState(false);

  // Count pending follow-up notifications
  const pendingCount = notifications?.data?.filter((n: any) => n?.is_read === 0 && n?.status === 'pending')?.length ?? 0;

  const pendingNotifications = React.useMemo(
    () => (notifications?.data || []).filter((item: any) => item?.is_read === 0 && item?.status === 'pending'),
    [notifications?.data]
  );

  const loadNotifications = useCallback(() => {
    dispatch(NotificationList(notificationPayload));
  }, [dispatch]);

  const openFollowUps = useCallback(() => {
    loadNotifications();
    setFollowUpsVisible(true);
  }, [loadNotifications]);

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

  const handleLanguageSelect = async (lang: string) => {
    dispatch(setLanguage(lang));
    try {
      await dispatch(setClientUserLanguage({ language: lang }));
    } catch (_) { /* ignore */ }
    i18n.changeLanguage(lang);
    setLangVisible(false);
    Toast.show({ type: 'success', text1: 'Language updated' });
  };

  const pathname = usePathname();

  const canNotification = hasPermission(permissionModule.MAIN_HEADER, permissionActions.NOTIFICATION);
  const canQR = hasPermission(permissionModule.MAIN_HEADER, permissionActions.UPI_QR);
  const canLanguage = hasPermission(permissionModule.MAIN_HEADER, permissionActions.LANGUAGE);

  // Active state calculations for highlighting bottom tabs
  const isDashboardActive = pathname === '/dashboard';
  const isProfileActive = ['/profile', '/edit-profile', '/change-company', '/settings', '/add-reminder'].includes(pathname);

  return (
    <>
      <Tabs
        backBehavior="history"
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: selectedTheme.primary,
          tabBarInactiveTintColor: '#6B7280',
          tabBarStyle: [
            styles.tabBarStyle,
            {
              height: 64 + Math.max(insets.bottom, 0),
              paddingBottom: 8 + Math.max(insets.bottom, 0),
            },
          ],
        }}
      >
        <Tabs.Screen
          name="dashboard"
          options={{
            title: t.dashboard,
            tabBarLabelStyle: [
              styles.tabBarLabelStyle,
              {
                fontSize: 11 + fontSize,
                color: isDashboardActive ? selectedTheme.primary : '#6B7280',
              },
            ],
            tabBarIcon: ({ size }) => (
              <MaterialCommunityIcons name="home" size={size} color={isDashboardActive ? selectedTheme.primary : '#6B7280'} />
            ),
          }}
        />
        <Tabs.Screen
          name="notifications"
          options={{
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="follow-ups-tab"
          options={{
            tabBarItemStyle: canNotification ? undefined : { display: 'none' },
            title: t.reminders || 'Follow Ups',
            tabBarLabelStyle: [
              styles.tabBarLabelStyle,
              {
                fontSize: 11 + fontSize,
                color: followUpsVisible ? selectedTheme.primary : '#6B7280',
              },
            ],
            tabBarIcon: ({ size }) => (
              <TabIconWithBadge name="bell-outline" color={followUpsVisible ? selectedTheme.primary : '#6B7280'} size={size} badge={pendingCount} />
            ),
          }}
          listeners={{
            tabPress: (e) => {
              e.preventDefault();
              if (canNotification) {
                openFollowUps();
              }
            },
          }}
        />
        <Tabs.Screen
          name="qr-code"
          options={{
            tabBarItemStyle: canQR ? undefined : { display: 'none' },
            title: 'QR Code',
            tabBarLabelStyle: [
              styles.tabBarLabelStyle,
              {
                fontSize: 11 + fontSize,
                color: qrVisible ? selectedTheme.primary : '#6B7280',
              },
            ],
            tabBarIcon: ({ size }) => (
              <MaterialCommunityIcons name="qrcode-scan" size={size} color={qrVisible ? selectedTheme.primary : '#6B7280'} />
            ),
          }}
          listeners={{
            tabPress: (e) => {
              e.preventDefault();
              if (canQR) {
                openQR();
              }
            },
          }}
        />
        <Tabs.Screen
          name="language"
          options={{
            tabBarItemStyle: canLanguage ? undefined : { display: 'none' },
            title: 'Language',
            tabBarLabelStyle: [
              styles.tabBarLabelStyle,
              {
                fontSize: 11 + fontSize,
                color: langVisible ? selectedTheme.primary : '#6B7280',
              },
            ],
            tabBarIcon: ({ size }) => (
              <MaterialCommunityIcons name="earth" size={size} color={langVisible ? selectedTheme.primary : '#6B7280'} />
            ),
          }}
          listeners={{
            tabPress: (e) => {
              e.preventDefault();
              if (canLanguage) {
                setLangVisible(true);
              }
            },
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: t.profile,
            tabBarLabelStyle: [
              styles.tabBarLabelStyle,
              {
                fontSize: 11 + fontSize,
                color: isProfileActive ? selectedTheme.primary : '#6B7280',
              },
            ],
            tabBarIcon: ({ size }) => (
              <MaterialCommunityIcons name="account-circle" size={size} color={isProfileActive ? selectedTheme.primary : '#6B7280'} />
            ),
          }}
        />

        {/* Hidden screens (still accessible via router.push) */}
        <Tabs.Screen
          name="edit-profile"
          options={{
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />

        <Tabs.Screen
          name="change-company"
          options={{
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="add-reminder"
          options={{
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
      </Tabs>

      <QRModal
        visible={qrVisible}
        onClose={() => setQrVisible(false)}
        isLoading={clientQR?.isLoading || false}
        qrData={clientQR?.data || null}
      />

      <LanguageModal
        visible={langVisible}
        currentLang={language}
        onClose={() => setLangVisible(false)}
        onSelect={handleLanguageSelect}
      />

      {/* Follow Ups Full-Screen Modal (covers tab bar) */}
      <Modal
        visible={followUpsVisible}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setFollowUpsVisible(false)}
      >
        <SafeAreaView style={tabStyles.followUpsContainer}>
          <View style={tabStyles.followUpsHeader}>
            <View style={{ flex: 1 }}>
              <Text style={tabStyles.followUpsTitle}>{t.reminders || 'Follow Ups'}</Text>
            </View>
            <TouchableOpacity onPress={() => setFollowUpsVisible(false)} style={tabStyles.followUpsClose}>
              <MaterialCommunityIcons name="close" size={22} color={theme.colors.onSurface} />
            </TouchableOpacity>
          </View>
          <View style={{ flex: 1 }}>
            <NotificationSidebar
              notifications={pendingNotifications}
              isLoading={notifications?.isLoading || false}
              onRefresh={loadNotifications}
            />
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const tabStyles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: 8,
    backgroundColor: theme.colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '900',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  qrCard: {
    backgroundColor: theme.colors.background,
    borderRadius: 16,
    padding: 20,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 380,
  },
  langCard: {
    backgroundColor: theme.colors.background,
    borderRadius: 16,
    padding: 20,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 340,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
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
    gap: 8,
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
    marginTop: 12,
    color: theme.colors.onSurface,
    fontWeight: '800',
    textAlign: 'center',
  },
  langOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: '#F8F9FA',
    gap: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  langOptionSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: `${theme.colors.primary}12`,
  },
  langFlag: {
    fontSize: 22,
  },
  langLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.onSurface,
  },
  langLabelSelected: {
    color: theme.colors.primary,
  },
  followUpsContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  followUpsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: theme.colors.background,
  },
  followUpsTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.colors.onSurface,
  },
  followUpsClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
