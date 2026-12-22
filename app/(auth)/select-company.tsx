import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Surface, RadioButton, Button, List, useTheme } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import { useRouter } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch, setDefaultCompanyAsync } from '@store';
import Toast from 'react-native-toast-message';
import { ROUTES } from '@constants/route-constants';
import { CommonStyles as styles } from '@/src/styles/common-styles';

export default function SelectCompanyScreen() {
  const theme = useTheme();
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const { companiesList, tempToken, isLoading } = useSelector((state: RootState) => state.auth);
  const [selectedCompany, setSelectedCompany] = useState<number | null>(companiesList?.[0]?.company_id ?? null);

  const handleProceed = async () => {
    if (selectedCompany === null) {
      Toast.show({
        type: 'error',
        text1: 'Please select a company to continue',
      });
      return;
    }

    if (!tempToken) {
      Toast.show({
        type: 'error',
        text1: 'Session expired. Please login again.',
      });
      router.replace(ROUTES.AUTH.LOGIN as any);
      return;
    }

    try {
      const resultAction = await dispatch(setDefaultCompanyAsync({
        company_id: selectedCompany,
        token: tempToken
      }));

      if (setDefaultCompanyAsync.fulfilled.match(resultAction)) {
        Toast.show({
          type: 'success',
          text1: 'Company selected successfully',
        });
        router.replace(ROUTES.MAIN.DASHBOARD as any);
      } else {
        const errorMsg = (resultAction.payload as any)?.message || String(resultAction.payload || 'Failed to set company');
        Toast.show({
          type: 'error',
          text1: errorMsg,
        });
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'An unexpected error occurred',
      });
    }
  };

  if (!companiesList || companiesList.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Text>No companies available for selection.</Text>
        <Button mode="contained" onPress={() => router.replace(ROUTES.AUTH.LOGIN as any)} style={{ marginTop: 20 }}>
          Back to Login
        </Button>
      </View>
    );
  }

  return (
    <View style={styles.authContainer}>
      <ScrollView contentContainerStyle={styles.authScrollContent}>
        <Surface style={styles.authCard} elevation={2}>
          <Text variant="title" style={styles.authTitle}>Select Company</Text>
          <Text variant="subtitle" style={styles.authSubtitle}>
            Please select a company to proceed to the dashboard.
          </Text>

          <View style={styles.authListContainer}>
            <RadioButton.Group
              onValueChange={(value) => setSelectedCompany(Number(value))}
              value={selectedCompany?.toString() || ''}
            >
              <List.Section>
                {companiesList.map((company) => (
                  <List.Item
                    key={company.company_id}
                    title={company.company_name}
                    description={company.description}
                    left={() => <RadioButton value={company.company_id.toString()} />}
                    onPress={() => setSelectedCompany(company.company_id)}
                    style={styles.authListItem}
                  />
                ))}
              </List.Section>
            </RadioButton.Group>
          </View>

          <Button
            mode="contained"
            onPress={handleProceed}
            loading={isLoading}
            disabled={isLoading || selectedCompany === null}
            style={styles.authButton}
            contentStyle={styles.authButtonContent}
          >
            Proceed
          </Button>

          <Button
            mode="outlined"
            onPress={() => router.replace(ROUTES.AUTH.LOGIN as any)}
            disabled={isLoading}
            style={styles.authBackButton}
          >
            Cancel
          </Button>
        </Surface>
      </ScrollView>

      <View style={styles.authFooter}>
        <Text variant="bodySmall" style={styles.authCopyright}>
          &copy; {new Date().getFullYear()} WeServe Codes Pvt. Ltd.
        </Text>
      </View>
    </View>
  );
}


