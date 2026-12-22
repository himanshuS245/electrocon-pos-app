import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Switch, KeyboardAvoidingView, Platform } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { TextInput, Surface, HelperText } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFormik } from 'formik';
import Toast from 'react-native-toast-message';

import {
  AppDispatch,
  RootState,
  currentScreenLangData,
  userTheme,
  fetchSingleLocation,
  createLocationAction,
  updateLocationAction,
  fetchStoreLocationsByStoreId,
  fetchStates,
  clearSingleLocation,
  selectStates,
  selectStatesLoading,
  selectSingleStore,
  fetchSingleStore,
} from '@store';
import Utils from '@/src/constants/utils';
import { theme } from '@theme';
import PageContainer from '@components/PageContainer';
import Breadcrumb from '@components/Breadcrumb';
import ROUTES from '@constants/route-constants';
import CustomDropdown from '@/src/components/CustomDropdown';
import { createValidationSchema } from '@/src/constants/validations';
import SegmentedControl from '@/src/components/SegmentedControl';
import { CommonStyles } from '@/src/styles/common-styles';

const StoreLocationFormScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { storeId, locationId, storeName: storeNameFromParams } = useLocalSearchParams();
  const isEdit = !!locationId;

  const t: any = useSelector(currentScreenLangData('store')) || {};
  const c: any = useSelector(currentScreenLangData('common')) || {};
  const selectedTheme = useSelector(userTheme);

  const states = useSelector(selectStates) || [];
  const statesLoading = useSelector(selectStatesLoading);
  const singleLocation = useSelector((state: RootState) => state.store.single_location.data);
  const locationLoading = useSelector((state: RootState) => state.store.single_location.isLoading);
  const storeDetail = useSelector(selectSingleStore);

  const [sameAsBilling, setSameAsBilling] = useState(true);
  const [isSubmitLoading, setIsSubmitLoading] = useState(false);

  const locationSchema = createValidationSchema(["line1", "city", "state", "zipcode", "phone_no"]);

  const onEditSubmit = async (values: any) => {
    try {
      setIsSubmitLoading(true);
      const res: any = await dispatch(updateLocationAction({ id: locationId as string, data: values }));
      if (updateLocationAction.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Location updated successfully' });
        router.back();
      } else {
        const error = typeof (res?.payload) === 'string' ? res?.payload : (res?.payload?.message || 'Failed to update location');
        Toast.show({ type: 'error', text1: String(error) });
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
    } finally {
      setIsSubmitLoading(false);
    }
  };

  const onAddSubmit = async (billingValues: any) => {
    try {
      setIsSubmitLoading(true);
      // Validate shipping if not same as billing
      if (!sameAsBilling) {
        const shippingErrors = await shippingFormik.validateForm();
        if (Object.keys(shippingErrors).length > 0) {
          shippingFormik.setTouched(Object.keys(shippingErrors).reduce((acc: any, key) => { acc[key] = true; return acc; }, {}));
          setIsSubmitLoading(false);
          return;
        }
      }

      const billingPayload = { ...billingValues, store_id: storeId, type: 'billing' };
      const shippingValues = sameAsBilling ? billingValues : shippingFormik.values;
      const shippingPayload = { ...shippingValues, store_id: storeId, type: 'shipping' };

      const res1: any = await dispatch(createLocationAction(billingPayload));
      if (createLocationAction.fulfilled.match(res1)) {
        const res2: any = await dispatch(createLocationAction(shippingPayload));
        if (createLocationAction.fulfilled.match(res2)) {
          Toast.show({ type: 'success', text1: 'Locations created successfully' });
          router.replace({ pathname: ROUTES.MAIN.STORE_LOCATIONS, params: { id: storeId } } as any);
        } else {
          Toast.show({ type: 'error', text1: 'Billing created, but Shipping failed' });
        }
      } else {
        const error = typeof (res1?.payload) === 'string' ? res1?.payload : (res1?.payload?.message || 'Failed to create billing address');
        Toast.show({ type: 'error', text1: String(error) });
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
    } finally {
      setIsSubmitLoading(false);
    }
  };

  const singleFormik = useFormik({
    enableReinitialize: true,
    initialValues: {
      line1: singleLocation?.line1 || '',
      line2: singleLocation?.line2 || '',
      city: singleLocation?.city || '',
      state: singleLocation?.state || '',
      zipcode: singleLocation?.zipcode?.toString() || '',
      phone_no: singleLocation?.phone_no || '',
      type: singleLocation?.type?.toLowerCase() || 'billing',
    },
    validationSchema: locationSchema,
    onSubmit: onEditSubmit,
  });

  const billingFormik = useFormik({
    initialValues: { line1: '', line2: '', city: '', state: '', zipcode: '', phone_no: '' },
    validationSchema: locationSchema,
    onSubmit: onAddSubmit,
  });

  const shippingFormik = useFormik({
    initialValues: { line1: '', line2: '', city: '', state: '', zipcode: '', phone_no: '' },
    validationSchema: locationSchema,
    onSubmit: () => { }, // Handled by billingFormik's submit flow
  });

  useEffect(() => {
    if (!isEdit && sameAsBilling) {
      shippingFormik.setValues({ ...billingFormik.values });
    }
  }, [sameAsBilling, billingFormik.values, isEdit]);

  const handleGlobalSubmit = () => {
    if (isEdit) {
      singleFormik.handleSubmit();
    } else {
      billingFormik.handleSubmit();
    }
  };

  useEffect(() => {
    dispatch(fetchStates());
    if (isEdit && locationId) {
      dispatch(fetchSingleLocation(locationId as string));
    }
    if (storeId) {
      dispatch(fetchSingleStore(storeId as string));
    }
  }, [isEdit, locationId, storeId, dispatch]);

  useEffect(() => {
    return () => {
      dispatch(clearSingleLocation());
      singleFormik.resetForm();
      billingFormik.resetForm();
      shippingFormik.resetForm();
    };
  }, [dispatch]);

  const stateOptions = states.map((s: any) => ({ label: s.label, value: s.value }));

  const locationTypeOptions = [
    { label: t.billing_address, value: 'billing' },
    { label: t.shipping_address, value: 'shipping' },
  ];

  const breadcrumbPaths = [
    { label: t.master, route: ROUTES.MAIN.DASHBOARD },
    { label: t.stores || 'Stores', route: ROUTES.MAIN.STORE },
    { label: storeDetail?.store_name || 'Addresses', route: `${ROUTES.MAIN.STORE_LOCATIONS.replace('[id]', storeId as string)}` as any },
    { label: isEdit ? t.edit_store_location : t.add_store_location },
  ];

  if (locationLoading && isEdit) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={selectedTheme.primary} />
      </View>
    );
  }

  return (
    <PageContainer
      title={isEdit ? t.edit_location : t.add_location}
      onSubmit={handleGlobalSubmit}
      isSubmitLoading={isSubmitLoading}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Breadcrumb paths={breadcrumbPaths} />

        {/* Store Info Card */}
        <Surface style={CommonStyles.formCard} elevation={1}>
          <Text style={CommonStyles.cardTitle}>{t.store_info}</Text>
          <View style={CommonStyles.infoRow}>
            <Text style={CommonStyles.infoLabel}>{t.store_name}: </Text>
            <Text style={CommonStyles.infoValue}>{storeDetail?.store_name || 'N/A'}</Text>
          </View>
          <View style={CommonStyles.infoRow}>
            <Text style={CommonStyles.infoLabel}>{t.type}: </Text>
            <Text style={[CommonStyles.infoValue, { textTransform: 'capitalize' }]}>{storeDetail?.type || 'N/A'}</Text>
          </View>
          <View style={CommonStyles.infoRow}>
            <Text style={CommonStyles.infoLabel}>{t.gstin}: </Text>
            <Text style={CommonStyles.infoValue}>{storeDetail?.gstin || 'N/A'}</Text>
          </View>
        </Surface>

        {/* Billing Address Section / Single Address Section */}
        <Surface style={CommonStyles.formCard} elevation={1}>
          <Text style={CommonStyles.cardTitle}>
            {isEdit
              ? singleFormik.values.type === 'billing'
                ? t.billing_location
                : t.shipping_location
              : t.billing_location}
          </Text>

          <TextInput
            label={<Text>{t.add_1} {Utils.StarDisplay()}</Text>}
            value={isEdit ? singleFormik.values.line1 : billingFormik.values.line1}
            onChangeText={isEdit ? singleFormik.handleChange('line1') : billingFormik.handleChange('line1')}
            onBlur={isEdit ? singleFormik.handleBlur('line1') : billingFormik.handleBlur('line1')}
            error={
              isEdit
                ? singleFormik.touched.line1 && !!singleFormik.errors.line1
                : billingFormik.touched.line1 && !!billingFormik.errors.line1
            }
            mode="outlined"
            style={[CommonStyles.input, { marginBottom: 6 }]}
            dense
          />
          {(isEdit ? singleFormik.touched.line1 && singleFormik.errors.line1 : billingFormik.touched.line1 && billingFormik.errors.line1) && (
            <HelperText type="error">
              {(isEdit ? singleFormik.errors.line1 : billingFormik.errors.line1) as string}
            </HelperText>
          )}

          <TextInput
            label={t.add_2}
            value={isEdit ? singleFormik.values.line2 : billingFormik.values.line2}
            onChangeText={isEdit ? singleFormik.handleChange('line2') : billingFormik.handleChange('line2')}
            onBlur={isEdit ? singleFormik.handleBlur('line2') : billingFormik.handleBlur('line2')}
            mode="outlined"
            style={[CommonStyles.input, { marginBottom: 6 }]}
            dense
          />

          <View style={[CommonStyles.formGroup, { marginBottom: 6 }]}>
            <Text style={CommonStyles.fieldLabel}>{t.state} {Utils.StarDisplay()}</Text>
            <CustomDropdown
              options={stateOptions}
              value={isEdit ? singleFormik.values.state : billingFormik.values.state}
              onSelect={(val) => (isEdit ? singleFormik.setFieldValue('state', val) : billingFormik.setFieldValue('state', val))}
              placeholder={t.select_state}
              searchable
              loading={statesLoading}
              dense
              containerStyle={{ marginVertical: 0 }}
            />
            {(isEdit ? singleFormik.touched.state && singleFormik.errors.state : billingFormik.touched.state && billingFormik.errors.state) && (
              <HelperText type="error">
                {(isEdit ? singleFormik.errors.state : billingFormik.errors.state) as string}
              </HelperText>
            )}
          </View>

          <TextInput
            label={<Text>{t.city} {Utils.StarDisplay()}</Text>}
            value={isEdit ? singleFormik.values.city : billingFormik.values.city}
            onChangeText={isEdit ? singleFormik.handleChange('city') : billingFormik.handleChange('city')}
            onBlur={isEdit ? singleFormik.handleBlur('city') : billingFormik.handleBlur('city')}
            error={
              isEdit
                ? singleFormik.touched.city && !!singleFormik.errors.city
                : billingFormik.touched.city && !!billingFormik.errors.city
            }
            mode="outlined"
            style={[CommonStyles.input, { marginBottom: 6 }]}
            dense
          />
          {(isEdit ? singleFormik.touched.city && singleFormik.errors.city : billingFormik.touched.city && billingFormik.errors.city) && (
            <HelperText type="error">
              {(isEdit ? singleFormik.errors.city : billingFormik.errors.city) as string}
            </HelperText>
          )}

          <View style={[CommonStyles.formRow, { marginBottom: 6 }]}>
            <View style={CommonStyles.flex1}>
              <TextInput
                label={<Text>{t.zipcode} {Utils.StarDisplay()}</Text>}
                value={isEdit ? singleFormik.values.zipcode : billingFormik.values.zipcode}
                onChangeText={isEdit ? singleFormik.handleChange('zipcode') : billingFormik.handleChange('zipcode')}
                onBlur={isEdit ? singleFormik.handleBlur('zipcode') : billingFormik.handleBlur('zipcode')}
                error={
                  isEdit
                    ? singleFormik.touched.zipcode && !!singleFormik.errors.zipcode
                    : billingFormik.touched.zipcode && !!billingFormik.errors.zipcode
                }
                mode="outlined"
                keyboardType="numeric"
                maxLength={6}
                style={[CommonStyles.input, { marginBottom: 0 }]}
                dense
              />
              {(isEdit ? singleFormik.touched.zipcode && singleFormik.errors.zipcode : billingFormik.touched.zipcode && billingFormik.errors.zipcode) && (
                <HelperText type="error">
                  {(isEdit ? singleFormik.errors.zipcode : billingFormik.errors.zipcode) as string}
                </HelperText>
              )}
            </View>
            <View style={CommonStyles.flex1}>
              <TextInput
                label={<Text>{t.phone_no} {Utils.StarDisplay()}</Text>}
                value={isEdit ? singleFormik.values.phone_no : billingFormik.values.phone_no}
                onChangeText={isEdit ? singleFormik.handleChange('phone_no') : billingFormik.handleChange('phone_no')}
                onBlur={isEdit ? singleFormik.handleBlur('phone_no') : billingFormik.handleBlur('phone_no')}
                error={
                  isEdit
                    ? singleFormik.touched.phone_no && !!singleFormik.errors.phone_no
                    : billingFormik.touched.phone_no && !!billingFormik.errors.phone_no
                }
                mode="outlined"
                keyboardType="phone-pad"
                maxLength={10}
                style={[CommonStyles.input, { marginBottom: 0 }]}
                dense
              />
              {(isEdit ? singleFormik.touched.phone_no && singleFormik.errors.phone_no : billingFormik.touched.phone_no && billingFormik.errors.phone_no) && (
                <HelperText type="error">
                  {(isEdit ? singleFormik.errors.phone_no : billingFormik.errors.phone_no) as string}
                </HelperText>
              )}
            </View>
          </View>

          {!isEdit && (
            <View style={[CommonStyles.switchRow, { marginTop: 16 }]}>
              <Text style={CommonStyles.fieldLabel}>{t.same_ad || 'Same as Shipping'}</Text>
              <Switch
                value={sameAsBilling}
                onValueChange={setSameAsBilling}
                trackColor={{ false: '#E5E7EB', true: `${selectedTheme.primary}50` }}
                thumbColor={sameAsBilling ? selectedTheme.primary : '#9CA3AF'}
              />
            </View>
          )}
        </Surface>

        {/* Shipping Address Section (Conditional) */}
        {!isEdit && !sameAsBilling && (
          <Surface style={CommonStyles.formCard} elevation={1}>
            <Text style={CommonStyles.cardTitle}>{t.shipping_location}</Text>

            <TextInput
              label={<Text>{t.add_1} {Utils.StarDisplay()}</Text>}
              value={shippingFormik.values.line1}
              onChangeText={shippingFormik.handleChange('line1')}
              onBlur={shippingFormik.handleBlur('line1')}
              error={shippingFormik.touched.line1 && !!shippingFormik.errors.line1}
              mode="outlined"
              style={[CommonStyles.input, { marginBottom: 6 }]}
              dense
            />
            {shippingFormik.touched.line1 && shippingFormik.errors.line1 && (
              <HelperText type="error">{shippingFormik.errors.line1 as string}</HelperText>
            )}

            <TextInput
              label={t.add_2}
              value={shippingFormik.values.line2}
              onChangeText={shippingFormik.handleChange('line2')}
              onBlur={shippingFormik.handleBlur('line2')}
              mode="outlined"
              style={[CommonStyles.input, { marginBottom: 6 }]}
              dense
            />

            <View style={[CommonStyles.formGroup, { marginBottom: 6 }]}>
              <Text style={CommonStyles.fieldLabel}>{t.state} {Utils.StarDisplay()}</Text>
              <CustomDropdown
                options={stateOptions}
                value={shippingFormik.values.state}
                onSelect={(val) => shippingFormik.setFieldValue('state', val)}
                placeholder={t.select_state}
                searchable
                loading={statesLoading}
                dense
                containerStyle={{ marginVertical: 0 }}
              />
              {shippingFormik.touched.state && shippingFormik.errors.state && (
                <HelperText type="error">{shippingFormik.errors.state as string}</HelperText>
              )}
            </View>

            <TextInput
              label={<Text>{t.city} {Utils.StarDisplay()}</Text>}
              value={shippingFormik.values.city}
              onChangeText={shippingFormik.handleChange('city')}
              onBlur={shippingFormik.handleBlur('city')}
              error={shippingFormik.touched.city && !!shippingFormik.errors.city}
              mode="outlined"
              style={[CommonStyles.input, { marginBottom: 6 }]}
              dense
            />
            {shippingFormik.touched.city && shippingFormik.errors.city && (
              <HelperText type="error">{shippingFormik.errors.city as string}</HelperText>
            )}

            <View style={[CommonStyles.formRow, { marginBottom: 6 }]}>
              <View style={CommonStyles.flex1}>
                <TextInput
                  label={<Text>{t.zipcode} {Utils.StarDisplay()}</Text>}
                  value={shippingFormik.values.zipcode}
                  onChangeText={shippingFormik.handleChange('zipcode')}
                  onBlur={shippingFormik.handleBlur('zipcode')}
                  error={shippingFormik.touched.zipcode && !!shippingFormik.errors.zipcode}
                  mode="outlined"
                  keyboardType="numeric"
                  maxLength={6}
                  style={[CommonStyles.input, { marginBottom: 0 }]}
                  dense
                />
                {shippingFormik.touched.zipcode && shippingFormik.errors.zipcode && (
                  <HelperText type="error">{shippingFormik.errors.zipcode as string}</HelperText>
                )}
              </View>
              <View style={CommonStyles.flex1}>
                <TextInput
                  label={<Text>{t.phone_no} {Utils.StarDisplay()}</Text>}
                  value={shippingFormik.values.phone_no}
                  onChangeText={shippingFormik.handleChange('phone_no')}
                  onBlur={shippingFormik.handleBlur('phone_no')}
                  error={shippingFormik.touched.phone_no && !!shippingFormik.errors.phone_no}
                  mode="outlined"
                  keyboardType="phone-pad"
                  maxLength={10}
                  style={[CommonStyles.input, { marginBottom: 0 }]}
                  dense
                />
                {shippingFormik.touched.phone_no && shippingFormik.errors.phone_no && (
                  <HelperText type="error">{shippingFormik.errors.phone_no as string}</HelperText>
                )}
              </View>
            </View>
          </Surface>
        )}
      </ScrollView>
      </KeyboardAvoidingView>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, ...CommonStyles.centerContent },
  scrollContent: { ...CommonStyles.screenContent, paddingBottom: 150 },
});

export default StoreLocationFormScreen;
