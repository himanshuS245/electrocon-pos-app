import React from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator, TextInput as RNTextInput } from 'react-native';
import { Surface, useTheme } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export interface SessionItem {
  accesstoken_id: string;
  is_web: boolean;
  browser?: {
    name?: string;
    userAgent?: string;
  };
  os?: {
    name?: string;
  };
  device?: {
    type?: string;
    model?: string;
  };
  network?: {
    ip_address?: string;
  };
  created_on?: string;
}

export interface ActiveSessionsData {
  sessions?: SessionItem[];
  max_web_login_count?: number;
  max_app_login_count?: number;
}

export interface ActiveSessionsListProps {
  data: ActiveSessionsData | null;
  canLogout?: boolean;
  onSessionLogout?: (accesstoken_id: string) => void;
  loading?: boolean;
  currentTokenId?: string | null;
  canEdit?: boolean;
  maxWebCount?: number | string;
  maxAppCount?: number | string;
  onMaxWebCountChange?: (val: string) => void;
  onMaxAppCountChange?: (val: string) => void;
}

import { useSelector } from 'react-redux';
import { currentScreenLangData } from '@store';

export const ActiveSessionsList: React.FC<ActiveSessionsListProps> = ({
  data,
  canLogout = false,
  onSessionLogout,
  loading = false,
  currentTokenId = null,
  canEdit = false,
  maxWebCount,
  maxAppCount,
  onMaxWebCountChange,
  onMaxAppCountChange,
}) => {
  const theme = useTheme();
  const t = useSelector(currentScreenLangData('users'));

  if (!data) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color={theme.colors.primary} />
      </View>
    );
  }

  const { sessions = [], max_web_login_count = 2, max_app_login_count = 2 } = data;
  const currentMaxWeb = maxWebCount !== undefined ? String(maxWebCount) : String(max_web_login_count ?? 2);
  const currentMaxApp = maxAppCount !== undefined ? String(maxAppCount) : String(max_app_login_count ?? 2);

  const webSessions = sessions.filter((s) => s.is_web);
  const appSessions = sessions.filter((s) => !s.is_web);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr).toLocaleString();
    } catch {
      return dateStr;
    }
  };

  const formatSessionInfo = (session: SessionItem) => {
    const isWeb = session.is_web;

    // Normalize OS name & version
    let rawOs = session.os?.name || '';
    if (rawOs.toLowerCase() === 'android') rawOs = 'Android';
    else if (rawOs.toLowerCase() === 'ios') rawOs = 'iOS';
    else if (rawOs.toLowerCase() === 'windows') rawOs = 'Windows';
    else if (rawOs.toLowerCase() === 'macos') rawOs = 'macOS';
    else rawOs = rawOs ? (rawOs.charAt(0).toUpperCase() + rawOs.slice(1)) : (isWeb ? 'Web OS' : 'Mobile OS');

    const osVersion = session.os?.version ? ` ${session.os.version}` : '';
    const formattedOs = `${rawOs}${osVersion}`.trim();

    // Normalize Device Model
    let rawDevice = session.device?.model || session.device?.type || (isWeb ? 'Desktop' : 'Mobile Device');
    if (rawDevice === 'Mobile') rawDevice = 'Mobile Device';

    // Normalize Title / Browser
    let title = session.browser?.name || (isWeb ? 'Web Browser' : '');
    if (!isWeb) {
      if (session.browser?.name && session.browser.name !== 'React Native') {
        title = `${session.browser.name} (${rawOs})`;
      } else if (rawDevice && rawDevice !== 'Mobile Device') {
        title = `${rawDevice} (${rawOs})`;
      } else {
        title = `${rawOs} Mobile App`;
      }
    } else {
      title = title || 'Web Browser';
    }

    const ip = session.network?.ip_address || '—';

    // Icon
    let iconName = 'monitor';
    if (!isWeb) {
      const lowOs = rawOs.toLowerCase();
      if (lowOs.includes('android')) iconName = 'android';
      else if (lowOs.includes('ios') || lowOs.includes('apple')) iconName = 'cellphone-apple';
      else iconName = 'cellphone';
    }

    return {
      title,
      os: formattedOs,
      device: rawDevice,
      ip,
      iconName,
      isWeb,
    };
  };

  const renderCard = (session: SessionItem) => {
    const isCurrent = currentTokenId && session.accesstoken_id === currentTokenId;
    const info = formatSessionInfo(session);

    return (
      <View
        key={session.accesstoken_id}
        style={[
          styles.card,
          isCurrent && { borderColor: theme.colors.primary, borderWidth: 1.5, backgroundColor: `${theme.colors.primary}0D` },
        ]}
      >
        <View style={[styles.cardIcon, !info.isWeb && { backgroundColor: '#EFF6FF' }]}>
          <MaterialCommunityIcons
            name={info.iconName as any}
            size={22}
            color={info.isWeb ? theme.colors.primary : '#2563EB'}
          />
        </View>

        <View style={styles.cardInfo}>
          <View style={styles.cardHeader}>
            <Text style={styles.browserName} numberOfLines={1}>{info.title}</Text>
            {isCurrent && (
              <View style={[styles.badge, { backgroundColor: theme.colors.primary }]}>
                <Text style={styles.badgeText}>{t.current_session || 'Current'}</Text>
              </View>
            )}
          </View>

          <View style={styles.cardMeta}>
            <Text style={styles.metaItem}>
              <MaterialCommunityIcons name="cog-outline" size={12} color="#64748B" /> {info.os}
            </Text>
            <Text style={styles.metaItem}>
              <MaterialCommunityIcons name="cube-outline" size={12} color="#64748B" /> {info.device}
            </Text>
            <Text style={styles.metaItem}>
              <MaterialCommunityIcons name="wifi" size={12} color="#64748B" /> {info.ip}
            </Text>
          </View>

          <Text style={styles.timeText}>
            <MaterialCommunityIcons name="clock-outline" size={12} color="#94A3B8" /> {formatDate(session.created_on)}
          </Text>
        </View>

        {canLogout && (
          <TouchableOpacity
            disabled={loading || Boolean(isCurrent)}
            onPress={() => onSessionLogout && onSessionLogout(session.accesstoken_id)}
            style={[
              styles.logoutButton,
              isCurrent && styles.disabledLogout,
            ]}
          >
            <MaterialCommunityIcons
              name="logout"
              size={20}
              color={isCurrent ? '#CBD5E1' : theme.colors.error}
            />
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {canEdit && (
        <View style={styles.editLimitsContainer}>
          <Text style={styles.editLimitsTitle}>
            <MaterialCommunityIcons name="tune" size={16} color={theme.colors.primary} /> {t.max_concurrent_logins || 'Max Concurrent Login Limits'}
          </Text>
          <View style={styles.editLimitsRow}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>
                <MaterialCommunityIcons name="monitor" size={14} color="#64748B" /> {t.max_web_sessions || 'Max Web Sessions'}
              </Text>
              <RNTextInput
                style={styles.numberInput}
                keyboardType="number-pad"
                value={String(currentMaxWeb)}
                onChangeText={(text) => onMaxWebCountChange && onMaxWebCountChange(text.replace(/[^0-9]/g, ''))}
              />
            </View>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>
                <MaterialCommunityIcons name="cellphone" size={14} color="#64748B" /> {t.max_app_sessions || 'Max App Sessions'}
              </Text>
              <RNTextInput
                style={styles.numberInput}
                keyboardType="number-pad"
                value={String(currentMaxApp)}
                onChangeText={(text) => onMaxAppCountChange && onMaxAppCountChange(text.replace(/[^0-9]/g, ''))}
              />
            </View>
          </View>
        </View>
      )}

      {/* Web Sessions Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            <MaterialCommunityIcons name="monitor" size={16} color="#334155" /> {t.web_sessions || 'Web Sessions'}
          </Text>
          <View style={[styles.countBadge, webSessions.length >= currentMaxWeb && styles.fullBadge]}>
            <Text style={[styles.countBadgeText, webSessions.length >= currentMaxWeb && styles.fullBadgeText]}>
              {webSessions.length} / {currentMaxWeb}
            </Text>
          </View>
        </View>
        {webSessions.length > 0 ? (
          webSessions.map(renderCard)
        ) : (
          <Text style={styles.emptyText}>{t.no_active_web_sessions || 'No active web sessions.'}</Text>
        )}
      </View>

      {/* App Sessions Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            <MaterialCommunityIcons name="cellphone" size={16} color="#334155" /> {t.app_sessions || 'App Sessions'}
          </Text>
          <View style={[styles.countBadge, appSessions.length >= currentMaxApp && styles.fullBadge]}>
            <Text style={[styles.countBadgeText, appSessions.length >= currentMaxApp && styles.fullBadgeText]}>
              {appSessions.length} / {currentMaxApp}
            </Text>
          </View>
        </View>
        {appSessions.length > 0 ? (
          appSessions.map(renderCard)
        ) : (
          <Text style={styles.emptyText}>{t.no_active_app_sessions || 'No active app sessions.'}</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  loadingContainer: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  countBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  fullBadge: {
    backgroundColor: '#FEE2E2',
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  fullBadgeText: {
    color: '#EF4444',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  cardIcon: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    flex: 1,
    gap: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  browserName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    flexShrink: 1,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  cardMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaItem: {
    fontSize: 11,
    color: '#64748B',
  },
  timeText: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  logoutButton: {
    padding: 8,
    borderRadius: 6,
  },
  disabledLogout: {
    opacity: 0.5,
  },
  emptyText: {
    fontSize: 13,
    color: '#94A3B8',
    fontStyle: 'italic',
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  editLimitsContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  editLimitsTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  editLimitsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  fieldGroup: {
    flex: 1,
    gap: 4,
  },
  fieldLabel: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  numberInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 14,
    color: '#0F172A',
  },
});

export default ActiveSessionsList;
