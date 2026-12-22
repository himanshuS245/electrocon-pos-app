import React from 'react';
import { Text as RNText, TextProps, StyleSheet, TextStyle } from 'react-native';
import { useSelector } from 'react-redux';
import { RootState } from '@store';
import { FONT_VARIANTS, DEFAULT_FONT_SIZE } from '../constants/common-constants';

export interface AppTextProps extends TextProps {
  variant?: keyof typeof FONT_VARIANTS;
  children?: React.ReactNode;
}

/**
 * A custom Text component that automatically applies a global font size offset.
 * It preserves UI hierarchy by scaling whatever base size is provided (from styles or variant).
 */
export const AppText: React.FC<AppTextProps> = ({ style, variant, children, ...props }) => {
  const fontSizeOffset = useSelector((state: RootState) => Number(state.themeConfig.fontSize) || 0);

  // Flatten styles to get the base font size if it exists
  const flattenedStyle = (StyleSheet.flatten(style) || {}) as TextStyle;

  // Resolve base size: 1. Variant, 2. Style, 3. Default (12)
  const baseSize = variant
    ? FONT_VARIANTS[variant]
    : (flattenedStyle.fontSize || DEFAULT_FONT_SIZE);

  const finalStyle: TextStyle = {
    ...flattenedStyle,
    fontSize: baseSize + fontSizeOffset,
  };

  return (
    <RNText {...props} style={finalStyle}>
      {children}
    </RNText>
  );
};

export default AppText;
