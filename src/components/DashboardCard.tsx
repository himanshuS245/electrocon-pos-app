import React from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { Surface } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@theme';
import { Utils } from '../constants/utils';
import { CommonStyles } from '@/src/styles/common-styles';


interface DashboardCardProps {
  title: string;
  value?: string | number;
  subtitle?: string;
  todayValue?: string | number;
  monthValue?: string | number;
  count?: number;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  color?: string;
  todayLabel?: string;
  monthLabel?: string;
}

const DashboardCard: React.FC<DashboardCardProps> = ({
  title,
  value,
  subtitle,
  todayValue,
  monthValue,
  count,
  icon,
  color = theme.colors.primary,
  todayLabel = 'Today:',
  monthLabel = 'This Month:',
}) => {
  return (
    <Surface style={[styles.card, { borderLeftColor: color }]} elevation={1}>
      <View style={styles.header}>
        <Text style={[styles.title, { color }]}>{title}</Text>
        <MaterialCommunityIcons name={icon} size={24} color={color} />
      </View>

      {value !== undefined ? (
        <View style={styles.countContainer}>
          <Text style={styles.countText} numberOfLines={2}>{value}</Text>
          {subtitle ? <Text style={styles.subtitleText}>{subtitle}</Text> : null}
        </View>
      ) : count !== undefined ? (
        <View style={styles.countContainer}>
          <Text style={styles.countText}>{count}</Text>
        </View>
      ) : (
        <View style={styles.statsContainer}>
          <View style={styles.statLine}>
            <Text style={[styles.label, { color }]}>{todayLabel}</Text>
            <Text style={styles.value}>{Utils.RupeesDisplay(todayValue)}</Text>
          </View>
          <View style={styles.statLine}>
            <Text style={[styles.label, { color }]}>{monthLabel}</Text>
            <Text style={styles.value}>{Utils.RupeesDisplay(monthValue)}</Text>
          </View>
        </View>
      )}
    </Surface>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.roundness,
    padding: theme.spacing.m,
    marginVertical: theme.spacing.s,
    borderLeftWidth: 5,
    width: '100%',
  },
  header: {
    ...CommonStyles.rowSpaceBetween,
    marginBottom: theme.spacing.s,
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    flex: 1,
    marginRight: 4,
  },
  countContainer: {
    alignItems: 'flex-start',
  },
  countText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.onSurface,
  },
  subtitleText: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  statsContainer: {
    gap: theme.spacing.xs,
  },
  statLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  value: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.onSurface,
  },
});

export default DashboardCard;
