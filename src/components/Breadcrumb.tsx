import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@theme';
import { useRouter } from 'expo-router';
import { useSelector } from 'react-redux';
import { userTheme } from '@store';

export interface BreadcrumbPath {
  label: string;
  route?: string;
}

interface BreadcrumbProps {
  paths: BreadcrumbPath[];
}

const Breadcrumb: React.FC<BreadcrumbProps> = ({ paths }) => {
  const router = useRouter();
  const selectedTheme = useSelector(userTheme);

  return (
    <View style={styles.container}>
      {paths.map((path, index) => {
        const isLast = index === paths.length - 1;

        return (
          <View key={index} style={styles.segment}>
            <TouchableOpacity
              onPress={() => path.route && router.push(path.route as any)}
              disabled={!path.route || isLast}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.label,
                  isLast ? styles.lastLabel : { color: selectedTheme.primary },
                ]}
              >
                {path.label}
              </Text>
            </TouchableOpacity>
            {!isLast && (
              <MaterialCommunityIcons
                name="chevron-right"
                size={16}
                color="#94A3B8"
                style={styles.separator}
              />
            )}
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.s,
    marginBottom: theme.spacing.s,
    flexWrap: 'wrap',
    gap: theme.spacing.xs
  },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  lastLabel: {
    color: '#64748B',
    fontWeight: '400',
  },
  separator: {
    marginHorizontal: 4,
  },
});

export default Breadcrumb;
