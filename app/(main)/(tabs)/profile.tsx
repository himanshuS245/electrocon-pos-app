import React, { useCallback, useMemo, useState } from 'react';
import {
  ScrollView,
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Modal,
} from 'react-native';
import ConfirmDialog from '@/src/components/ConfirmDialog';
import { AppText as Text } from '@components/AppText';
import { Surface, Button, IconButton } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  AppDispatch,
  RootState,
  fetchProfile,
  logout,
  currentScreenLangData,
  userTheme,
  fetchUserSessionsAsync,
  logoutSessionsAsync,
  logoutCurrentAsync,
} from '@store';
import { theme } from '@theme';
import { Utils } from '@/src/constants/utils';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ROUTES } from '@constants/route-constants';
import ActiveSessionsList from '@components/ActiveSessionsList';
import Toast from 'react-native-toast-message';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import ExportSalesDataModal from '@components/ExportSalesDataModal';

export default function ProfileScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { profile, user, sessions } = useSelector((state: RootState) => state.auth);
  const selectedTheme = useSelector(userTheme);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [sessionsModalVisible, setSessionsModalVisible] = useState(false);
  const [exportSalesModalVisible, setExportSalesModalVisible] = useState(false);

  const canProfile = hasPermission(permissionModule.MAIN_HEADER, permissionActions.PROFILE);

  const t = useSelector(currentScreenLangData('profile'));
  const c = useSelector(currentScreenLangData('common'));
  const l = useSelector(currentScreenLangData('layout'));
  const tUsers = useSelector(currentScreenLangData('users'));
  const tScheduler = useSelector(currentScreenLangData('scheduler')) || {};

  const profileData = profile?.data || user;

  const loadProfile = useCallback(() => {
    dispatch(fetchProfile());
  }, [dispatch]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  const initials = useMemo(() => {
    const first = profileData?.first_name?.[0] || '';
    const last = profileData?.last_name?.[0] || '';
    return `${first}${last}`.toUpperCase() || 'U';
  }, [profileData?.first_name, profileData?.last_name]);

  const avatarUri = useMemo(() => {
    if (profileData?.logo) {
      const baseURL = process.env.EXPO_PUBLIC_MINIO_BUCKET_PATH || '';
      return `${baseURL}/${profileData.logo}`.replace(/([^:])\/\//g, '$1/');
    }
    return null;
  }, [profileData?.logo]);

  const handleLogout = async () => {
    try {
      await dispatch(logoutCurrentAsync());
    } catch (e) {
      console.warn('Logout API error:', e);
    } finally {
      await Utils.clearAuthData();
      dispatch(logout());
      router.replace('/login');
    }
  };

  const handleOpenSessions = async () => {
    setSessionsModalVisible(true);
    if (profileData?.user_id) {
      dispatch(fetchUserSessionsAsync(profileData.user_id));
    }
  };

  const handleSessionLogout = async (accesstoken_id: string) => {
    const resultAction = await dispatch(logoutSessionsAsync([accesstoken_id]));
    if (logoutSessionsAsync.fulfilled.match(resultAction)) {
      Toast.show({ type: 'success', text1: 'Session logged out' });
    } else {
      Toast.show({ type: 'error', text1: 'Failed to logout session' });
    }
  };

  const menuCards = [
    hasPermission(permissionModule.MAIN_HEADER, permissionActions.CHANGE_COMPANY) && {
      key: 'companies',
      icon: 'office-building-outline' as const,
      label: l.companies || 'Companies',
      subtitle: c.select_company || 'Select & switch company',
      color: '#1cc88a',
      onPress: () => router.push(ROUTES.MAIN.CHANGE_COMPANY as any),
    },
    hasPermission(permissionModule.MAIN_HEADER, permissionActions.THEME_SETTINGS) && {
      key: 'settings',
      icon: 'cog-outline' as const,
      label: l.settings || 'Settings',
      subtitle: t.theme_lang_font || 'Theme, language, font size',
      color: '#f6c23e',
      onPress: () => router.push(ROUTES.MAIN.SETTINGS as any),
    },
    hasPermission(permissionModule.MAIN_HEADER, permissionActions.ADD_REMINDER) && {
      key: 'follow_ups',
      icon: 'bell-plus-outline' as const,
      label: l.add_reminders || 'Add Follow Ups',
      subtitle: t.set_reminders_followups || 'Set reminders & follow ups',
      color: '#e74a3b',
      onPress: () => router.push(ROUTES.MAIN.ADD_REMINDER as any),
    },
    hasPermission(permissionModule.MAIN_HEADER, permissionActions.ACTIVE_SESSIONS) && {
      key: 'sessions',
      icon: 'monitor-multiple' as const,
      label: tUsers.active_sessions || l.active_sessions || 'Active Sessions',
      subtitle: tUsers.view_active_sessions || 'Manage active web & app logins',
      color: '#4e73df',
      onPress: handleOpenSessions,
    },
    hasPermission(permissionModule.MAIN_HEADER, permissionActions.EXPORT_SALES_DATA) && {
      key: 'export_sales_data',
      icon: 'file-excel-outline' as const,
      label: l.export_sales_data || 'Export Sales Data',
      subtitle: l.export_sales_data_subtitle || 'Download Sales Tally Excel (.xlsx)',
      color: '#16a34a',
      onPress: () => setExportSalesModalVisible(true),
    },
  ].filter(Boolean) as {
    key: string;
    icon: any;
    label: string;
    subtitle: string;
    color: string;
    onPress: () => void;
  }[];

  if (profile?.isLoading && !profile?.data) {
    return (
      <View style={styles.centerContent}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.mainContent}>
        {/* Profile Header Card */}
        {canProfile && (
          <TouchableOpacity
            style={styles.headerCard}
            activeOpacity={0.75}
            onPress={() => router.push('/edit-profile' as any)}
          >
            <View style={[styles.cardIconWrap, { backgroundColor: `${selectedTheme.primary}18`, width: 42, height: 55, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }]}>
              <MaterialCommunityIcons name="account-outline" size={25} color={selectedTheme.primary} />
            </View>
            <View style={styles.headerInfo}>
              <Text style={styles.headerName} numberOfLines={1}>
                {t.personal_info || 'Personal Information'}
              </Text>
              <Text style={styles.headerEmail} numberOfLines={1}>
                {t.edit_profile || 'Edit profile & change password'}
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={25} color="#C4C9D4" />
          </TouchableOpacity>
        )}

        {/* Menu Cards */}
        <View style={styles.cardsSection}>
          {menuCards.map((card) => (
            <TouchableOpacity
              key={card.key}
              style={styles.menuCard}
              onPress={card.onPress}
              activeOpacity={0.75}
            >
              <View style={[styles.cardIconWrap, { backgroundColor: `${card.color}18` }]}>
                <MaterialCommunityIcons name={card.icon} size={25} color={card.color} />
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.cardLabel}>{card.label}</Text>
                <Text style={styles.cardSubtitle} numberOfLines={1}>{card.subtitle}</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={25} color="#C4C9D4" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Sign Out Button */}
        <TouchableOpacity
          style={styles.signOutBtn}
          onPress={() => setShowLogoutConfirm(true)}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons name="logout" size={18} color={theme.colors.error} />
          <Text style={styles.signOutText}>{l.sign_out || 'Sign Out'}</Text>
        </TouchableOpacity>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Image
          source={require('../../../assets/images/Weserve_logo.png')}
          style={styles.footerLogo}
          resizeMode="contain"
        />
        <Text style={styles.footerText}>
          © {new Date().getFullYear()} Powered By WeServe Codes Pvt. Ltd.
        </Text>
      </View>

      {/* Confirm Logout Dialog */}
      <ConfirmDialog
        visible={showLogoutConfirm}
        message={l.sign_out_confirmation || 'Are you sure you want to sign out?'}
        onConfirm={() => {
          setShowLogoutConfirm(false);
          handleLogout();
        }}
        onCancel={() => setShowLogoutConfirm(false)}
      />

      {/* Active Sessions Modal */}
      <Modal
        visible={sessionsModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSessionsModalVisible(false)}
      >
        <View style={sessionsModalStyles.overlay}>
          <View style={sessionsModalStyles.contentCard}>
            <View style={sessionsModalStyles.header}>
              <Text style={sessionsModalStyles.title}>
                <MaterialCommunityIcons name="monitor-multiple" size={20} color={selectedTheme.primary} /> {tUsers.active_sessions || l.active_sessions || 'Active Sessions'}
              </Text>
              <TouchableOpacity onPress={() => setSessionsModalVisible(false)}>
                <IconButton icon="close" size={20} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ flexShrink: 1, marginTop: 4 }} contentContainerStyle={{ paddingBottom: 0 }} showsVerticalScrollIndicator={false}>
              <ActiveSessionsList
                data={sessions?.data}
                canLogout={true}
                onSessionLogout={handleSessionLogout}
                loading={sessions?.logoutLoading}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Export Sales Data (Tally Excel) Modal */}
      <ExportSalesDataModal
        visible={exportSalesModalVisible}
        onClose={() => setExportSalesModalVisible(false)}
      />
    </ScrollView>
  );
}

const sessionsModalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  contentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F6FA',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  mainContent: {
    flex: 1,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F4F6FA',
  },

  // Header Card (Now styled as a white card, similar to menu cards)
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginHorizontal: 16,
    marginTop: 14,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  avatarContainer: {
    // Keep clean
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  avatarPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  avatarInitials: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  headerInfo: {
    flex: 1,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.2,
  },
  headerEmail: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  usernameBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 2,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  usernameText: {
    fontSize: 11,
    fontWeight: '700',
  },

  // Menu Cards
  cardsSection: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
  },
  menuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1.5,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardIconWrap: {
    width: 42,
    height: 60,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
  },
  cardLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.onSurface,
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#8A94A6',
    marginTop: 1,
  },

  // Sign Out
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginHorizontal: 16,
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  signOutText: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.error,
  },

  // Footer
  footer: {
    alignItems: 'center',
    paddingTop: 16,
    paddingBottom: 16,
    marginTop: 20,
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: '#EEF0F5',
    marginHorizontal: 16,
  },
  footerLogo: {
    width: 105,
    height: 24,
    opacity: 0.75,
  },
  footerText: {
    fontSize: 10.5,
    color: '#A0A8B4',
    textAlign: 'center',
  },
});
