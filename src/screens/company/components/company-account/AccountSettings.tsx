import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button, ActivityIndicator } from 'react-native-paper';

import PageContainer from '@components/PageContainer';
import { AppText as Text } from '@components/AppText';
import CustomDropdown from '@components/CustomDropdown';
import {
    AppDispatch,
    RootState,
    currentScreenLangData,
    fetchAllAccountsForCompany,
    GetCompanySettings,
    UpdateCompanySettings,
    Settings as selectSettings,
    accountsList as selectAccounts,
    userTheme,
    setGlobalLoading,
} from '@store';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const AccountSettings = () => {
    const { id: companyId } = useLocalSearchParams();
    const dispatch = useDispatch<AppDispatch>();
    const selectedTheme = useSelector(userTheme);
    const { width } = useWindowDimensions();
    const isTablet = width > 768;

    const t = useSelector(currentScreenLangData('company'));
    const c = useSelector(currentScreenLangData('common'));

    const accountsData = useSelector(selectAccounts);
    const settingsData = useSelector(selectSettings);

    // Check loading states for both settings and accounts
    const isSettingsLoading = useSelector((state: RootState) => state.company?.settings?.isLoading);
    const isAccountsLoading = useSelector((state: RootState) => state.coa?.accounts?.isLoading);
    const isLoading = isSettingsLoading || isAccountsLoading;

    const fields = useMemo(() => [
        {
            name: 'default_bank_account',
            label: t?.default_bank_acc,
            placeholder: t?.select_default_bank_acc,
            tooltip: `${t?.tooltip_default_bank_acc}`
        },
        {
            name: 'default_cash_account',
            label: t?.default_cash_acc,
            placeholder: t?.select_default_cash_acc,
            tooltip: `${t?.tooltip_default_cash_acc}`
        },
        {
            name: 'default_receivable_account',
            label: t?.default_receivalble_acc,
            placeholder: t?.select_default_receivable_acc,
            tooltip: `${t?.tooltip_default_receivalble_acc}`
        },
        {
            name: 'default_payable_account',
            label: t?.default_payable_acc,
            placeholder: t?.select_default_payable_acc,
            tooltip: `${t?.tooltip_default_payable_acc}`
        },
        {
            name: 'default_purchase_account',
            label: t?.default_purchase_acc,
            placeholder: t?.select_default_purchase_acc,
            tooltip: `${t?.tooltip_default_purchase_acc}`
        },
        {
            name: 'default_inventory_account',
            label: t?.default_inventory_acc,
            placeholder: t?.select_default_inventory_acc,
            tooltip: `${t?.tooltip_default_inventory_account}`
        },
        {
            name: 'write_off_account',
            label: t?.write_off_acc,
            placeholder: t?.select_write_off_acc,
            tooltip: `${t?.tooltip_write_off_acc}`
        },
        {
            name: 'unrealized_profit_loss_account',
            label: t?.unrealized_profit_loss_acc,
            placeholder: t?.select_unrealized_profit_loss_acc,
            tooltip: `${t?.tooltip_unrealized_profit_loss_acc}`
        },
        {
            name: 'default_customs_duty_expense_account',
            label: t?.default_customs_duty_expense_acc,
            placeholder: t?.select_default_customs_duty_expense_acc,
            tooltip: `${t?.tooltip_default_customs_duty_expense_acc}`
        },
        {
            name: 'default_gst_expense_account',
            label: t?.default_gst_expense_acc,
            placeholder: t?.select_default_gst_expense_acc,
            tooltip: `${t?.tooltip_default_gst_expense_acc}`
        },
        {
            name: 'default_cgst_account',
            label: t?.default_cgst_acc,
            placeholder: t?.select_default_cgst_acc,
            tooltip: `${t?.tooltip_default_cgst_acc}`
        },
        {
            name: 'default_sgst_account',
            label: t?.default_sgst_acc,
            placeholder: t?.select_default_sgst_acc,
            tooltip: `${t?.tooltip_default_sgst_acc}`
        },
        {
            name: 'default_igst_account',
            label: t?.default_igst_acc,
            placeholder: t?.select_default_igst_acc,
            tooltip: `${t?.tooltip_default_igst_acc}`
        },
        {
            name: 'default_cogs_account',
            label: t?.default_cogs_acc,
            placeholder: t?.select_default_cogs_acc,
            tooltip: `${t?.tooltip_default_cogs_acc}`
        },
        {
            name: 'default_income_account',
            label: t?.default_income_acc,
            placeholder: t?.select_default_income_acc,
            tooltip: `${t?.tooltip_default_income_acc}`
        },
        {
            name: 'default_expense_account',
            label: t?.default_expense_acc,
            placeholder: t?.select_default_expense_acc,
            tooltip: `${t?.tooltip_default_expense_acc}`
        },
        {
            name: 'default_payment_discount_account',
            label: t?.default_payment_discount_acc,
            placeholder: t?.select_default_payment_discount_acc,
            tooltip: `${t?.tooltip_default_payment_discount_acc}`
        },
        {
            name: 'default_payment_terms_template',
            label: t?.default_payment_terms_template,
            placeholder: t?.select_default_payment_terms_template,
            tooltip: `${t?.tooltip_default_payment_terms_template}`
        },
        {
            name: 'default_cost_center',
            label: t?.default_cost_center,
            placeholder: t?.select_default_cost_center,
            tooltip: `${t?.tooltip_default_cost_center}`
        },
        {
            name: 'default_finance_book',
            label: t?.default_finance_book,
            placeholder: t?.select_default_finance_book,
            tooltip: `${t?.tooltip_default_finance_book}`
        },
        {
            name: 'default_customs_duty_payable_account',
            label: t?.default_customs_duty_payable_acc,
            placeholder: t?.select_default_customs_duty_payable_acc,
            tooltip: `${t?.tooltip_default_customs_duty_payable_acc}`
        },
        {
            name: 'exchange_gain_loss_account',
            label: t?.exchange_gain_loss_acc,
            placeholder: t?.select_exchange_gain_loss_acc,
            tooltip: `${t?.tooltip_exchange_gain_loss_acc}`
        },
        {
            name: 'unrealized_exchange_gain_loss_account',
            label: t?.unrealized_exchange_gain_loss_acc,
            placeholder: t?.select_unrealized_exchange_gain_loss_acc,
            tooltip: `${t?.tooltip_unrealized_exchange_gain_loss_acc}`
        },
        {
            name: 'advance_from_customer_account',
            label: t?.advance_from_customer_account,
            placeholder: t?.select_advance_from_customer_account,
            tooltip: `${t?.tooltip_advance_from_customer_account}`
        },
        {
            name: 'advance_to_vendor_account',
            label: t?.advance_to_vendor_account,
            placeholder: t?.select_advance_to_vendor_account,
            tooltip: `${t?.tooltip_advance_to_vendor_account}`
        },
        {
            name: 'default_stock_gain_account',
            label: t?.default_stock_gain_acc,
            placeholder: t?.select_default_stock_gain_acc,
            tooltip: `${t?.tooltip_default_stock_gain_acc}`
        },
        {
            name: 'default_stock_loss_account',
            label: t?.default_stock_loss_acc,
            placeholder: t?.select_default_stock_loss_acc,
            tooltip: `${t?.tooltip_default_stock_loss_acc}`
        },
        {
            name: 'default_interest_income_account',
            label: t?.default_interest_income_acc,
            placeholder: t?.select_default_interest_income_acc,
            tooltip: `${t?.tooltip_default_interest_income_acc}`
        },
        {
            name: 'default_charge_account',
            label: t?.default_charge_acc,
            placeholder: t?.select_default_charge_acc,
            tooltip: `${t?.tooltip_default_charge_acc}`
        },
        {
            name: 'default_opening_balance_account',
            label: t?.default_opening_balance_acc,
            placeholder: t?.select_default_opening_balance_acc,
            tooltip: `${t?.tooltip_default_opening_balance_acc}`
        },
        {
            name: 'default_retained_earnings',
            label: t?.default_retained_earnings,
            placeholder: t?.select_default_retained_earnings,
            tooltip: `${t?.tooltip_default_retained_earnings}`
        },
        {
            name: 'default_cn_account',
            label: t?.default_cn_account,
            placeholder: t?.select_default_cn_account,
            tooltip: `${t?.tooltip_default_cn_account}`
        },
        {
            name: 'default_dn_account',
            label: t?.default_dn_account,
            placeholder: t?.select_default_dn_account,
            tooltip: `${t?.tooltip_default_dn_account}`
        },
        {
            name: 'default_commission_expense_account',
            label: t?.default_commission_expense_acc,
            placeholder: t?.select_default_commission_expense_acc,
            tooltip: `${t?.tooltip_default_commission_expense_acc}`
        },
        {
            name: 'default_commission_payable_account',
            label: t?.default_commission_payable_acc,
            placeholder: t?.select_default_commission_payable_acc,
            tooltip: `${t?.tooltip_default_commission_payable_acc}`
        },
        {
            name: 'charge_freight_income_account',
            label: t?.charge_freight_income_acc || 'Freight / Delivery Income Account',
            placeholder: t?.select_charge_freight_income_acc || 'Select Freight / Delivery Income Account',
            tooltip: `${t?.tooltip_charge_freight_income_acc || 'Used for recording Freight and Delivery charges income on sales.'}`
        },
        {
            name: 'charge_packing_income_account',
            label: t?.charge_packing_income_acc || 'Packing Charges Income Account',
            placeholder: t?.select_charge_packing_income_acc || 'Select Packing Charges Income Account',
            tooltip: `${t?.tooltip_charge_packing_income_acc || 'Used for recording Packing charges income on sales.'}`
        },
        {
            name: 'charge_other_income_account',
            label: t?.charge_other_income_acc || 'Other Charges Income Account',
            placeholder: t?.select_charge_other_income_acc || 'Select Other Charges Income Account',
            tooltip: `${t?.tooltip_charge_other_income_acc || 'Used for recording Other additional charges income on sales.'}`
        },
        {
            name: 'charge_freight_expense_account',
            label: t?.charge_freight_expense_acc || 'Freight / Transportation Expense Account',
            placeholder: t?.select_charge_freight_expense_acc || 'Select Freight / Transportation Expense Account',
            tooltip: `${t?.tooltip_charge_freight_expense_acc || 'Used for recording Freight and Transportation expense on purchases.'}`
        },
        {
            name: 'charge_packing_expense_account',
            label: t?.charge_packing_expense_acc || 'Packing / Handling Expense Account',
            placeholder: t?.select_charge_packing_expense_acc || 'Select Packing / Handling Expense Account',
            tooltip: `${t?.tooltip_charge_packing_expense_acc || 'Used for recording Packing and Handling expense on purchases.'}`
        },
        {
            name: 'charge_other_expense_account',
            label: t?.charge_other_expense_acc || 'Other Purchase Charges Account',
            placeholder: t?.select_charge_other_expense_acc || 'Select Other Purchase Charges Account',
            tooltip: `${t?.tooltip_charge_other_expense_acc || 'Used for recording Other additional purchase charges expense.'}`
        },
        {
            name: 'default_round_off_account',
            label: t?.default_round_off_acc || 'Default Round Off Account',
            placeholder: t?.select_default_round_off_acc || 'Select Default Round Off Account',
            tooltip: `${t?.tooltip_default_round_off_acc || 'Used for automatic invoice and return Round Off adjustments in Sales Orders, Direct Sales, and SO Returns.'}`
        },
    ], [t]);

    const clientData = useSelector((state: RootState) => (state.auth as any)?.clientData);
    const targetCompanyId = companyId || clientData?.default_company_id;

    // Fetch data
    useEffect(() => {
        const loadData = async () => {
            if (targetCompanyId) {
                dispatch(setGlobalLoading(true));
                try {
                    await Promise.all([
                        dispatch(GetCompanySettings(String(targetCompanyId))),
                        dispatch(fetchAllAccountsForCompany({ company_id: String(targetCompanyId), status: 2 }))
                    ]);
                } finally {
                    dispatch(setGlobalLoading(false));
                }
            }
        };
        loadData();
    }, [dispatch, targetCompanyId]);

    const initialValues = useMemo(() => {
        const acc: Record<string, any> = {};
        const data = settingsData as any;
        fields.forEach(field => {
            acc[field.name] = data?.configs?.[field.name]?.value ?? null;
        });
        return acc;
    }, [settingsData, fields]);

    const formik = useFormik({
        enableReinitialize: true,
        initialValues,
        onSubmit: async (values) => {
            if (!targetCompanyId) return;
            const res = await dispatch(UpdateCompanySettings({ company_id: String(targetCompanyId), configs: values }));
            if (UpdateCompanySettings.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Success', text2: 'Settings updated successfully' });
                router.back();
            } else {
                Toast.show({ type: 'error', text1: 'Error', text2: res.payload as string || 'Failed to update settings' });
            }
        }
    });

    const accountsOptions = useMemo(() => {
        const list = Array.isArray(accountsData)
            ? accountsData
            : (accountsData as any)?.data || (accountsData as any)?.rows || [];
        return list.map((acc: any) => ({
            label: `${acc.account_number ? acc.account_number + ' - ' : ''}${acc.account_name}`,
            value: acc.account_id,
        }));
    }, [accountsData]);

    const showTooltip = (msg: string) => {
        if (!msg || msg === 'undefined') return;
        Toast.show({
            type: 'info',
            text1: msg,
            visibilityTime: 4000
        });
    };

    return (
        <PageContainer title={t?.account_settings || "Account Settings"} onSubmit={formik.handleSubmit} isSubmitLoading={isSettingsLoading}>
            <ScrollView style={styles.screenContainer} contentContainerStyle={styles.screenContent} showsVerticalScrollIndicator={false}>
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>{t?.configuration || 'Configuration'}</Text>
                    <View style={styles.wrapGrid}>
                        {fields.map(field => (
                            <View key={field.name} style={[styles.fieldContainer, isTablet && styles.tabletField]}>
                                <View style={styles.labelRow}>
                                    <Text style={styles.fieldLabel} numberOfLines={1}>{field.label}</Text>
                                    <TouchableOpacity onPress={() => showTooltip(field.tooltip)}>
                                        <MaterialCommunityIcons
                                            name="information-outline"
                                            size={16}
                                            color={selectedTheme.primary}
                                            style={styles.infoIcon}
                                        />
                                    </TouchableOpacity>
                                </View>
                                <CustomDropdown
                                    placeholder={field.placeholder}
                                    options={accountsOptions}
                                    data={accountsOptions}
                                    value={formik.values[field.name]}
                                    onSelect={(val) => formik.setFieldValue(field.name, val)}
                                    onChange={(val) => formik.setFieldValue(field.name, val)}
                                    showClear={!!formik.values[field.name]}
                                    searchable
                                />
                            </View>
                        ))}
                    </View>
                </View>
            </ScrollView>
        </PageContainer>
    );
};



export default AccountSettings;