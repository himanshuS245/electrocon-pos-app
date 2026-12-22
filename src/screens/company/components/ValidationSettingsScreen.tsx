import React, { useEffect } from 'react';
import { View, ScrollView, Switch, StyleSheet, ActivityIndicator } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { Surface } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams } from 'expo-router';
import Toast from 'react-native-toast-message';

import { AppDispatch, userTheme } from '@store';
import {
  GetValidationSettings,
  UpdateValidationSettings,
  validation_settings,
  validation_settings_loading,
} from '../companySlice';
import PageContainer from '@components/PageContainer';
import Breadcrumb from '@components/Breadcrumb';
import ROUTES from '@constants/route-constants';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const ENTITIES = [
  {
    key: 'customer',
    label: 'Customer',
    fields: [
      { key: 'gstin', label: 'GSTIN' },
      { key: 'pan', label: 'PAN' },
      { key: 'aadhar', label: 'Aadhaar' },
      { key: 'msme', label: 'MSME' },
    ],
  },
  {
    key: 'vendor',
    label: 'Vendor',
    fields: [
      { key: 'gstin', label: 'GSTIN' },
      { key: 'pan', label: 'PAN' },
      { key: 'msme', label: 'MSME' },
    ],
  },
  {
    key: 'company',
    label: 'Company',
    fields: [
      { key: 'gstin', label: 'GSTIN' },
      { key: 'msme', label: 'MSME' },
    ],
  },
];

const ValidationSettingsScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { id } = useLocalSearchParams();
  const companyId = Number(id);

  const selectedTheme = useSelector(userTheme);
  const settings = useSelector(validation_settings);
  const isLoading = useSelector(validation_settings_loading);

  useEffect(() => {
    if (companyId) {
      dispatch(GetValidationSettings(companyId));
    }
  }, [companyId, dispatch]);

  const handleToggle = async (entity: string, field: string, currentValue: boolean) => {
    if (!settings) return;

    const newValue = currentValue ? 0 : 1;

    // Build updated settings payload
    const updatedSettings: any = {};
    ENTITIES.forEach((e) => {
      updatedSettings[e.key] = {};
      e.fields.forEach((f) => {
        updatedSettings[e.key][f.key] = settings?.[e.key]?.[f.key] ? 1 : 0;
      });
    });
    updatedSettings[entity][field] = newValue;

    const res: any = await dispatch(UpdateValidationSettings({ company_id: companyId, data: updatedSettings }));
    if (UpdateValidationSettings.fulfilled.match(res)) {
      dispatch(GetValidationSettings(companyId));
      Toast.show({ type: 'success', text1: 'Validation settings updated' });
    } else {
      Toast.show({ type: 'error', text1: 'Failed to update settings' });
    }
  };

  const breadcrumbPaths = [
    { label: 'Master', route: ROUTES.MAIN.DASHBOARD },
    { label: 'Companies', route: ROUTES.MAIN.COMPANY },
    { label: 'Validation Settings' },
  ];

  if (isLoading && !settings) {
    return (
      <View style={[styles.screenContainer, styles.centerContent]}>
        <ActivityIndicator size="large" color={selectedTheme.primary} />
      </View>
    );
  }

  return (
    <PageContainer title="Validation Settings">
      <ScrollView contentContainerStyle={[styles.screenContent, { paddingBottom: 60 }]} showsVerticalScrollIndicator={false}>
        <Breadcrumb paths={breadcrumbPaths} />

        {ENTITIES.map((entity) => (
          <Surface key={entity.key} style={styles.card} elevation={1}>
            <Text style={styles.cardTitle}>{entity.label}</Text>
            {entity.fields.map((field) => {
              const isRequired = !!(settings?.[entity.key]?.[field.key]);
              return (
                <View key={field.key} style={localStyles.row}>
                  <Text style={localStyles.fieldLabel}>{field.label} Required</Text>
                  <Switch
                    value={isRequired}
                    onValueChange={() => handleToggle(entity.key, field.key, isRequired)}
                    trackColor={{ false: '#E5E7EB', true: `${selectedTheme.primary}50` }}
                    thumbColor={isRequired ? selectedTheme.primary : '#9CA3AF'}
                  />
                </View>
              );
            })}
          </Surface>
        ))}
      </ScrollView>
    </PageContainer>
  );
};

const localStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  fieldLabel: {
    fontSize: 14,
    color: '#374151',
  },
});

export default ValidationSettingsScreen;
