import React from 'react';
import { StyleSheet, TextStyle, ViewStyle } from 'react-native';
import { TextInput } from 'react-native-paper';

interface InputNumberProps {
  label: string;
  value: string | number;
  onChangeText: (val: string) => void;
  allowDecimal?: boolean;
  disabled?: boolean;
  error?: boolean;
  mode?: 'flat' | 'outlined';
  style?: TextStyle | TextStyle[];
  placeholder?: string;
  dense?: boolean;
  contentStyle?: any;
  outlineStyle?: any;
  outlineColor?: string;
}

const InputNumber: React.FC<InputNumberProps> = ({
  label,
  value,
  onChangeText,
  allowDecimal = true,
  disabled = false,
  error = false,
  mode = 'outlined',
  style,
  placeholder,
  dense = false,
  contentStyle,
  outlineStyle,
  outlineColor,
}) => {
  const handleChange = (text: string) => {
    let cleaned = text.replace(/[^0-9.]/g, '');
    if (!allowDecimal) {
      cleaned = cleaned.replace(/\./g, '');
    } else {
      const parts = cleaned.split('.');
      if (parts.length > 2) {
        cleaned = parts[0] + '.' + parts.slice(1).join('');
      }
      if (parts.length === 2) {
        cleaned = parts[0] + '.' + parts[1].substring(0, 2);
      }
    }

    onChangeText(cleaned);
  };

  const isNanVal = (typeof value === 'number' && isNaN(value)) || value === 'NaN' || value === undefined || value === null;

  return (
    <TextInput
      label={label}
      value={isNanVal ? '' : String(value === 0 && placeholder ? '' : value)}
      onChangeText={handleChange}
      keyboardType={allowDecimal ? 'decimal-pad' : 'number-pad'}
      disabled={disabled}
      error={error}
      mode={mode}
      style={[styles.input, style]}
      placeholder={placeholder}
      outlineStyle={[styles.outline, outlineStyle]}
      outlineColor={outlineColor}
      dense={dense}
      contentStyle={contentStyle}
    />
  );
};

const styles = StyleSheet.create({
  input: {
    backgroundColor: '#fff',
  },
  outline: {
    borderRadius: 8,
  },
});

export default InputNumber;
