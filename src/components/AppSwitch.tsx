import React from 'react';
import { Switch, SwitchProps, View, StyleSheet, Platform } from 'react-native';
import { useSelector } from 'react-redux';
import { userTheme } from '@store';

interface AppSwitchProps extends SwitchProps {
  // Custom props can be added here
}

const AppSwitch: React.FC<AppSwitchProps> = (props) => {
  const selectedTheme = useSelector(userTheme);
  const { disabled, value, style, trackColor, thumbColor, ...rest } = props;

  // Visual feedback for disabled state
  const opacity = disabled ? 0.4 : 1;

  const defaultTrackColor = {
    false: '#E5E7EB',
    true: `${selectedTheme.primary}50`
  };

  const defaultThumbColor = value ? selectedTheme.primary : '#9CA3AF';

  return (
    <View style={[{ opacity }, style]}>
      <Switch
        {...rest}
        value={value}
        disabled={disabled}
        trackColor={trackColor || defaultTrackColor}
        thumbColor={thumbColor || defaultThumbColor}
        // Apply a standard scale if not provided in style
        style={Platform.OS === 'ios' ? { transform: [{ scale: 0.8 }] } : { transform: [{ scale: 1 }] }}
      />
    </View>
  );
};

export default AppSwitch;
