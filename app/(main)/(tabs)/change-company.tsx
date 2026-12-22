import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, TouchableOpacity, View } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { Button, Surface } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import {
  AppDispatch,
  currentScreenLangData,
  getDefaultCompany,
  RootState,
  setAuthDefaultCompany,
  setDefaultCompany,
  setDefaultCompanyLocally,
  user_company,
  user_company_loading,
} from '@store';
import { theme } from '@theme';
import { Utils } from '@/src/constants/utils';
import { getCompanyGstins, getDefaultCompanyGstin } from '@/src/hooks/useGSTINVerifier';
import { useFocusEffect } from 'expo-router';
import { CommonStyles as styles } from '@/src/styles/common-styles';

export default function ChangeCompanyScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const auth = useSelector((state: RootState) => state.auth);
  const { defaultCompanyUpdate } = useSelector((state: RootState) => state.clientUser);
  const [selectedCompany, setSelectedCompany] = useState<number>(auth.user?.default_company_id ?? 0);
  const t = useSelector(currentScreenLangData("profile"));
  const c = useSelector(currentScreenLangData("common"));

  const companyState = useSelector(user_company)
  const companyState_isLoading = useSelector(user_company_loading)

  useFocusEffect(
    useCallback(() => {
      dispatch(getDefaultCompany());
      const currentId = auth.user?.default_company_id;
      if (currentId && currentId !== 0) {
        setSelectedCompany(currentId);
      }
    }, [dispatch, auth.user?.default_company_id])
  );

  useEffect(() => {
    const currentId = auth.user?.default_company_id;
    if (currentId && currentId !== 0) {
      setSelectedCompany(currentId);
    } else if (companyState && companyState.length > 0) {
      setSelectedCompany(companyState[0].company_id);
    }
  }, [auth.user?.default_company_id, companyState]);

  const companyList = useMemo(() => {
    return companyState || [];
  }, [companyState]);

  const handleSave = async () => {
    const resultAction = await dispatch(setDefaultCompany({ company_id: selectedCompany }));

    if (setDefaultCompany.fulfilled.match(resultAction)) {
      const updatedUser = {
        ...auth.user,
        default_company_id: selectedCompany,
      };

      dispatch(setAuthDefaultCompany(selectedCompany));
      dispatch(setDefaultCompanyLocally({ company_id: selectedCompany }));
      await Utils.storeAuthData({ token: auth.token, user: updatedUser });

      Toast.show({
        type: 'success',
        text1: 'Company changed successfully',
      });
    } else {
      const errorMsg = (resultAction.payload as any)?.message || String(resultAction.payload || 'Failed to change company');
      Toast.show({
        type: 'error',
        text1: errorMsg,
      });
    }
  };

  return (
    <ScrollView style={styles.screenContainer} contentContainerStyle={styles.screenContentWithTabBar}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.m }}>
        <Text style={[styles.tabTitle, { marginBottom: 0 }]} variant="header">{t.select_company}</Text>
        <Button
          mode="contained"
          onPress={handleSave}
          compact
          loading={defaultCompanyUpdate.isLoading}
          disabled={companyState_isLoading || defaultCompanyUpdate.isLoading}
          style={{ borderRadius: 8 }}
          contentStyle={{ height: 36, paddingHorizontal: 8 }}
        >
          {c.submit}
        </Button>
      </View>

      <Surface style={styles.card} elevation={1}>
        {companyState_isLoading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator color={theme.colors.primary} />
            <Text style={styles.loadingText}>{c.loading}...</Text>
          </View>
        ) : companyList.length === 0 ? (
          <View style={styles.loadingState}>
            <Text style={styles.loadingText}>{c.no_records_found}</Text>
          </View>
        ) : companyList.map((company) => {
          const active = selectedCompany === company.company_id;
          return (
            <TouchableOpacity
              key={company.company_id}
              onPress={() => setSelectedCompany(company.company_id)}
              style={[styles.companyRow, active && styles.companyRowActive]}
              activeOpacity={0.8}
            >
              <View style={styles.companyIcon}>
                <MaterialCommunityIcons name="office-building-outline" size={22} color={active ? theme.colors.primary : '#6B7280'} />
              </View>
              <View style={styles.companyTextWrap}>
                <Text style={styles.companyName} numberOfLines={2}>{company.company_name}</Text>
                <Text style={styles.companyMeta} numberOfLines={2}>
                  {[company.address, company.city, company.state].filter(Boolean).join(', ')}
                </Text>
                <Text style={styles.companyMeta} numberOfLines={2}>
                  {[company.phone && `${c.phone}: ${company.phone}`, company.email && `${c.email}: ${company.email}`].filter(Boolean).join(' | ')}
                </Text>
                <Text style={styles.companyMeta} numberOfLines={1}>
                  {(() => {
                    const gstins = getCompanyGstins(company);
                    const defaultGstin = getDefaultCompanyGstin(company);
                    const extraCount = gstins.length > 1 ? gstins.length - 1 : 0;
                    return `${c.gstin}: ${defaultGstin || '-'}${extraCount > 0 ? ` (+${extraCount})` : ''}`;
                  })()}
                </Text>
              </View>
              <MaterialCommunityIcons
                name={active ? 'radiobox-marked' : 'radiobox-blank'}
                size={24}
                color={active ? theme.colors.primary : '#9CA3AF'}
              />
            </TouchableOpacity>
          );
        })}
      </Surface>
    </ScrollView>
  );
}
