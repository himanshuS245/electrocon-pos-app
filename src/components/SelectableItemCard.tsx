import React from 'react';
import { TouchableOpacity, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useSelector } from 'react-redux';
import { userTheme } from '@store';
import { theme } from '@theme';

interface SelectableItemCardProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  style?: any;
}

const SelectableItemCard: React.FC<SelectableItemCardProps> = ({
  label,
  selected,
  onPress,
  style,
}) => {
  const selectedTheme: any = useSelector(userTheme);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={[
        styles.container,
        selected && { borderColor: selectedTheme.primary, backgroundColor: `${selectedTheme.primary}10` },
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          selected && { color: selectedTheme.primary, fontWeight: '700' },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
  },
});

export default SelectableItemCard;
