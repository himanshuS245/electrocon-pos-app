import React from 'react';
import { View, StyleProp, ViewStyle, TextStyle } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { inventoryStyles } from '../styles/inventory-styles';

interface BadgeProps {
  label: string;
  severity?: number | string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export default function Badge({ label, severity = 1, style, textStyle }: BadgeProps) {
  // Map legacy string severities to numbers if needed, or use directly
  const getSeverityKey = () => {
    if (typeof severity === 'number') return `badge-${severity}`;

    const lowerSeverity = String(severity).toLowerCase();
    switch (lowerSeverity) {
      case 'success': return 'badge-4';
      case 'warning': return 'badge-3';
      case 'danger':
      case 'error': return 'badge-8';
      case 'info': return 'badge-2';
      default: return lowerSeverity.startsWith('badge-') ? lowerSeverity : `badge-${severity}`;
    }
  };

  const severityKey = getSeverityKey() as keyof typeof inventoryStyles;
  const dynamicStyle = inventoryStyles[severityKey] || inventoryStyles['badge-1'];

  return (
    <View style={[inventoryStyles.badge as any, dynamicStyle as any, style]}>
      <Text style={[inventoryStyles.badge as any, dynamicStyle as any, textStyle]}>{label}</Text>
    </View>
  );
}
