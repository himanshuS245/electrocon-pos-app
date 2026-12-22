import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import { TextInput, Surface, HelperText } from 'react-native-paper';
import Toast from 'react-native-toast-message';

import {
    AppDispatch,
    RootState,
    currentScreenLangData,
    userTheme,
    GetBanks,
    CreateBank,
    UpdateBank,
    banks as selectBanks,
    clearCompanyState,
    setGlobalLoading,
} from '@store';
import { theme } from '@theme';
import PageContainer from '@components/PageContainer';
import Breadcrumb from '@components/Breadcrumb';
import { ROUTES } from '@constants/route-constants';
import useIFSCVerifier from '@hooks/useIFSCVerifier';
import Utils from '@constants/utils';
import { AppText as Text } from '@components/AppText';
import { createValidationSchema } from '@/src/constants/validations';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const BankDetailsScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const company_id = id ? String(id) : '';

    const t: any = useSelector(currentScreenLangData('company')) || {};
    const common: any = useSelector(currentScreenLangData('common')) || {};
    const selectedTheme = useSelector(userTheme);

    const bankData = useSelector(selectBanks) as any[];
    const bankLoading = useSelector((state: RootState) => state.company.banks.isLoading);

    const [isSubmitLoading, setIsSubmitLoading] = useState(false);

    const {
        ifscValidating,
        ifscVerified,
        ifscChecked,
        verifyIFSC,
        setIfscVerified,
        setIfscChecked
    } = useIFSCVerifier();

    useEffect(() => {
        const fetchBanks = async () => {
            if (company_id) {
                dispatch(setGlobalLoading(true));
                try {
                    await dispatch(GetBanks(company_id));
                } finally {
                    dispatch(setGlobalLoading(false));
                }
            }
        };
        fetchBanks();
        return () => {
            dispatch(clearCompanyState());
        };
    }, [dispatch, company_id]);
    const bankDetailsSchema = React.useMemo(() => createValidationSchema([
        "bank_name",
        "account_holder_name",
        "account_number",
        "ifsc_code",
        "branch_name",
        "upi_id",
        "swift_code",
        "payment_terms",
    ]), []);
    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            bank_name: bankData?.[0]?.bank_name || '',
            account_holder_name: bankData?.[0]?.account_holder_name || '',
            account_number: bankData?.[0]?.account_number || '',
            ifsc_code: bankData?.[0]?.ifsc_code || '',
            branch_name: bankData?.[0]?.branch_name || '',
            upi_id: bankData?.[0]?.upi_id || '',
            swift_code: bankData?.[0]?.swift_code || '',
            payment_terms: bankData?.[0]?.payment_terms || ''
        },
        validationSchema: bankDetailsSchema,
        onSubmit: async (values: any) => {
            if (values.ifsc_code && !ifscVerified) {
                Toast.show({
                    type: 'error',
                    text1: 'Invalid IFSC',
                    text2: 'Please enter a valid and verified IFSC code'
                });
                return;
            }

            try {
                dispatch(setGlobalLoading(true));
                setIsSubmitLoading(true);
                const payload = {
                    ...values,
                    company_id: company_id
                };

                let res: any;
                if (bankData && bankData[0]?.bank_id) {
                    res = await dispatch(UpdateBank({
                        bank_id: bankData[0].bank_id,
                        data: payload
                    }));
                } else {
                    res = await dispatch(CreateBank(payload));
                }

                if (CreateBank.fulfilled.match(res) || UpdateBank.fulfilled.match(res)) {
                    Toast.show({
                        type: 'success',
                        text1: 'Success',
                        text2: bankData && bankData[0]?.bank_id ? 'Bank details updated successfully' : 'Bank details created successfully'
                    });
                    dispatch(GetBanks(company_id));
                    router.back();
                } else {
                    const error = typeof (res?.payload) === 'string' ? res?.payload : (res?.payload?.message || 'Action failed');
                    Toast.show({ type: 'error', text1: String(error) });
                }
            } catch (error: any) {
                Toast.show({ type: 'error', text1: error.message || 'An error occurred' });
            } finally {
                setIsSubmitLoading(false);
                dispatch(setGlobalLoading(false));
            }
        },
    });

    const handleIFSCChange = (val: string) => {
        const upperVal = val.toUpperCase();
        formik.setFieldValue('ifsc_code', upperVal);
        verifyIFSC(upperVal);
    };

    useEffect(() => {
        if (bankData && bankData[0]?.ifsc_code) {
            handleIFSCChange(bankData[0].ifsc_code);
        }
    }, [bankData]);

    const breadcrumbPaths = [
        { label: t.master || 'Master', route: ROUTES.MAIN.DASHBOARD },
        { label: t.companies || 'Companies', route: ROUTES.MAIN.COMPANY },
        { label: t.bank_details || 'Bank Details' },
    ];

    if (bankLoading && (!bankData || bankData.length === 0)) {
        return (
            <View style={[styles.screenContainer, styles.centerContent]}>
                <ActivityIndicator size="large" color={selectedTheme.primary} />
            </View>
        );
    }

    return (
        <PageContainer
            title={t.bank_details || 'Bank Details'}
            onSubmit={formik.handleSubmit}
            isSubmitLoading={isSubmitLoading}
        >
            <ScrollView contentContainerStyle={styles.screenContent} showsVerticalScrollIndicator={false}>
                <Breadcrumb paths={breadcrumbPaths} />

                <Surface style={styles.card} elevation={1}>
                    <Text style={styles.cardTitle}>{t.bank_details || 'Bank Information'}</Text>

                    <TextInput
                        label={<Text>{t.bank_name} {Utils.StarDisplay()}</Text>}
                        value={formik.values.bank_name}
                        onChangeText={formik.handleChange('bank_name')}
                        onBlur={formik.handleBlur('bank_name')}
                        error={formik.touched.bank_name && !!formik.errors.bank_name}
                        mode="outlined"
                        style={styles.input}
                        placeholder={t.enter_bank_name}
                    />
                    {formik.touched.bank_name && formik.errors.bank_name && (
                        <HelperText type="error">{formik.errors.bank_name as string}</HelperText>
                    )}

                    <TextInput
                        label={<Text>{t.account_holder_name} {Utils.StarDisplay()}</Text>}
                        value={formik.values.account_holder_name}
                        onChangeText={formik.handleChange('account_holder_name')}
                        onBlur={formik.handleBlur('account_holder_name')}
                        error={formik.touched.account_holder_name && !!formik.errors.account_holder_name}
                        mode="outlined"
                        style={styles.input}
                        placeholder={t.enter_account_holder_name}
                    />
                    {formik.touched.account_holder_name && formik.errors.account_holder_name && (
                        <HelperText type="error">{formik.errors.account_holder_name as string}</HelperText>
                    )}

                    <TextInput
                        label={<Text>{t.account_number} {Utils.StarDisplay()}</Text>}
                        value={formik.values.account_number}
                        onChangeText={formik.handleChange('account_number')}
                        onBlur={formik.handleBlur('account_number')}
                        error={formik.touched.account_number && !!formik.errors.account_number}
                        mode="outlined"
                        keyboardType="numeric"
                        style={styles.input}
                        placeholder={t.enter_account_number}
                    />
                    {formik.touched.account_number && formik.errors.account_number && (
                        <HelperText type="error">{formik.errors.account_number as string}</HelperText>
                    )}

                    <View style={styles.formGroup}>
                        <TextInput
                            label={<Text>{t.ifsc_code} {Utils.StarDisplay()}</Text>}
                            value={formik.values.ifsc_code}
                            onChangeText={handleIFSCChange}
                            onBlur={formik.handleBlur('ifsc_code')}
                            error={formik.touched.ifsc_code && !!formik.errors.ifsc_code}
                            mode="outlined"
                            maxLength={11}
                            placeholder={t.enter_ifsc_code}
                            style={styles.input}
                            right={ifscValidating ? <TextInput.Icon icon={() => <ActivityIndicator size="small" color={selectedTheme.primary} />} /> : null}
                        />
                        {ifscChecked && ifscVerified && (
                            <Text style={styles.verifiedText}>IFSC verified successfully</Text>
                        )}
                        {ifscChecked && !ifscVerified && formik.values.ifsc_code?.length === 11 && (
                            <Text style={styles.errorText}>IFSC verification failed</Text>
                        )}
                        {formik.touched.ifsc_code && formik.errors.ifsc_code && (
                            <HelperText type="error">{formik.errors.ifsc_code as string}</HelperText>
                        )}
                    </View>

                    <TextInput
                        label={<Text>{t.branch_name} {Utils.StarDisplay()}</Text>}
                        value={formik.values.branch_name}
                        onChangeText={formik.handleChange('branch_name')}
                        onBlur={formik.handleBlur('branch_name')}
                        error={formik.touched.branch_name && !!formik.errors.branch_name}
                        mode="outlined"
                        style={styles.input}
                        placeholder={t.enter_branch_name}
                    />
                    {formik.touched.branch_name && formik.errors.branch_name && (
                        <HelperText type="error">{formik.errors.branch_name as string}</HelperText>
                    )}

                    <TextInput
                        label={<Text>{t.upi_id} {Utils.StarDisplay()}</Text>}
                        value={formik.values.upi_id}
                        onChangeText={formik.handleChange('upi_id')}
                        onBlur={formik.handleBlur('upi_id')}
                        error={formik.touched.upi_id && !!formik.errors.upi_id}
                        mode="outlined"
                        style={styles.input}
                        placeholder={t.enter_upi_id}
                    />
                    {formik.touched.upi_id && formik.errors.upi_id && (
                        <HelperText type="error">{formik.errors.upi_id as string}</HelperText>
                    )}

                    <TextInput
                        label={<Text>{t.swift_code} {Utils.StarDisplay()}</Text>}
                        value={formik.values.swift_code}
                        onChangeText={formik.handleChange('swift_code')}
                        onBlur={formik.handleBlur('swift_code')}
                        error={formik.touched.swift_code && !!formik.errors.swift_code}
                        mode="outlined"
                        style={styles.input}
                        placeholder={t.enter_swift_code}
                    />
                    {formik.touched.swift_code && formik.errors.swift_code && (
                        <HelperText type="error">{formik.errors.swift_code as string}</HelperText>
                    )}

                    <TextInput
                        label={<Text>{t.payment_terms} {Utils.StarDisplay()}</Text>}
                        value={formik.values.payment_terms}
                        onChangeText={formik.handleChange('payment_terms')}
                        onBlur={formik.handleBlur('payment_terms')}
                        error={formik.touched.payment_terms && !!formik.errors.payment_terms}
                        mode="outlined"
                        style={styles.input}
                        placeholder={t.enter_payment_terms}
                    />
                    {formik.touched.payment_terms && formik.errors.payment_terms && (
                        <HelperText type="error">{formik.errors.payment_terms as string}</HelperText>
                    )}
                </Surface>
            </ScrollView>
        </PageContainer>
    );
};



export default BankDetailsScreen;
