import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Switch, KeyboardAvoidingView, Platform } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { TextInput, Surface, HelperText } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import Toast from 'react-native-toast-message';

import {
  AppDispatch,
  RootState,
  currentScreenLangData,
  userTheme,
  fetchSingleAddress,
  createAddress,
  updateAddress,
  fetchStates,
  selectStates,
  selectStatesLoading,
  fetchSingleCustomer,
  clearSingleCustomerAddress,
  fetchCustomerAddresses,
  setGlobalLoading,
} from '@store';
import Utils from '@/src/constants/utils';
import { theme } from '@theme';
import PageContainer from '@components/PageContainer';
import Breadcrumb from '@components/Breadcrumb';
import ROUTES from '@constants/route-constants';
import CustomDropdown from '@/src/components/CustomDropdown';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const CustomerAddressFormScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { customerId, id: addressId } = useLocalSearchParams();
  const isEdit = !!addressId;

  const t: any = useSelector(currentScreenLangData('customers')) || {};
  const c: any = useSelector(currentScreenLangData('common')) || {};
  const selectedTheme = useSelector(userTheme);

  const states = useSelector(selectStates) || [];
  const statesLoading = useSelector(selectStatesLoading);
  const singleAddress = useSelector((state: RootState) => state.customer.single_address.data);
  const addressLoading = useSelector((state: RootState) => state.customer.single_address.isLoading);
  const customerDetail = useSelector((state: RootState) => state.customer.customer.data);

  const [sameAsBilling, setSameAsBilling] = useState(false);
  const [isSubmitLoading, setIsSubmitLoading] = useState(false);

  const addressSchema = Yup.object().shape({
    street: Yup.string().required("Street is required"),
    city: Yup.string().required("City is required"),
    state: Yup.string().required("State is required"),
    pincode: Yup.string()
      .matches(/^[0-9]{6}$/, "Pincode must be exactly 6 digits")
      .required("Pincode is required"),
  });

  const editAddressSchema = addressSchema.shape({
    type: Yup.string().required("Type is required"),
  });

  useEffect(() => {
    const loadData = async () => {
      dispatch(setGlobalLoading(true));
      try {
        const promises = [dispatch(fetchStates())];
        if (isEdit && addressId) {
          await dispatch(fetchSingleAddress(addressId as string))
        }
        if (customerId) {
          await dispatch(fetchSingleCustomer(customerId as string))
        }
        await Promise.all(promises);
      } finally {
        dispatch(setGlobalLoading(false));
      }
    };
    loadData();
  }, [isEdit, addressId, customerId, dispatch]);

  useEffect(() => {
    return () => {
      dispatch(clearSingleCustomerAddress());
      singleFormik.resetForm();
      billingFormik.resetForm();
      shippingFormik.resetForm();
    };
  }, [dispatch]);

  const onEditSubmit = async (values: any): Promise<void> => {
    dispatch(setGlobalLoading(true));
    setIsSubmitLoading(true);
    try {
      const res: any = await dispatch(updateAddress({ id: addressId as string, data: values }));
      if (updateAddress.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Address updated successfully' });
        await dispatch(fetchCustomerAddresses(customerId as string));
        router.back();
      } else {
        const error = typeof (res?.payload) === 'string' ? res?.payload : (res?.payload?.message || 'Update failed');
        Toast.show({ type: 'error', text1: String(error) });
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
    } finally {
      setIsSubmitLoading(false);
      dispatch(setGlobalLoading(false));
    }
  };

  const onAddSubmit = async (billingValues: any): Promise<void> => {
    if (!sameAsBilling) {
      const shippingErrors: any = await shippingFormik.validateForm();
      if (Object.keys(shippingErrors).length > 0) {
        shippingFormik.setTouched(Object.keys(shippingErrors).reduce((acc: any, key) => { acc[key] = true; return acc; }, {}));
        return;
      }
    }

    dispatch(setGlobalLoading(true));
    setIsSubmitLoading(true);
    try {
      const billingPayload = { ...billingValues, type: 'billing' };
      const shippingValues = sameAsBilling ? billingValues : shippingFormik.values;
      const shippingPayload = { ...shippingValues, type: 'shipping' };

      // Dispatch sequentially as per replication logic
      const res1: any = await dispatch(createAddress({ id: customerId as string, data: billingPayload }));
      if (createAddress.fulfilled.match(res1)) {
        const res2: any = await dispatch(createAddress({ id: customerId as string, data: shippingPayload }));
        if (createAddress.fulfilled.match(res2)) {
          Toast.show({ type: 'success', text1: 'All Customer Info saved successfully' });
          await dispatch(fetchCustomerAddresses(customerId as string));
          router.replace({ pathname: ROUTES.MAIN.CUSTOMER_ADDRESSES, params: { id: customerId } } as any);
        } else {
          Toast.show({ type: 'error', text1: 'Billing created, but Shipping failed' });
        }
      } else {
        const error = typeof (res1?.payload) === 'string' ? res1?.payload : (res1?.payload?.message || 'Failed to create billing');
        Toast.show({ type: 'error', text1: String(error) });
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
    } finally {
      setIsSubmitLoading(false);
      dispatch(setGlobalLoading(false));
    }
  };

  const singleFormik = useFormik({
    enableReinitialize: true,
    initialValues: {
      street: singleAddress?.street || '',
      street_line2: singleAddress?.street_line2 || '',
      city: singleAddress?.city || '',
      state: singleAddress?.state || '',
      pincode: singleAddress?.pincode?.toString() || '',
      type: singleAddress?.type || 'billing',
    },
    validationSchema: editAddressSchema,
    onSubmit: onEditSubmit,
  });

  const billingFormik = useFormik({
    initialValues: { street: '', street_line2: '', city: '', state: '', pincode: '' },
    validationSchema: addressSchema,
    onSubmit: onAddSubmit,
  });

  const shippingFormik = useFormik({
    initialValues: { street: '', street_line2: '', city: '', state: '', pincode: '' },
    validationSchema: addressSchema,
    onSubmit: () => { },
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

  const stateOptions = states.map((s: any) => ({ label: s.label, value: s.value }));

  const breadcrumbPaths = [
    { label: t.master || 'Master', route: ROUTES.MAIN.DASHBOARD },
    { label: t.customers || 'Customers', route: ROUTES.MAIN.CUSTOMER },
    { label: customerDetail?.customer_name || 'Addresses', route: `${ROUTES.MAIN.CUSTOMER_ADDRESSES.replace('[id]', customerId as string)}` as any },
    { label: isEdit ? t.edit_address : t.new_address },
  ];

  if (addressLoading && isEdit) {
    return (
      <View style={[styles.screenContainer, styles.centerContent]}>
        <ActivityIndicator size="large" color={selectedTheme.primary} />
      </View>
    );
  }

  return (
    <PageContainer
      title={isEdit ? t.edit_address : t.new_address}
      onSubmit={handleGlobalSubmit}
      isSubmitLoading={isSubmitLoading}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <ScrollView contentContainerStyle={[styles.screenContent, { paddingBottom: 80 }]} showsVerticalScrollIndicator={false}>
        <Breadcrumb paths={breadcrumbPaths} />

        {/* Billing / Single Address */}
        <Surface style={styles.card} elevation={1}>
          <Text style={styles.cardTitle}>
            {isEdit
              ? singleFormik.values.type === 'billing' ? t.billing : t.shipping
              : t.billing}
          </Text>

          <TextInput
            label={<Text>{t.street} {Utils.StarDisplay()}</Text>}
            value={isEdit ? singleFormik.values.street : billingFormik.values.street}
            onChangeText={isEdit ? singleFormik.handleChange('street') : billingFormik.handleChange('street')}
            onBlur={isEdit ? singleFormik.handleBlur('street') : billingFormik.handleBlur('street')}
            error={isEdit ? singleFormik.touched.street && !!singleFormik.errors.street : billingFormik.touched.street && !!billingFormik.errors.street}
            mode="outlined"
            style={styles.input}
            dense
          />
          {(isEdit ? singleFormik.touched.street && singleFormik.errors.street : billingFormik.touched.street && billingFormik.errors.street) && (
            <HelperText type="error">{(isEdit ? singleFormik.errors.street : billingFormik.errors.street) as string}</HelperText>
          )}

          <TextInput
            label={t.street_line2}
            value={isEdit ? singleFormik.values.street_line2 : billingFormik.values.street_line2}
            onChangeText={isEdit ? singleFormik.handleChange('street_line2') : billingFormik.handleChange('street_line2')}
            onBlur={isEdit ? singleFormik.handleBlur('street_line2') : billingFormik.handleBlur('street_line2')}
            mode="outlined"
            style={styles.input}
            dense
          />

          <View style={styles.formGroup}>
            <Text style={styles.fieldLabel}>{t.state} {Utils.StarDisplay()}</Text>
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
            {((isEdit ? singleFormik.touched.state && singleFormik.errors.state : billingFormik.touched.state && billingFormik.errors.state)) && (
              <HelperText type="error">{(isEdit ? singleFormik.errors.state : billingFormik.errors.state) as string}</HelperText>
            )}
          </View>

          <TextInput
            label={<Text>{t.city} {Utils.StarDisplay()}</Text>}
            value={isEdit ? singleFormik.values.city : billingFormik.values.city}
            onChangeText={isEdit ? singleFormik.handleChange('city') : billingFormik.handleChange('city')}
            onBlur={isEdit ? singleFormik.handleBlur('city') : billingFormik.handleBlur('city')}
            error={isEdit ? singleFormik.touched.city && !!singleFormik.errors.city : billingFormik.touched.city && !!billingFormik.errors.city}
            mode="outlined"
            style={styles.input}
            dense
          />
          {(isEdit ? singleFormik.touched.city && singleFormik.errors.city : billingFormik.touched.city && billingFormik.errors.city) && (
            <HelperText type="error">{(isEdit ? singleFormik.errors.city : billingFormik.errors.city) as string}</HelperText>
          )}

          <TextInput
            label={<Text>{t.pincode} {Utils.StarDisplay()}</Text>}
            value={isEdit ? singleFormik.values.pincode : billingFormik.values.pincode}
            onChangeText={isEdit ? singleFormik.handleChange('pincode') : billingFormik.handleChange('pincode')}
            onBlur={isEdit ? singleFormik.handleBlur('pincode') : billingFormik.handleBlur('pincode')}
            error={isEdit ? singleFormik.touched.pincode && !!singleFormik.errors.pincode : billingFormik.touched.pincode && !!billingFormik.errors.pincode}
            mode="outlined"
            keyboardType="numeric"
            maxLength={6}
            style={styles.input}
            dense
          />
          {(isEdit ? singleFormik.touched.pincode && singleFormik.errors.pincode : billingFormik.touched.pincode && billingFormik.errors.pincode) && (
            <HelperText type="error">{(isEdit ? singleFormik.errors.pincode : billingFormik.errors.pincode) as string}</HelperText>
          )}

          {!isEdit && (
            <View style={[styles.rowSpaceBetween, { marginTop: 16 }]}>
              <Text style={styles.fieldLabel}>{t.shipping_address_same_as_billing_address}</Text>
              <Switch
                value={sameAsBilling}
                onValueChange={setSameAsBilling}
                trackColor={{ false: '#E5E7EB', true: `${selectedTheme.primary}50` }}
                thumbColor={sameAsBilling ? selectedTheme.primary : '#9CA3AF'}
              />
            </View>
          )}
        </Surface>

        {/* Shipping Address (Optional) */}
        {!isEdit && !sameAsBilling && (
          <Surface style={styles.card} elevation={1}>
            <Text style={styles.cardTitle}>{t.shipping}</Text>

            <TextInput
              label={<Text>{t.street} {Utils.StarDisplay()}</Text>}
              value={shippingFormik.values.street}
              onChangeText={shippingFormik.handleChange('street')}
              onBlur={shippingFormik.handleBlur('street')}
              error={shippingFormik.touched.street && !!shippingFormik.errors.street}
              mode="outlined"
              style={styles.input}
              dense
            />
            {shippingFormik.touched.street && shippingFormik.errors.street && (
              <HelperText type="error">{shippingFormik.errors.street as string}</HelperText>
            )}

            <TextInput
              label={t.street_line2}
              value={shippingFormik.values.street_line2}
              onChangeText={shippingFormik.handleChange('street_line2')}
              onBlur={shippingFormik.handleBlur('street_line2')}
              mode="outlined"
              style={styles.input}
              dense
            />

            <View style={styles.formGroup}>
              <Text style={styles.fieldLabel}>{t.state} {Utils.StarDisplay()}</Text>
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
              style={styles.input}
              dense
            />
            {shippingFormik.touched.city && shippingFormik.errors.city && (
              <HelperText type="error">{shippingFormik.errors.city as string}</HelperText>
            )}

            <TextInput
              label={<Text>{t.pincode} {Utils.StarDisplay()}</Text>}
              value={shippingFormik.values.pincode}
              onChangeText={shippingFormik.handleChange('pincode')}
              onBlur={shippingFormik.handleBlur('pincode')}
              error={shippingFormik.touched.pincode && !!shippingFormik.errors.pincode}
              mode="outlined"
              keyboardType="numeric"
              maxLength={6}
              style={styles.input}
              dense
            />
            {shippingFormik.touched.pincode && shippingFormik.errors.pincode && (
              <HelperText type="error">{shippingFormik.errors.pincode as string}</HelperText>
            )}
          </Surface>
        )}
        </ScrollView>
      </KeyboardAvoidingView>
    </PageContainer>
  );
};



export default CustomerAddressFormScreen;
