import React, { useState } from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { AppText as Text } from './AppText';
import { theme } from '@theme';

interface ToggleLongTextProps {
  text?: string;
  maxLength?: number;
}

const ToggleLongText: React.FC<ToggleLongTextProps> = ({ text = '', maxLength = 30 }) => {
  const [expanded, setExpanded] = useState(false);

  const isLong = text?.length > maxLength;
  const displayText = expanded || !isLong
    ? text
    : text?.substring(0, maxLength) + '...';

  if (!text) {
    return <Text style={styles.text}>-</Text>;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.text}>
        {displayText}
        {isLong && (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setExpanded(!expanded)}
            style={styles.toggleButton}
          >
            <Text style={styles.toggleText}>
              {expanded ? ' Show less' : ' Show more'}
            </Text>
          </TouchableOpacity>
        )}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  text: {
    fontSize: 12,
    color: theme.colors.onSurface,
  },
  toggleButton: {
    marginLeft: 4,
  },
  toggleText: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
});

export default ToggleLongText;
