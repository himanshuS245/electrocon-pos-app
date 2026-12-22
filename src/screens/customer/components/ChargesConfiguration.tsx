import React, { useEffect } from 'react';
import { View, StyleSheet, Switch } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchDueIntervals,
  selectDueIntervals,
  selectDueIntervalsLoading,
} from '../../company/companySlice';
import { currentScreenLangData, userTheme, AppDispatch } from '@store';
import CustomDropdown from '@components/CustomDropdown';
import InputNumber from '@components/InputNumber';
import { HelperText } from 'react-native-paper';
import { theme } from '@theme';
import { CommonStyles as styles } from '@/src/styles/common-styles';

interface ChargesConfigurationProps {
  formik: any;
  showCheckbox?: boolean;
  isEdit?: boolean;
}

const ChargesConfiguration: React.FC<ChargesConfigurationProps> = ({
  formik,
  showCheckbox = true,
  isEdit = false,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const c = useSelector(currentScreenLangData('common'));
  const selectedTheme = useSelector(userTheme);
  const dueIntervals = useSelector(selectDueIntervals);
  const isLoading = useSelector(selectDueIntervalsLoading);

  useEffect(() => {
    dispatch(fetchDueIntervals());
  }, [dispatch]);

  const intervalOptions = dueIntervals.map((item: any) => ({
    label: item.interval_name,
    value: item.due_date_interval_id,
  }));

  return (
    <View>
      <Text style={styles.cardTitle}>{c.charges_configuration}</Text>

      <View style={styles.formGroup}>
        <Text style={styles.fieldLabel}>{c.due_date_interval}</Text>
        <CustomDropdown
          options={intervalOptions}
          value={formik.values.due_date_interval_id}
          onSelect={(val: any) => formik.setFieldValue('due_date_interval_id', val)}
          placeholder={c.select_due_date_interval}
          loading={isLoading}
          dense
          containerStyle={{ marginVertical: 0 }}
        />
        {formik.touched.due_date_interval_id && formik.errors.due_date_interval_id && (
          <HelperText type="error">{formik.errors.due_date_interval_id as string}</HelperText>
        )}
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.fieldLabel}>{c.due_date_charges} (%)</Text>
        <InputNumber
          label=""
          value={formik.values.due_date_charges}
          onChangeText={(val: string) => formik.setFieldValue('due_date_charges', val)}
          error={formik.touched.due_date_charges && !!formik.errors.due_date_charges}
          placeholder={c.enter_due_date_charges}
          style={styles.input}
          dense
        />
        {formik.touched.due_date_charges && formik.errors.due_date_charges && (
          <HelperText type="error">{formik.errors.due_date_charges as string}</HelperText>
        )}
      </View>

      {showCheckbox && (
        <View style={styles.rowSpaceBetween}>
          <Text style={styles.fieldLabel}>{c.compound_interest}</Text>
          <Switch
            value={formik.values.is_compound_interest === 1}
            onValueChange={(val: boolean) => formik.setFieldValue('is_compound_interest', val ? 1 : 0)}
            trackColor={{ false: '#E5E7EB', true: `${selectedTheme.primary}50` }}
            thumbColor={formik.values.is_compound_interest === 1 ? selectedTheme.primary : '#9CA3AF'}
          />
        </View>
      )}
    </View>
  );
};



export default ChargesConfiguration;
