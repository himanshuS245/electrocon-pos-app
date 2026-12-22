import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Surface } from 'react-native-paper';
import { theme } from '@theme';
import { CommonStyles } from '@/src/styles/common-styles';

interface QuickLinkCardProps {
  label: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  color: string;
  onPress?: () => void;
}

const QuickLinkCard: React.FC<QuickLinkCardProps> = ({ label, icon, color, onPress }) => {
  return (
    <Surface style={styles.surface} elevation={1}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          { borderTopColor: color },
          pressed && styles.pressed,
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: `${color}1A` }]}>
          <MaterialCommunityIcons name={icon} size={24} color={color} />
        </View>
        <Text style={styles.label} numberOfLines={2}>{label}</Text>
      </Pressable>
    </Surface>
  );
};

const styles = StyleSheet.create({
  surface: {
    flex: 1,
    minWidth: 142,
    borderRadius: theme.roundness,
    marginBottom: theme.spacing.s,
    backgroundColor: theme.colors.background,
  },
  card: {
    minHeight: 96,
    borderTopWidth: 4,
    borderRadius: theme.roundness,
    padding: theme.spacing.m,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.background,
  },
  pressed: {
    opacity: 0.75,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 8,
    ...CommonStyles.centerContent,
    marginBottom: theme.spacing.s,
  },
  label: {
    minHeight: 34,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '700',
    color: theme.colors.onSurface,
    textAlign: 'center',
  },
});

export default QuickLinkCard;
