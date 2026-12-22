import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';

interface AccountDisplayProps {
  name: string;
  number?: string | number;
}

export const AccountDisplay: React.FC<AccountDisplayProps> = ({ name, number }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.name}>{name}</Text>
      {number && <Text style={styles.number}>({number})</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  name: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
  },
  number: {
    fontSize: 11,
    color: '#6B7280',
    marginLeft: 4,
  },
});

export default AccountDisplay;
