import { MD3LightTheme as DefaultTheme } from 'react-native-paper';

export type ThemeColorConfig = {
  colorId: number;
  primary: string;
  hover: string;
  focus: string;
  shadow: string;
};

export const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#1ba09b',
    secondary: '#3076b0ff',
    error: '#e24545',
    success: '#22c55e',
    background: '#ffffff',
    surface: '#F8F9FD',
    onSurface: '#000000',
    outline: '#E0E0E0',
  },
  spacing: {
    xxs: 2,
    xs: 4,
    xss: 6,
    s: 8,
    ss: 10,
    sl: 12,
    m: 16,
    l: 24,
    xl: 32,
  },
  roundness: 10, // Match web $border-radius
};

export type AppTheme = typeof theme;

export const createAppTheme = (themeColors?: Partial<ThemeColorConfig>, fontOffset = 0) => {
  if (themeColors?.primary) {
    theme.colors.primary = themeColors.primary;
  }
  if (themeColors?.focus) {
    theme.colors.secondary = themeColors.focus;
  }

  const fonts = Object.fromEntries(
    Object.entries(theme.fonts).map(([key, value]) => {
      if (value && typeof value === 'object' && 'fontSize' in value && typeof value.fontSize === 'number') {
        return [key, { ...value, fontSize: value.fontSize + fontOffset }];
      }

      return [key, value];
    })
  );

  return {
    ...theme,
    colors: {
      ...theme.colors,
      primary: themeColors?.primary || theme.colors.primary,
      secondary: themeColors?.focus || theme.colors.secondary,
    },
    fonts,
  };
};

export default theme;
