import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSelector } from 'react-redux';
import { userTheme } from '@store';
import BottomModal from './BottomModal';
import { theme } from '@theme';
import { currentScreenLangData } from '../store';
interface ColumnDef {
  field: string;
  header: string;
  required?: boolean;
}

interface GridConfigModalProps {
  visible: boolean;
  onHide: () => void;
  columns: ColumnDef[];
  currentConfig: Record<string, 'show' | 'hide'>;
  onSave: (newConfig: Record<string, 'show' | 'hide'>) => void;
  loading?: boolean;
}

const GridConfigModal: React.FC<GridConfigModalProps> = ({
  visible,
  onHide,
  columns = [],
  currentConfig,
  onSave,
  loading = false,
}) => {
  const { width } = useWindowDimensions();
  const selectedTheme = useSelector(userTheme);
  const [localConfig, setLocalConfig] = useState<Record<string, 'show' | 'hide'>>({});
  const t = useSelector(currentScreenLangData("common"));

  const safeColumns = columns || [];

  useEffect(() => {
    if (visible) {
      // Initialize with current config, but ensure required fields are 'show'
      const initialConfig = { ...(currentConfig || {}) };
      safeColumns.forEach(col => {
        if (col.required) {
          initialConfig[col.field] = 'show';
        }
      });
      setLocalConfig(initialConfig);
    }
  }, [visible, currentConfig, columns]);

  const handleToggle = (field: string, isVisible: boolean) => {
    setLocalConfig((prev) => ({
      ...prev,
      [field]: isVisible ? 'show' : 'hide',
    }));
  };

  const handleSelectAll = (checked: boolean) => {
    const newConfig = { ...localConfig };
    safeColumns.forEach((col) => {
      if (!col.required) {
        newConfig[col.field] = checked ? 'show' : 'hide';
      }
    });
    setLocalConfig(newConfig);
  };

  const activeColumns = safeColumns.filter((c) => !c.required);
  const allSelected = activeColumns.every((col) => localConfig[col.field] !== 'hide');

  const handleSave = () => {
    // Final check to ensure required fields are 'show' before saving
    const finalConfig = { ...localConfig };
    safeColumns.forEach(col => {
      if (col.required) {
        finalConfig[col.field] = 'show';
      }
    });
    onSave(finalConfig);
  };

  // Responsive column count based on width
  const numColumns = width > 400 ? 3 : 2;
  const itemWidth = (width - theme.spacing.m * 2 - (numColumns - 1) * 8) / numColumns;

  return (
    <BottomModal
      visible={visible}
      onHide={onHide}
      title={t.grid_configuration}
      onSubmit={handleSave}
      loading={loading}
    >
      <View style={styles.container}>
        <Text style={styles.description}>
          {t.grid_config_desc}
        </Text>

        {activeColumns.length > 0 && (
          <TouchableOpacity
            style={styles.selectAll}
            onPress={() => handleSelectAll(!allSelected)}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons
              name={allSelected ? 'checkbox-marked' : 'checkbox-blank-outline'}
              size={24}
              color={allSelected ? selectedTheme.primary : theme.colors.outline}
            />
            <Text style={styles.selectAllText}>{t.select_all}</Text>
          </TouchableOpacity>
        )}

        <View style={styles.grid}>
          {columns && columns?.map((col) => {
            const isRequired = col.required === true;
            const isVisible = isRequired || localConfig[col.field] !== 'hide';

            return (
              <TouchableOpacity
                key={col.field}
                style={[styles.gridItem, { width: itemWidth }]}
                onPress={() => !isRequired && handleToggle(col.field, !isVisible)}
                disabled={isRequired}
                activeOpacity={0.6}
              >
                <MaterialCommunityIcons
                  name={isVisible ? 'checkbox-marked' : 'checkbox-blank-outline'}
                  size={20}
                  color={isRequired ? '#D1D5DB' : isVisible ? selectedTheme.primary : theme.colors.outline}
                />
                <Text
                  style={[
                    styles.itemText,
                    isRequired && styles.requiredText,
                    !isVisible && styles.hiddenText
                  ]}
                  numberOfLines={2}
                >
                  {col.header}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </BottomModal>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: -24,
    paddingBottom: 0,
  },
  description: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 4,
  },
  selectAll: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  selectAllText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.onSurface,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gridItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 6,
  },
  itemText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.onSurface,
  },
  requiredText: {
    color: '#9CA3AF',
  },
  hiddenText: {
    color: '#6B7280',
  },
});

export default GridConfigModal;
