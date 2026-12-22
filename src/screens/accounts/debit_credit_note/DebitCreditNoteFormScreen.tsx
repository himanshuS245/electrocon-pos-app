import React, { useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import PageContainer from '@components/PageContainer';
import CustomDropdown from '@components/CustomDropdown';
import { TextInput } from 'react-native-paper';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { theme } from '@theme';

import { AppDispatch, RootState, currentScreenLangData } from '@store';
import { setGlobalLoading } from '@store/slices/themeSlice';
import { Utils } from '@/src/services';
import POSButton from '@components/POSButton';
import Badge from '@components/Badge';
import SegmentedControl from '@components/SegmentedControl';

import { companies, getAllCompany } from '@/src/screens/company/companySlice';
import { fetchCustomers, selectCustomers } from '@/src/screens/customer/customerSlice';
import { getAllVendors, vendors_list } from '@/src/screens/vendor/vendorSlice';
import {
    CreateCreditNote,
    CreateDebitNote,
    GetCreditNoteById,
    GetDebitNoteById,
    selectCurrentNote,
    selectCurrentNoteLoading,
    clearCurrentNoteLocally,
} from './debitCreditNoteSlice';

export default function DebitCreditNoteFormScreen() {
    const { id, mode, type } = useLocalSearchParams();
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const t = useSelector(currentScreenLangData("debit_credit_note")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;

    const companiesData = useSelector(companies) || [];
    const vendorsData = useSelector(vendors_list) || [];
    const customersData = useSelector(selectCustomers) || [];
    const currentNote = useSelector(selectCurrentNote);
    const noteLoading = useSelector(selectCurrentNoteLoading);

    const clientData = useSelector((state: RootState) => state.auth?.clientData);
    const defaultCompanyId = clientData?.default_company_id || "";

    const noteId = Array.isArray(id) ? id[0] : id;
    const isView = mode === 'view';
    const isNew = !noteId || noteId === '0';
    const initialType = (Array.isArray(type) ? type[0] : type) || 'credit';

    const [noteType, setNoteType] = useState<'credit' | 'debit'>(initialType as 'credit' | 'debit');

    useEffect(() => {
        dispatch(getAllCompany());
        dispatch(getAllVendors());
        dispatch(fetchCustomers());
    }, [dispatch]);

    useEffect(() => {
        const fetchNoteData = async () => {
            dispatch(setGlobalLoading(true));
            if (noteType === 'credit') {
                await dispatch(GetCreditNoteById(noteId));
            } else {
                await dispatch(GetDebitNoteById(noteId));
            }
            dispatch(setGlobalLoading(false));
        };

        if (!isNew) {
            fetchNoteData();
        }

        return () => {
            dispatch(clearCurrentNoteLocally());
        };
    }, [dispatch, isNew, noteId, noteType]);

    // Update note type if loaded details specifies it
    useEffect(() => {
        if (!isNew && currentNote) {
            if (currentNote.cn_id) setNoteType('credit');
            else if (currentNote.dn_id) setNoteType('debit');
        }
    }, [currentNote, isNew]);

    const formikSchema = Yup.object().shape({
        company_id: Yup.string().required("Company is required"),
        note_date: Yup.string().required("Date is required"),
        party_id: Yup.string().required("Party is required"),
        amount: Yup.number()
            .typeError("Amount must be numeric")
            .positive("Amount must be positive")
            .required("Amount is required"),
        narration: Yup.string().required("Narration is required"),
    });

    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            company_id: !isNew ? currentNote?.company_id || "" : defaultCompanyId,
            note_date: !isNew
                ? Utils.DateFormate(currentNote?.cn_date || currentNote?.dn_date, 'YYYY-MM-DD')
                : Utils.DateFormate(new Date(), 'YYYY-MM-DD'),
            party_id: !isNew ? currentNote?.party_id || "" : "",
            amount: !isNew ? currentNote?.amount?.toString() || "" : "",
            narration: !isNew ? currentNote?.narration || "" : "",
        },
        validationSchema: formikSchema,
        onSubmit: async (values) => {
            dispatch(setGlobalLoading(true));
            const selectedCompany = companiesData.find((c: any) => c.company_id === values.company_id);

            const payload = {
                company_id: values.company_id,
                party_id: values.party_id,
                amount: parseFloat(values.amount),
                date: values.note_date,
                cn_date: values.note_date,
                dn_date: values.note_date,
                narration: values.narration,
                fy_id: selectedCompany?.fy_id || clientData?.fy_id || null,
            };

            let res;
            if (noteType === 'credit') {
                res = await dispatch(CreateCreditNote(payload));
                if (CreateCreditNote.fulfilled.match(res)) {
                    Toast.show({ type: 'success', text1: 'Credit Note Created Successfully' });
                    router.back();
                } else {
                    Toast.show({ type: 'error', text1: 'Error', text2: (res.payload as string) || 'Failed to create Credit Note' });
                }
            } else {
                res = await dispatch(CreateDebitNote(payload));
                if (CreateDebitNote.fulfilled.match(res)) {
                    Toast.show({ type: 'success', text1: 'Debit Note Created Successfully' });
                    router.back();
                } else {
                    Toast.show({ type: 'error', text1: 'Error', text2: (res.payload as string) || 'Failed to create Debit Note' });
                }
            }
            dispatch(setGlobalLoading(false));
        }
    });

    const partyOptions = useMemo(() => {
        if (noteType === 'credit') {
            return customersData.map((c: any) => ({ label: c.customer_name, value: c.customer_id }));
        } else {
            return vendorsData.map((v: any) => ({ label: v.vendor_name, value: v.vendor_id }));
        }
    }, [noteType, customersData, vendorsData]);

    const statusId = currentNote?.cn_status_id || currentNote?.dn_status_id;
    const statusName = currentNote?.cn_status_name || currentNote?.dn_status_name;
    const noteNumber = currentNote?.cn_number || currentNote?.dn_number;
    const statusSeverity: 'info' | 'success' | 'danger' | 'warning' | 'secondary' = statusId === 2 ? 'info' : statusId === 3 ? 'success' : statusId === 4 ? 'danger' : statusId === 5 ? 'warning' : 'secondary';

    return (
        <View style={styles.container}>
            <PageContainer
                title={isNew ? (noteType === 'credit' ? (t?.new_credit_note || 'New Credit Note') : (t?.new_debit_note || 'New Debit Note')) : (noteNumber || (t?.note_details || 'Note Details'))}
                onSubmit={!isView ? formik.handleSubmit : undefined}
                isSubmitLoading={!isView ? formik.isSubmitting : undefined}
            >
                <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: 300 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                    {/* Header row: number + status */}
                    {isView && !!currentNote && (
                        <View style={styles.headerRow}>
                            <Text style={styles.noteNumber}>{noteNumber}</Text>
                            {!!statusName && <Badge label={statusName} severity={statusSeverity} />}
                        </View>
                    )}

                    <View style={styles.formCard}>
                        {isNew && (
                            <View style={styles.fieldContainer}>
                                <Text style={styles.label}>{t?.select_note_type || 'Select Note Type'}</Text>
                                <SegmentedControl
                                    options={[
                                        { label: t?.customer_credit_note || 'Customer (Credit Note)', value: 'credit' },
                                        { label: t?.vendor_debit_note || 'Vendor (Debit Note)', value: 'debit' },
                                    ]}
                                    value={noteType}
                                    onSelect={(val) => {
                                        setNoteType(val);
                                        formik.setFieldValue('party_id', '');
                                    }}
                                />
                            </View>
                        )}

                        <View style={styles.fieldContainer}>
                            <CustomDropdown
                                dense
                                label={`${t?.company || 'Company'} *`}
                                options={companiesData.map((c: any) => ({ label: c.company_name, value: c.company_id }))}
                                value={formik.values.company_id}
                                onSelect={(val) => formik.setFieldValue('company_id', val)}
                                placeholder={t?.select_company || "Select Company"}
                                disabled={isView}
                                error={formik.touched.company_id && formik.errors.company_id ? String(formik.errors.company_id) : undefined}
                            />
                        </View>

                        <View style={styles.fieldContainer}>
                            <SimpliDateTimePicker
                                label={`${noteType === 'credit' ? (t?.cn_date || 'CN Date') : (t?.dn_date || 'DN Date')} *`}
                                value={formik.values.note_date ? new Date(formik.values.note_date) : new Date()}
                                onChange={(date) => formik.setFieldValue('note_date', Utils.DateFormate(date, 'YYYY-MM-DD'))}
                                placeholder="Select Date"
                                disabled={isView}
                                maximumDate={new Date()}
                            />
                        </View>

                        <View style={styles.fieldContainer}>
                            <CustomDropdown
                                dense
                                label={`${noteType === 'credit' ? (t?.customer || 'Customer') : (t?.vendor || 'Vendor')} *`}
                                options={partyOptions}
                                value={formik.values.party_id}
                                onSelect={(val) => formik.setFieldValue('party_id', val)}
                                placeholder={noteType === 'credit' ? (t?.select_customer || 'Select Customer') : (t?.select_vendor || 'Select Vendor')}
                                searchable
                                disabled={isView}
                                error={formik.touched.party_id && formik.errors.party_id ? String(formik.errors.party_id) : undefined}
                            />
                        </View>

                        <View style={styles.fieldContainer}>
                            <TextInput
                                mode="outlined"
                                dense
                                label={`${t?.amount || 'Amount'} *`}
                                placeholder="Enter Amount"
                                value={formik.values.amount}
                                onChangeText={formik.handleChange('amount')}
                                keyboardType="numeric"
                                disabled={isView}
                                error={formik.touched.amount && !!formik.errors.amount}
                                activeOutlineColor={theme.colors.primary}
                                style={styles.input}
                            />
                            {formik.touched.amount && formik.errors.amount && (
                                <Text style={styles.errorText}>{String(formik.errors.amount)}</Text>
                            )}
                        </View>

                        <View style={styles.fieldContainer}>
                            <TextInput
                                mode="outlined"
                                dense
                                label={`${t?.narration || 'Narration'} *`}
                                placeholder="Enter Narration"
                                value={formik.values.narration}
                                onChangeText={formik.handleChange('narration')}
                                disabled={isView}
                                error={formik.touched.narration && !!formik.errors.narration}
                                activeOutlineColor={theme.colors.primary}
                                style={styles.input}
                                multiline
                                numberOfLines={3}
                            />
                            {formik.touched.narration && formik.errors.narration && (
                                <Text style={styles.errorText}>{String(formik.errors.narration)}</Text>
                            )}
                        </View>
                    </View>

                    {/* ── Allocation Summary (View mode) ── */}
                    {isView && !!currentNote && (
                        <View style={styles.summaryCard}>
                            <Text style={styles.sectionTitle}>{t?.allocation_summary || 'Allocation Summary'}</Text>
                            <View style={styles.summaryRow}>
                                <View style={styles.summaryItem}>
                                    <Text style={styles.summaryLabel}>{t?.original_amount || 'Original Amount'}</Text>
                                    <Text style={styles.summaryValue}>{Utils.RupeesDisplay(currentNote?.amount)}</Text>
                                </View>
                                <View style={styles.summaryItem}>
                                    <Text style={styles.summaryLabel}>{t?.applied_amount || 'Applied Amount'}</Text>
                                    <Text style={[styles.summaryValue, { color: theme.colors.success }]}>{Utils.RupeesDisplay(currentNote?.applied_amount)}</Text>
                                </View>
                                <View style={styles.summaryItem}>
                                    <Text style={styles.summaryLabel}>{t?.balance || 'Balance'}</Text>
                                    <Text style={[styles.summaryValue, { color: theme.colors.primary }]}>
                                        {Utils.RupeesDisplay(parseFloat(currentNote?.amount || 0) - parseFloat(currentNote?.applied_amount || 0))}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    )}

                    {/* ── Application History (View mode) ── */}
                    {isView && !!currentNote?.applications && currentNote.applications.length > 0 && (
                        <View style={styles.summaryCard}>
                            <Text style={styles.sectionTitle}>{t?.application_history || 'Application History'}</Text>
                            {currentNote.applications.map((app: any, i: number) => (
                                <View key={i} style={styles.appRow}>
                                    <View style={styles.appLeft}>
                                        <Text style={styles.appType}>{app.reference_type}</Text>
                                        <Text style={styles.appRef}>{app.reference_number || app.reference_id}</Text>
                                    </View>
                                    <View style={styles.appRight}>
                                        <Text style={styles.appAmount}>{Utils.RupeesDisplay(app.applied_amount)}</Text>
                                        <Text style={styles.appDate}>{Utils.DateFormate(app.applied_on, Utils.DEFAULT_DATE_FORMATDDMMYYYY)}</Text>
                                    </View>
                                </View>
                            ))}
                        </View>
                    )}
                </ScrollView>
            </PageContainer>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    scrollContent: {
        padding: 16,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    noteNumber: {
        fontSize: 16,
        fontWeight: '700',
        color: theme.colors.onSurface,
    },
    formCard: {
        backgroundColor: theme.colors.background,
        borderRadius: theme.roundness,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: theme.colors.outline,
    },
    fieldContainer: {
        marginBottom: 14,
    },
    label: {
        fontSize: 13,
        color: theme.colors.onSurfaceVariant,
        marginBottom: 6,
        fontWeight: '500',
    },
    input: {
        height: 40,
        backgroundColor: '#fff',
    },
    errorText: {
        color: theme.colors.error,
        fontSize: 12,
        marginTop: 4,
    },
    summaryCard: {
        borderWidth: 1,
        borderColor: theme.colors.outline,
        borderRadius: theme.roundness,
        padding: 16,
        marginBottom: 16,
        backgroundColor: theme.colors.background,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '900',
        color: theme.colors.onSurface,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.outline,
        paddingBottom: 8,
        marginBottom: 16,
    },
    summaryRow: {
        flexDirection: 'row',
        gap: 8,
    },
    summaryItem: {
        flex: 1,
        alignItems: 'center',
    },
    summaryLabel: {
        fontSize: 11,
        color: theme.colors.onSurfaceVariant,
        marginBottom: 2,
    },
    summaryValue: {
        fontSize: 14,
        fontWeight: '700',
        color: theme.colors.onSurface,
    },
    appRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.outline,
    },
    appLeft: {
        flex: 1,
    },
    appRight: {
        alignItems: 'flex-end',
    },
    appType: {
        fontSize: 12,
        color: theme.colors.onSurfaceVariant,
    },
    appRef: {
        fontSize: 13,
        color: theme.colors.onSurface,
        fontWeight: '500',
    },
    appAmount: {
        fontSize: 13,
        fontWeight: '700',
        color: theme.colors.primary,
    },
    appDate: {
        fontSize: 11,
        color: theme.colors.onSurfaceVariant,
    },
});
