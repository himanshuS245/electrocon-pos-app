import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { TextInput, Surface, HelperText } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFormik } from 'formik';
import Toast from 'react-native-toast-message';

import {
    AppDispatch,
    RootState,
    currentScreenLangData,
    userTheme,
    setGlobalLoading,
    fetchStates,
    selectStates,
    selectStatesLoading,
    GetValidationSettings,
    selectValidationSettings,
    clearValidationSettings,
    selectUser,
} from '@store';
import {
    fetchDueIntervals,
    getSingleCompany,
    createNewCompany,
    updateCompanyByID,
    clearCompanyState,
    getAllCompanyPagination,
} from '@/src/screens/company/companySlice';
import Utils from '@/src/constants/utils';
import { theme } from '@theme';
import PageContainer from '@components/PageContainer';
import Breadcrumb from '@components/Breadcrumb';
import ROUTES from '@constants/route-constants';
import SegmentedControl from '@/src/components/SegmentedControl';
import CustomDropdown from '@/src/components/CustomDropdown';
import { getCompanySchema } from '@/src/constants/validations';
import ChargesConfiguration from '@/src/screens/customer/components/ChargesConfiguration';
import useGSTINVerifier, { CompanyGstinEntry, getCompanyGstins } from '@/src/hooks/useGSTINVerifier';
import { DEFAULT_PAGINATION, registrationTypeOptions } from '@/src/constants/common-constants';
import { CommonStyles as styles } from '@/src/styles/common-styles';
import CustomFileUpload from '@components/CustomFileUpload';
import CustomImageUpload from '@components/CustomImageUpload';
import AppSwitch from '@components/AppSwitch';
import ConfirmDialog from '@components/ConfirmDialog';
import POSButton from '@components/POSButton';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import useFileUpload from '@/src/hooks/useFileUpload';
import useImageUpload from '@/src/hooks/useImageUpload';
import { fetchCompanyUploads, deleteCompanyUpload, selectCompanyUploads, fetchCompanyLogoUploads, deleteCompanyLogoUpload, selectCompanyLogoUploads } from '@/src/screens/company/companySlice';

const CompanyFormScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const isEdit = !!id;

    const t: any = useSelector(currentScreenLangData('company')) || {};
    const c: any = useSelector(currentScreenLangData('common')) || {};
    const selectedTheme = useSelector(userTheme);

    const states = useSelector(selectStates) || [];
    const statesLoading = useSelector(selectStatesLoading);
    const stateOptions = states.map((s: any) => ({ label: s.label, value: s.value }));

    const singleCompany = useSelector((state: RootState) => state.company.company.data);
    const companyLoading = useSelector((state: RootState) => state.company.company.isLoading);

    const user = useSelector(selectUser);
    const activeCompanyId = user?.default_company_id || 0;
    const canModify = isEdit
        ? hasPermission(permissionModule.COMPANIES, permissionActions.EDIT)
        : hasPermission(permissionModule.COMPANIES, permissionActions.ADD);

    const [isSubmitLoading, setIsSubmitLoading] = useState(false);
    const [gstinList, setGstinList] = useState<CompanyGstinEntry[]>([]);
    const [currentGstin, setCurrentGstin] = useState('');
    const [editingGstinIndex, setEditingGstinIndex] = useState<number | null>(null);
    const [gstinError, setGstinError] = useState('');
    const [deleteGstinIndex, setDeleteGstinIndex] = useState<number | null>(null);

    const valSettings = useSelector(selectValidationSettings);

    const validationSchema = React.useMemo(() => {
        return getCompanySchema(valSettings);
    }, [valSettings]);

    const {
        gstinValidating,
        gstinVerified,
        gstinChecked,
        verifyGSTIN,
        validateGSTIN,
        resetVerification,
        setGstinVerified,
        setGstinChecked,
    } = useGSTINVerifier();

    const {
        localFiles,
        pickFiles,
        pickImages,
        removeLocalFile,
        handleUpload,
        downloadFile,
    } = useFileUpload('company');

    const {
        localImages: localLogoImages,
        pickImages: pickLogoImage,
        removeLocalImage: removeLocalLogo,
        handleUpload: handleLogoUpload,
    } = useImageUpload('company_logo', 1);

    const backendFiles = useSelector(selectCompanyUploads) || [];
    const backendLogoFiles = useSelector(selectCompanyLogoUploads) || [];

    const emptyValues = {
        company_name: '',
        address: '',
        state: '',
        city: '',
        zipcode: '',
        gstin: '',
        msme_number: '',
        registration_type: 'PROPRIETORSHIP',
        phone: '',
        email: '',
        due_date_charges: 0,
        due_date_interval_id: null,
        is_compound_interest: 0,
    };

    const resolveDefaultGstin = (list: CompanyGstinEntry[]): string => {
        const def = list.find((item) => item.is_default) || list[0];
        return def?.gstin || '';
    };

    const executeCompanySubmit = async (values: any, finalGstinList: CompanyGstinEntry[]) => {
        if (!canModify) {
            Toast.show({ type: 'error', text1: c.permission_denied || 'Permission denied' });
            return;
        }
        if (valSettings?.company?.gstin === 1 && finalGstinList.length === 0) {
            Toast.show({ type: 'error', text1: `${t.gstin || 'GSTIN'} is required` });
            return;
        }

        const resolvedDefault = resolveDefaultGstin(finalGstinList);
        try {
            dispatch(setGlobalLoading(true));
            setIsSubmitLoading(true);
            const payload = {
                ...values,
                gstin: resolvedDefault,
                gstin_list: finalGstinList.map((g) => ({
                    ...(g.id ? { id: g.id } : {}),
                    gstin: g.gstin,
                    is_default: g.is_default ? 1 : 0,
                })),
                due_date_charges: parseFloat(values.due_date_charges?.toString() || '0') || 0,
            };

            const res: any = isEdit
                ? await dispatch(updateCompanyByID({ id: id as string, data: payload }))
                : await dispatch(createNewCompany(payload));

            if (createNewCompany.fulfilled.match(res) || updateCompanyByID.fulfilled.match(res)) {
                const companyId = isEdit ? (id as string) : (res.payload?.data?.company_id || res.payload?.company_id || res.payload?.id);
                if (companyId) {
                    await handleUpload(companyId);
                    await handleLogoUpload(companyId);
                }
                Toast.show({ type: 'success', text1: isEdit ? 'Company updated successfully' : 'Company created successfully' });
                await dispatch(getAllCompanyPagination(DEFAULT_PAGINATION));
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
    };

    const formik = useFormik({
        initialValues: emptyValues,
        validationSchema: validationSchema,
        onSubmit: async (values: any): Promise<void> => {
            await executeCompanySubmit(values, gstinList);
        },
    });

    const syncGstinListState = (nextList: CompanyGstinEntry[]) => {
        setGstinList(nextList);
        formik.setFieldValue('gstin', resolveDefaultGstin(nextList));
    };

    const handleGstinInputChange = (val: string) => {
        const upperVal = (val || '').toUpperCase();
        setCurrentGstin(upperVal);
        setGstinError('');

        const trimmed = upperVal.trim();
        if (trimmed.length < 15) {
            resetVerification();
            return;
        }
        if (!validateGSTIN(trimmed)) {
            resetVerification();
            setGstinError(t.invalid_gstin_format || 'Invalid GSTIN format - e.g: 05AALFP1139Q003');
            return;
        }
        verifyGSTIN(trimmed);
    };

    const validatePendingGstinInput = (): string | null => {
        const cleanGstin = currentGstin.trim().toUpperCase();
        if (!cleanGstin) return null;

        if (!validateGSTIN(cleanGstin)) {
            setGstinError(t.invalid_gstin_format || 'Invalid GSTIN format - e.g: 05AALFP1139Q003');
            return null;
        }
        if (gstinValidating) {
            Toast.show({ type: 'info', text1: t.gstin_verifying || 'GSTIN verification in progress' });
            return null;
        }
        if (!gstinVerified) {
            Toast.show({
                type: 'error',
                text1: t.invalid_gstin || 'Invalid GSTIN',
                text2: t.invalid_gstin_detail || 'GSTIN verification failed. Please enter a valid GSTIN.',
            });
            return null;
        }
        const isDuplicate = gstinList.some(
            (item, idx) => item.gstin === cleanGstin && idx !== editingGstinIndex
        );
        if (isDuplicate) {
            Toast.show({ type: 'error', text1: t.duplicate_gstin || 'This GSTIN is already added.' });
            return null;
        }
        return cleanGstin;
    };

    const applyGstinToList = (cleanGstin: string): CompanyGstinEntry[] => {
        if (editingGstinIndex !== null) {
            return gstinList.map((item, idx) =>
                idx === editingGstinIndex ? { ...item, gstin: cleanGstin } : item
            );
        }
        return [...gstinList, { gstin: cleanGstin, is_default: gstinList.length === 0 }];
    };

    const resetGstinInput = () => {
        setCurrentGstin('');
        setEditingGstinIndex(null);
        setGstinError('');
        resetVerification();
    };

    const handleAddOrEditGstin = () => {
        if (!canModify) return;
        const cleanGstin = validatePendingGstinInput();
        if (!cleanGstin) return;
        const updated = applyGstinToList(cleanGstin);
        syncGstinListState(updated);
        resetGstinInput();
    };

    const handleEditGstinRow = (index: number) => {
        if (!canModify) return;
        const row = gstinList[index];
        if (!row) return;
        setCurrentGstin(row.gstin);
        setEditingGstinIndex(index);
        setGstinError('');
        setGstinVerified(true);
        setGstinChecked(true);
    };

    const handleToggleDefaultGstin = (index: number, nextValue: boolean) => {
        if (!canModify) return;
        if (!nextValue) {
            Toast.show({ type: 'error', text1: t.atleast_one_default_gstin || 'At least one GSTIN must remain default.' });
            return;
        }
        const updated = gstinList.map((item, idx) => ({
            ...item,
            is_default: idx === index,
        }));
        syncGstinListState(updated);
    };

    const confirmDeleteGstinRow = () => {
        if (deleteGstinIndex === null) return;
        const removed = gstinList[deleteGstinIndex];
        const remaining = gstinList.filter((_, idx) => idx !== deleteGstinIndex);
        if (removed?.is_default && remaining.length > 0 && !remaining.some((item) => item.is_default)) {
            remaining[0] = { ...remaining[0], is_default: true };
        }
        syncGstinListState(remaining);
        if (editingGstinIndex === deleteGstinIndex) {
            resetGstinInput();
        } else if (editingGstinIndex !== null && editingGstinIndex > deleteGstinIndex) {
            setEditingGstinIndex(editingGstinIndex - 1);
        }
        setDeleteGstinIndex(null);
    };

    const handleFormSubmitPress = async () => {
        if (currentGstin.trim()) {
            const cleanGstin = validatePendingGstinInput();
            if (!cleanGstin) return;

            const effectiveList = applyGstinToList(cleanGstin);
            const resolvedDefault = resolveDefaultGstin(effectiveList);
            syncGstinListState(effectiveList);
            resetGstinInput();

            const nextValues = { ...formik.values, gstin: resolvedDefault };
            const errors = await formik.validateForm(nextValues);
            if (Object.keys(errors).length > 0) {
                const touchedFields: Record<string, boolean> = {};
                Object.keys(errors).forEach((k) => {
                    touchedFields[k] = true;
                });
                formik.setTouched({ ...formik.touched, ...touchedFields });
                return;
            }
            await executeCompanySubmit(nextValues, effectiveList);
            return;
        }

        formik.handleSubmit();
    };

    useEffect(() => {
        dispatch(fetchDueIntervals());
        dispatch(fetchStates());
        (async () => {
            const user = await Utils.getStoredUser();
            if (user?.default_company_id) {
                dispatch(GetValidationSettings(user.default_company_id));
            }
        })();
        if (isEdit && id) {
            dispatch(getSingleCompany(id as string));
            dispatch(fetchCompanyUploads(id as string));
            dispatch(fetchCompanyLogoUploads(id as string));
            dispatch(GetValidationSettings(id as string));
        } else {
            dispatch(clearCompanyState());
            formik.resetForm({ values: emptyValues });
            setGstinList([]);
            resetGstinInput();
            if (activeCompanyId) {
                dispatch(GetValidationSettings(activeCompanyId));
            }
        }
        return () => {
            dispatch(clearCompanyState());
            dispatch(clearValidationSettings());
            resetVerification();
        };
    }, [dispatch, isEdit, id, activeCompanyId]);

    useEffect(() => {
        if (isEdit && singleCompany && Object.keys(singleCompany).length > 0) {
            const normalizedGstins = getCompanyGstins(singleCompany);
            const defaultGstin = resolveDefaultGstin(normalizedGstins);
            setGstinList(normalizedGstins);
            resetGstinInput();
            formik.setValues({
                company_name: singleCompany.company_name || '',
                address: singleCompany.address || '',
                state: singleCompany.state || '',
                city: singleCompany.city || '',
                zipcode: singleCompany.zipcode ? String(singleCompany.zipcode) : '',
                gstin: defaultGstin,
                msme_number: singleCompany.msme_number || '',
                registration_type: singleCompany.registration_type || 'PROPRIETORSHIP',
                phone: singleCompany.phone || '',
                email: singleCompany.email || '',
                due_date_charges: singleCompany.due_date_charges || 0,
                due_date_interval_id: singleCompany.due_date_interval_id || null,
                is_compound_interest: singleCompany.is_compound_interest || 0,
            });
        }
    }, [singleCompany]);

    const breadcrumbPaths = [
        { label: t.master, route: ROUTES.MAIN.DASHBOARD },
        { label: t.companies, route: ROUTES.MAIN.COMPANY },
        { label: isEdit ? t.edit_company : t.new_company },
    ];

    if (companyLoading && isEdit) {
        return (
            <View style={[styles.screenContainer, styles.centerContent]}>
                <ActivityIndicator size="large" color={selectedTheme.primary} />
            </View>
        );
    }

    return (
        <PageContainer
            title={isEdit ? t.edit_company : t.new_company}
            onSubmit={canModify ? handleFormSubmitPress : undefined}
            isSubmitLoading={isSubmitLoading}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
            >
                <ScrollView contentContainerStyle={[styles.screenContent, { paddingBottom: 150 }]} showsVerticalScrollIndicator={false}>
                    <Breadcrumb paths={breadcrumbPaths} />

                    {/* Company Info Card */}
                    <Surface style={styles.card} elevation={1}>
                        <Text style={styles.cardTitle}>{t.company_info || 'Company Info'}</Text>

                        <TextInput
                            label={<Text>{t.company_name} {Utils.StarDisplay()}</Text>}
                            value={formik.values.company_name}
                            onChangeText={formik.handleChange('company_name')}
                            onBlur={formik.handleBlur('company_name')}
                            error={formik.touched.company_name && !!formik.errors.company_name}
                            mode="outlined"
                            style={[styles.input, { marginBottom: 6 }]}
                            dense
                        />
                        {formik.touched.company_name && formik.errors.company_name && (
                            <HelperText type="error">{formik.errors.company_name as string}</HelperText>
                        )}



                        <TextInput
                            label={<Text>{c.email} {Utils.StarDisplay()}</Text>}
                            value={formik.values.email}
                            onChangeText={formik.handleChange('email')}
                            onBlur={formik.handleBlur('email')}
                            error={formik.touched.email && !!formik.errors.email}
                            mode="outlined"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            style={[styles.input, { marginBottom: 6 }]}
                            dense
                        />
                        {formik.touched.email && formik.errors.email && (
                            <HelperText type="error">{formik.errors.email as string}</HelperText>
                        )}
                    </Surface>

                    {/* Taxation Info Card */}
                    <Surface style={styles.card} elevation={1}>
                        <Text style={styles.cardTitle}>{t.taxation_info || 'Taxation Info'}</Text>

                        <View style={[styles.formGroup, { marginBottom: 12 }]}>
                            <View style={localStyles.gstinHeaderRow}>
                                <Text style={[styles.fieldLabel, { marginBottom: 0 }]}>
                                    {t.gstin || 'GSTIN'} {valSettings?.company?.gstin === 1 && Utils.StarDisplay()}
                                </Text>
                                <TouchableOpacity
                                    onPress={() =>
                                        Toast.show({
                                            type: 'info',
                                            text1: t.gstin_changes_apply_on_submit || 'Changes apply on submit',
                                            visibilityTime: 3000,
                                        })
                                    }
                                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                >
                                    <MaterialCommunityIcons
                                        name="information-outline"
                                        size={18}
                                        color={selectedTheme.primary}
                                    />
                                </TouchableOpacity>
                            </View>

                            <View style={localStyles.gstinInputRow}>
                                <View style={{ flex: 1 }}>
                                    <TextInput
                                        value={currentGstin}
                                        onChangeText={handleGstinInputChange}
                                        error={!!gstinError || (gstinChecked && !gstinVerified && currentGstin.trim().length === 15)}
                                        mode="outlined"
                                        maxLength={15}
                                        autoCapitalize="characters"
                                        editable={canModify}
                                        placeholder={t.enter_gstin || 'Enter GSTIN'}
                                        style={[styles.input, { marginBottom: 0 }]}
                                        dense
                                        right={
                                            gstinValidating ? (
                                                <TextInput.Icon
                                                    icon={() => <ActivityIndicator size="small" color={selectedTheme.primary} />}
                                                />
                                            ) : null
                                        }
                                    />
                                </View>
                                <POSButton
                                    label={editingGstinIndex !== null ? (c.edit || 'Edit') : (c.add || 'Add')}
                                    icon={editingGstinIndex !== null ? 'pencil-outline' : 'plus'}
                                    onPress={handleAddOrEditGstin}
                                    disabled={!canModify || !currentGstin.trim() || gstinValidating}
                                    size="small"
                                />
                                {editingGstinIndex !== null && (
                                    <POSButton
                                        label={c.cancel || 'Cancel'}
                                        icon="close"
                                        variant="outlined"
                                        onPress={resetGstinInput}
                                        size="small"
                                    />
                                )}
                            </View>

                            {!!gstinError && (
                                <HelperText type="error" padding="none">{gstinError}</HelperText>
                            )}
                            {!gstinError && gstinChecked && gstinVerified && (
                                <Text style={[styles.verifiedText, { marginTop: 4 }]}>
                                    {t.gstin_verified_success || 'GSTIN verified successfully'}
                                </Text>
                            )}
                            {!gstinError && gstinChecked && !gstinVerified && currentGstin.trim().length === 15 && (
                                <Text style={[styles.errorText, { marginTop: 4 }]}>
                                    {t.invalid_gstin_detail || 'GSTIN verification failed. Please enter a valid GSTIN.'}
                                </Text>
                            )}
                            {formik.touched.gstin && formik.errors.gstin && (
                                <HelperText type="error" padding="none">{formik.errors.gstin as string}</HelperText>
                            )}

                            <Text style={localStyles.helperNote}>
                                {t.gstin_changes_apply_on_submit || 'Changes apply on submit'}
                            </Text>

                            {gstinList.length > 0 && (
                                <View style={localStyles.gstinTable}>
                                    <View style={localStyles.gstinTableHeader}>
                                        <Text style={[localStyles.tableHeaderText, { flex: 1.8 }]}>
                                            {t.gstin || 'GSTIN'}
                                        </Text>
                                        <Text style={[localStyles.tableHeaderText, { flex: 1, textAlign: 'center' }]}>
                                            {t.default || 'Default'}
                                        </Text>
                                        <Text style={[localStyles.tableHeaderText, { width: 72, textAlign: 'right' }]}>
                                            {c.action || 'Action'}
                                        </Text>
                                    </View>
                                    {gstinList.map((item, idx) => (
                                        <View
                                            key={`${item.gstin}-${idx}`}
                                            style={[
                                                localStyles.gstinTableRow,
                                                idx === gstinList.length - 1 && { borderBottomWidth: 0 },
                                            ]}
                                        >
                                            <Text style={[localStyles.gstinCellText, { flex: 1.8 }]} numberOfLines={1}>
                                                {item.gstin}
                                            </Text>
                                            <View style={{ flex: 1, alignItems: 'center' }}>
                                                <AppSwitch
                                                    value={Boolean(item.is_default)}
                                                    onValueChange={(val) => handleToggleDefaultGstin(idx, val)}
                                                    disabled={!canModify}
                                                />
                                            </View>
                                            <View style={localStyles.actionCell}>
                                                <TouchableOpacity
                                                    onPress={() => handleEditGstinRow(idx)}
                                                    disabled={!canModify}
                                                    style={localStyles.iconActionBtn}
                                                >
                                                    <MaterialCommunityIcons
                                                        name="pencil-outline"
                                                        size={18}
                                                        color={selectedTheme.primary}
                                                    />
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    onPress={() => setDeleteGstinIndex(idx)}
                                                    disabled={!canModify}
                                                    style={localStyles.iconActionBtn}
                                                >
                                                    <MaterialCommunityIcons
                                                        name="delete-outline"
                                                        size={18}
                                                        color={theme.colors.error}
                                                    />
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    ))}
                                </View>
                            )}
                        </View>

                        <View style={[styles.formGroup, { marginBottom: 6 }]}>
                            <TextInput
                                label={<Text>{t.msme_no || 'MSME/Udyam Registration Number'} {valSettings?.company?.msme === 1 && Utils.StarDisplay()}</Text>}
                                value={formik.values.msme_number}
                                onChangeText={(val) => {
                                    const upper = val.toUpperCase();
                                    formik.setFieldValue('msme_number', upper);
                                }}
                                onBlur={formik.handleBlur('msme_number')}
                                error={formik.touched.msme_number && !!formik.errors.msme_number}
                                mode="outlined"
                                placeholder="UDYAM-XX-00-0000000"
                                style={[styles.input, { marginBottom: 0 }]}
                                dense
                            />
                            {formik.touched.msme_number && formik.errors.msme_number && (
                                <HelperText type="error">{formik.errors.msme_number as string}</HelperText>
                            )}
                        </View>
                    </Surface>

                    {/* Address & Details Card */}
                    <Surface style={styles.card} elevation={1}>
                        <Text style={styles.cardTitle}>{t.address || 'Address & Details'}</Text>

                        <TextInput
                            label={<Text>{t.address}</Text>}
                            value={formik.values.address}
                            onChangeText={formik.handleChange('address')}
                            onBlur={formik.handleBlur('address')}
                            error={formik.touched.address && !!formik.errors.address}
                            mode="outlined"
                            multiline
                            numberOfLines={3}
                            style={[styles.input, { height: 60, marginBottom: 6 }]}
                            dense
                        />
                        {formik.touched.address && formik.errors.address && (
                            <HelperText type="error">{formik.errors.address as string}</HelperText>
                        )}

                        {/* State Row */}
                        <View style={[styles.formGroup, { marginBottom: 6 }]}>
                            <Text style={styles.fieldLabel}>{t.state} {Utils.StarDisplay()}</Text>
                            <CustomDropdown
                                options={stateOptions}
                                value={formik.values.state}
                                onSelect={(val) => formik.setFieldValue('state', val)}
                                placeholder={t.select_state || 'Select State'}
                                searchable
                                loading={statesLoading}
                                dense
                                containerStyle={{ marginVertical: 0 }}
                            />
                            {formik.touched.state && formik.errors.state && (
                                <HelperText type="error">{formik.errors.state as string}</HelperText>
                            )}
                        </View>

                        {/* City, Zipcode Row */}
                        <View style={[styles.formRow, { marginBottom: 6, alignItems: 'flex-start' }]}>
                            <View style={styles.flex1}>
                                <TextInput
                                    label={<Text>{t.city} {Utils.StarDisplay()}</Text>}
                                    value={formik.values.city}
                                    onChangeText={formik.handleChange('city')}
                                    onBlur={formik.handleBlur('city')}
                                    error={formik.touched.city && !!formik.errors.city}
                                    mode="outlined"
                                    style={[styles.input, { marginBottom: 0 }]}
                                    dense
                                />
                                {formik.touched.city && formik.errors.city && (
                                    <HelperText type="error">{formik.errors.city as string}</HelperText>
                                )}
                            </View>
                            <View style={styles.flex1}>
                                <TextInput
                                    label={<Text>{t.zipcode} {Utils.StarDisplay()}</Text>}
                                    value={formik.values.zipcode}
                                    onChangeText={formik.handleChange('zipcode')}
                                    onBlur={formik.handleBlur('zipcode')}
                                    error={formik.touched.zipcode && !!formik.errors.zipcode}
                                    mode="outlined"
                                    keyboardType="numeric"
                                    maxLength={6}
                                    style={[styles.input, { marginBottom: 0 }]}
                                    dense
                                />
                                {formik.touched.zipcode && formik.errors.zipcode && (
                                    <HelperText type="error">{formik.errors.zipcode as string}</HelperText>
                                )}
                            </View>
                        </View>

                        <TextInput
                            label={<Text>{c.phone}</Text>}
                            value={formik.values.phone}
                            onChangeText={formik.handleChange('phone')}
                            onBlur={formik.handleBlur('phone')}
                            error={formik.touched.phone && !!formik.errors.phone}
                            mode="outlined"
                            keyboardType="phone-pad"
                            maxLength={10}
                            style={[styles.input, { marginBottom: 6 }]}
                            dense
                        />
                        {formik.touched.phone && formik.errors.phone && (
                            <HelperText type="error">{formik.errors.phone as string}</HelperText>
                        )}

                        <View style={[styles.formGroup, { marginBottom: 6 }]}>
                            <Text style={styles.fieldLabel}>{t.registration_type}</Text>
                            <CustomDropdown
                                options={registrationTypeOptions}
                                value={formik.values.registration_type}
                                onSelect={(val) => formik.setFieldValue('registration_type', val)}
                                placeholder={t.select_registration_type}
                                dense
                                containerStyle={{ marginVertical: 0 }}
                            />
                        </View>
                    </Surface>

                    {/* Company Logo Section */}
                    <Surface style={styles.card} elevation={1}>
                        <Text style={styles.cardTitle}>{'Company Logo'}</Text>
                        <CustomImageUpload
                            backendImages={isEdit ? backendLogoFiles : []}
                            localImages={localLogoImages}
                            onPickImages={() => pickLogoImage(backendLogoFiles.length)}
                            onRemoveLocal={removeLocalLogo}
                            onBackendDeleteSuccess={(uploadId: number) => {
                                dispatch(deleteCompanyLogoUpload(uploadId)).then(() => {
                                    if (id) dispatch(fetchCompanyLogoUploads(id as string));
                                });
                            }}
                            deleteAction={deleteCompanyLogoUpload}
                            limit={1}
                            title={'Company Logo'}
                            skipConfirmation
                        />
                    </Surface>

                    {/* Attachments Section */}
                    <CustomFileUpload
                        backendFiles={isEdit ? backendFiles : []}
                        localFiles={localFiles}
                        onPickFiles={pickFiles}
                        onPickImages={pickImages}
                        onRemoveLocal={removeLocalFile}
                        onBackendDeleteSuccess={() => {
                            if (id) {
                                dispatch(fetchCompanyUploads(Number(id)));
                            }
                        }}
                        onDownloadFile={downloadFile}
                        deleteAction={deleteCompanyUpload}
                        title={c.attachments || "Attachments"}
                    />

                    {/* Charges Configuration Component */}
                    <Surface style={styles.card} elevation={1}>
                        <ChargesConfiguration formik={formik} />
                    </Surface>

                </ScrollView>
            </KeyboardAvoidingView>

            <ConfirmDialog
                visible={deleteGstinIndex !== null}
                type="delete"
                message={t.confirm_delete_gstin || 'Are you sure you want to remove this GSTIN?'}
                onConfirm={confirmDeleteGstinRow}
                onCancel={() => setDeleteGstinIndex(null)}
            />
        </PageContainer>
    );
};

const localStyles = StyleSheet.create({
    gstinHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 6,
    },
    gstinInputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    helperNote: {
        fontSize: 11,
        color: theme.colors.onSurfaceVariant,
        marginTop: 4,
    },
    gstinTable: {
        marginTop: 10,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 10,
        overflow: 'hidden',
        backgroundColor: '#FFFFFF',
    },
    gstinTableHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    tableHeaderText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#374151',
    },
    gstinTableRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    gstinCellText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#111827',
    },
    actionCell: {
        width: 72,
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
        gap: 8,
    },
    iconActionBtn: {
        padding: 4,
        borderRadius: 6,
        backgroundColor: '#F9FAFB',
    },
});

export default CompanyFormScreen;
