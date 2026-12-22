import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useSelector } from 'react-redux';
import { getAllTerms, getAllTermsLoading } from '../screens/terms-condition/termsConditionSlice';
import { currentScreenLangData } from '@store';
import CustomDropdown from './CustomDropdown';
import { theme } from '@theme';
import { AppText as Text } from './AppText';
import { WebView } from 'react-native-webview';

interface TermsAndConditionSelectProps {
  termsId: any;
  setTermsId: (id: any) => void;
  mode?: 'view' | 'edit';
}

const TermsAndConditionSelect: React.FC<TermsAndConditionSelectProps> = ({
  termsId,
  setTermsId,
  mode = 'edit',
}) => {
  const termsList = useSelector(getAllTerms) || [];
  const loading = useSelector(getAllTermsLoading);
  const t = useSelector(currentScreenLangData('sales'));
  const c = useSelector(currentScreenLangData('common'));

  useEffect(() => {
    // If termsId is not set, null, undefined, or not found in list, set to first available
    const isInvalid = !termsId || termsId === 'undefined' || !termsList.some((tc: any) => tc.terms_id == termsId);
    if (isInvalid && termsList?.length > 0) {
      setTermsId(termsList[0]?.terms_id);
    }
  }, [termsList, termsId, setTermsId]);

  const selectedTC = useMemo(() => {
    return termsList.find((tc: any) => tc.terms_id == termsId);
  }, [termsList, termsId]);

  const dropdownOptions = useMemo(() => {
    return termsList.map((tc: any) => ({
      label: tc.terms_name,
      value: tc.terms_id,
    }));
  }, [termsList]);

  return (
    <View style={styles.container}>
      <Text style={{ fontSize: 15, fontWeight: '700', color: theme.colors.secondary, marginBottom: 8 }}>
        {t.terms_and_conditions || 'Terms & Conditions'}
      </Text>
      <CustomDropdown
        placeholder={c.select_terms_condition}
        options={dropdownOptions}
        value={termsId}
        onSelect={(val) => setTermsId(val)}
        disabled={mode === 'view'}
        loading={loading}
      />

      {selectedTC && (
        <View style={styles.contentContainer}>
          <ScrollView nestedScrollEnabled style={styles.scroll}>
            {/* Using WebView for HTML rendering to match web parity */}
            <View style={styles.webviewContainer}>
              <WebView
                originWhitelist={['*']}
                source={{ html: `<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body style="font-family: -apple-system, sans-serif; color: #333; font-size: 14px; padding: 0; margin: 0; background-color: #fafafa;">${selectedTC.terms_text}</body></html>` }}
                style={styles.webview}
                scrollEnabled={false}
              />
            </View>
          </ScrollView>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.s,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.roundness,
    borderWidth: 1,
    borderColor: theme.colors.outline,
    marginVertical: theme.spacing.s,
  },
  contentContainer: {
    marginTop: theme.spacing.m,
    padding: theme.spacing.s,
    backgroundColor: '#FAFAFA',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    minHeight: 100,
  },
  scroll: {
    flex: 1,
  },
  webviewContainer: {
    height: 100, // Matched with minHeight
  },
  webview: {
    backgroundColor: 'transparent',
  },
});

export default TermsAndConditionSelect;
