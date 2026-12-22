import React from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';

interface AccountNumberDisplayProps {
  name?: string;
  number?: string | number;
  style?: object;
}

/**
 * Displays an account name with its account number as a small badge — mirrors
 * the web `AccountDisplay` component used across all account reports.
 */
const AccountNumberDisplay: React.FC<AccountNumberDisplayProps> = ({ name, number, style }) => {
  return (
    <View style={[styles.container, style]}>
      <Text style={styles.name}>{name || '-'}</Text>
      {number ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{number}</Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  name: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
    flexShrink: 1,
  },
  badge: {
    backgroundColor: theme.colors.primary ?? '#EEF2FF',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.primary,
  },
});

export default AccountNumberDisplay;
