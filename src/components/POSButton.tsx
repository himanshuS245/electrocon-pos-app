import React from 'react';
import { StyleSheet, StyleProp, ViewStyle, TextStyle } from 'react-native';
import { Button } from 'react-native-paper';
import { theme } from '@theme';

interface POSButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'contained' | 'outlined' | 'text';
  size?: 'small' | 'medium' | 'large';
  icon?: string;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  disabled?: boolean;
  buttonColor?: string;
  textColor?: string;
}

export default function POSButton({
  label,
  onPress,
  variant = 'contained',
  size = 'medium',
  icon,
  style,
  labelStyle,
  disabled = false,
  buttonColor,
  textColor,
}: POSButtonProps) {
  return (
    <Button
      mode={variant}
      onPress={onPress}
      icon={icon}
      disabled={disabled}
      style={[
        styles.button,
        variant === 'outlined' && styles.outlined,
        size === 'small' && styles.small,
        style,
      ]}
      labelStyle={[
        styles.label,
        size === 'small' && styles.smallLabel,
        labelStyle,
      ]}
      contentStyle={[
        size === 'small' && styles.smallContent,
      ]}
      textColor={textColor || (variant === 'contained' ? '#ffffff' : theme.colors.primary)}
      buttonColor={buttonColor || (variant === 'contained' ? theme.colors.primary : 'transparent')}
    >
      {label}
    </Button>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 8,
    justifyContent: 'center',
  },
  outlined: {
    borderColor: theme.colors.primary,
    borderWidth: 1,
  },
  small: {
    minWidth: 80,
  },
  smallContent: {
    height: 32,
  },
  label: {
    fontSize: 14,
    marginVertical: 8,
  },
  smallLabel: {
    fontSize: 12,
    marginVertical: 4,
    marginHorizontal: 8,
  },
});
