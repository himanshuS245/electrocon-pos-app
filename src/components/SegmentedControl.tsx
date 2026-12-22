import React from 'react';
import { View, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useSelector } from 'react-redux';
import { userTheme } from '@store';
import { theme as globalTheme } from '@theme';

interface Option {
  label: string;
  value: any;
}

interface SegmentedControlProps {
  options: Option[];
  value: any;
  onSelect: (value: any) => void;
  containerStyle?: ViewStyle;
  disabled?: boolean;
}

const SegmentedControl: React.FC<SegmentedControlProps> = ({ options = [], value, onSelect, containerStyle, disabled }) => {
  const selectedTheme = useSelector(userTheme);
  const safeOptions = options || [];

  return (
    <View style={[styles.container, containerStyle]}>
      {safeOptions.map((option, index) => {
        const isActive = String(option.value) === String(value);
        const isFirst = index === 0;
        const isLast = index === safeOptions.length - 1;

        return (
          <TouchableOpacity
            key={String(option.value)}
            onPress={() => !disabled && onSelect(option.value)}
            activeOpacity={disabled ? 1 : 0.7}
            disabled={disabled}
            style={[
              styles.segment,
              { borderColor: selectedTheme.primary },
              isActive && { backgroundColor: selectedTheme.primary },
              isFirst && styles.firstSegment,
              isLast && styles.lastSegment,
              !isFirst && { borderLeftWidth: 0 },
              disabled && { opacity: 0.5 },
            ]}
          >
            <Text
              numberOfLines={2}
              style={[
                styles.text,
                { color: selectedTheme.primary },
                isActive && styles.activeText,
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    width: '100%',
    height: 52,
  },
  segment: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    backgroundColor: 'white',
  },
  firstSegment: {
    borderTopLeftRadius: 10,
    borderBottomLeftRadius: 10,
  },
  lastSegment: {
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  activeText: {
    color: 'white',
  },
});

export default SegmentedControl;
