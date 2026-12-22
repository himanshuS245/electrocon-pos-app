import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@theme';

export type CardAction = {
  key: string;
  label: string;
  icon: string; // MaterialCommunityIcons name
  color?: string;
};

export type CardField = {
  label: string;
  value: string | React.ReactNode;
  fullWidth?: boolean;
};

interface CommonCardProps {
  title: string;
  subtitle?: string;
  badge?: {
    label: string;
    active: boolean;
  };
  fields?: CardField[];
  actions?: CardAction[];
  onActionPress?: (key: string) => void;
  style?: ViewStyle;
  onPress?: () => void;
  headerLeft?: React.ReactNode;
  headerRight?: React.ReactNode;
  actionLayout?: 'horizontal' | 'vertical';
}

const CommonCard: React.FC<CommonCardProps> = ({
  title,
  subtitle,
  badge,
  fields = [],
  actions = [],
  onActionPress,
  style,
  onPress,
  headerLeft,
  headerRight,
  actionLayout = 'horizontal',
}) => {
  return (
    <TouchableOpacity
      style={[styles.card, style]}
      onPress={onPress}
      activeOpacity={onPress ? 0.8 : 1}
    >
      {/* Card header */}
      {(headerLeft || headerRight || title || subtitle || badge) ? (
        <View style={styles.cardHeader}>
          {headerLeft ? (
            <View style={styles.cardTitleSection}>{headerLeft}</View>
          ) : (
            (title || subtitle) ? (
              <View style={styles.cardTitleSection}>
                {title ? <Text style={styles.cardTitle} variant="title" numberOfLines={1}>{title}</Text> : null}
                {subtitle ? (
                  <Text style={styles.cardSubtitle} variant="subtitle" numberOfLines={1}>{subtitle}</Text>
                ) : null}
              </View>
            ) : null
          )}

          <View style={styles.headerRight}>
            {headerRight ? headerRight : (
              badge ? (
                <View style={[styles.badge, badge.active ? styles.badgeActive : styles.badgeInactive]}>
                  <Text style={[styles.badgeText, badge.active ? styles.badgeActiveText : styles.badgeInactiveText]}>
                    {badge.label}
                  </Text>
                </View>
              ) : null
            )}
          </View>
        </View>
      ) : null}

      {/* Fields grid */}
      {fields.length > 0 && (
        <View style={styles.fieldsGrid}>
          {fields.map((field, idx) => (
            <View
              key={idx}
              style={[
                styles.fieldItem,
                field.fullWidth ? styles.fieldFull : { width: fields.length >= 3 ? '33.33%' : '50%' }
              ]}
            >
              <Text style={styles.fieldLabel}>{field.label}</Text>
              {typeof field.value === 'string' || typeof field.value === 'number' ? (
                <Text style={styles.fieldValue} numberOfLines={2}>{field.value ?? '—'}</Text>
              ) : (
                field.value
              )}
            </View>
          ))}
        </View>
      )}

      {/* Actions */}
      {actions.length > 0 && (
        <>
          <View style={styles.divider} />
          <View style={[styles.actionsRow, actionLayout === 'vertical' && styles.actionsRowVertical]}>
            {actions.map((action) => (
              <TouchableOpacity
                key={action.key}
                style={[styles.actionBtn, actionLayout === 'vertical' && styles.actionBtnVertical]}
                onPress={() => onActionPress?.(action.key)}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons
                  name={action.icon as any}
                  size={22}
                  color={action.color || theme.colors.primary}
                />
                <Text style={[
                  styles.actionLabel,
                  { color: action.color || theme.colors.primary },
                  actionLayout === 'vertical' && styles.actionLabelVertical
                ]}>
                  {action.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.background,
    borderRadius: 14,
    marginHorizontal: theme.spacing.m,
    marginBottom: theme.spacing.s,
    paddingHorizontal: theme.spacing.m,
    paddingTop: theme.spacing.m,
    paddingBottom: theme.spacing.s,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.outline,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.s,
  },
  cardTitleSection: {
    flex: 1,
    marginRight: theme.spacing.s,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.onSurface,
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  badgeActive: {
    backgroundColor: '#dcfce7',
  },
  badgeInactive: {
    backgroundColor: '#fee2e2',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  badgeActiveText: {
    color: '#16a34a',
  },
  badgeInactiveText: {
    color: '#dc2626',
  },
  fieldsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: theme.spacing.xs,
  },
  fieldItem: {
    width: '50%',
    paddingRight: theme.spacing.s,
    marginBottom: theme.spacing.s,
  },
  fieldFull: {
    width: '100%',
  },
  fieldLabel: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '500',
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  fieldValue: {
    fontSize: 13,
    color: theme.colors.onSurface,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.outline,
    marginVertical: theme.spacing.xs,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.m,
  },
  actionsRowVertical: {
    justifyContent: 'space-evenly',
    gap: 0,
    paddingVertical: 4,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: theme.spacing.xs,
  },
  actionBtnVertical: {
    flexDirection: 'column',
    flex: 1,
    gap: 2,
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  actionLabelVertical: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
});

export default CommonCard;
