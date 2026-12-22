import React from 'react';
import { View, TouchableOpacity, ScrollView } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { useSelector } from 'react-redux';
import { userTheme } from '@store';

export interface StatusOption {
  id: string | number;
  name: string;
  count?: number;
}

interface StatusTabsProps {
  options: StatusOption[];
  activeId: string | number;
  onSelect: (id: string | number) => void;
  showCounts?: boolean;
}

const StatusTabs: React.FC<StatusTabsProps> = ({
  options,
  activeId,
  onSelect,
  showCounts = true,
}) => {
  const selectedTheme = useSelector(userTheme);

  return (
    <View style={styles.statusTabsContainer}>
      <View style={styles.statusWrapGrid}>
        {options.map((option) => {
          const isActive = option.id === activeId;
          return (
            <TouchableOpacity
              key={option.id}
              activeOpacity={0.8}
              onPress={() => onSelect(option.id)}
              style={[
                styles.statusPill,
                isActive && { backgroundColor: selectedTheme.primary, borderColor: selectedTheme.primary }
              ]}
            >
              <Text style={[styles.statusPillText, isActive && styles.statusPillTextActive]}>
                {option.name}
              </Text>
              {showCounts && typeof option.count === 'number' && (
                <View style={[styles.statusCountBadge, isActive && styles.statusCountBadgeActive]}>
                  <Text style={[styles.statusCountText, isActive && styles.statusCountTextActive]}>
                    {option.count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

export default StatusTabs;
