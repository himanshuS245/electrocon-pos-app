import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { Surface } from 'react-native-paper';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import {
    AppDispatch,
    RootState,
    currentScreenLangData,
    userTheme,
    clearValidationSettings,
    GetValidationSettings,
    UpdateValidationSettings,
    selectValidationSettings,
    selectValidationSettingsLoading,
    setGlobalLoading,
} from '@store';
import { theme } from '@theme';
import PageContainer from '@components/PageContainer';
import Breadcrumb from '@components/Breadcrumb';
import { ROUTES } from '@constants/route-constants';
import AppSwitch from '@components/AppSwitch';
import POSButton from '@components/POSButton';
import { AppText as Text } from '@components/AppText';
import { selectUser } from '@/src/screens/auth/authSlice';
import { journalVoucherTypeOptions } from '@/src/constants/common-constants';
import { CommonStyles as styles } from '@/src/styles/common-styles';
import { usePermission } from '@hooks/use-permission';
import { permissionModule, permissionActions } from '@constants/permission-constants';

interface ValidationFieldConfig {
    name: string;
    label: string;
    groupKey: 'customer' | 'vendor' | 'company';
    entity: 'customer' | 'vendor' | 'company';
    field: string;
    info?: string;
    visible?: boolean;
    permission?: { module: string; action: string };
}

const isFieldVisible = (
    fieldCfg: ValidationFieldConfig,
    hasPermissionFn: (moduleOrCode: string, action?: string) => boolean
) => {
    if (fieldCfg.visible === false) return false;
    if (fieldCfg.permission) {
        return hasPermissionFn(fieldCfg.permission.module, fieldCfg.permission.action);
    }
    return true;
};

const BASE_FIELD_SCHEMA: Array<{ entity: 'customer' | 'vendor' | 'company'; field: string }> = [
    { entity: 'customer', field: 'gstin' },
    { entity: 'customer', field: 'aadhar' },
    { entity: 'customer', field: 'pan' },
    { entity: 'customer', field: 'msme' },
    { entity: 'vendor', field: 'gstin' },
    { entity: 'vendor', field: 'pan' },
    { entity: 'vendor', field: 'msme' },
    { entity: 'company', field: 'gstin' },
    { entity: 'company', field: 'msme' },
    { entity: 'company', field: 'allow_negative_stock' },
    { entity: 'company', field: 'tally_sync' },
];

const extractSettings = (data: any) => {
    const settingsData = data?.data || data;
    if (!settingsData) return null;

    const voucherTypeObj: Record<string, number> = {};
    journalVoucherTypeOptions.forEach(vt => {
        const key = vt.trim().toLowerCase();
        voucherTypeObj[key] = settingsData?.voucher_type?.[key] ?? 0;
    });

    const extracted: Record<string, Record<string, number>> = { voucher_type: voucherTypeObj };
    BASE_FIELD_SCHEMA.forEach(({ entity, field }) => {
        if (!extracted[entity]) extracted[entity] = {};
        extracted[entity][field] = settingsData?.[entity]?.[field] ?? 0;
    });

    return extracted;
};

const ValidationSettingsScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const profile = useSelector(selectUser);
    const company_id = id ? String(id) : String(profile?.default_company_id || '');

    const t: any = useSelector(currentScreenLangData('company')) || {};
    const common: any = useSelector(currentScreenLangData('common')) || {};
    const selectedTheme = useSelector(userTheme);
    const { hasPermission } = usePermission();

    const validationFields: ValidationFieldConfig[] = useMemo(() => [
        { name: 'val_cust_gstin', label: t.gstin || 'GSTIN', groupKey: 'customer', entity: 'customer', field: 'gstin', info: t.val_cust_gstin_info, visible: true },
        { name: 'val_cust_aadhar', label: t.aadhar || 'Aadhaar', groupKey: 'customer', entity: 'customer', field: 'aadhar', info: t.val_cust_aadhar_info, visible: true },
        { name: 'val_cust_pan', label: t.pan || 'PAN', groupKey: 'customer', entity: 'customer', field: 'pan', info: t.val_cust_pan_info, visible: true },
        { name: 'val_cust_msme', label: t.msme || t.msme_no || 'MSME / Udyam', groupKey: 'customer', entity: 'customer', field: 'msme', info: t.val_cust_msme_info, visible: true },
        { name: 'val_vend_gstin', label: t.gstin || 'GSTIN', groupKey: 'vendor', entity: 'vendor', field: 'gstin', info: t.val_vend_gstin_info, visible: true },
        { name: 'val_vend_pan', label: t.pan || 'PAN', groupKey: 'vendor', entity: 'vendor', field: 'pan', info: t.val_vend_pan_info, visible: true },
        { name: 'val_vend_msme', label: t.msme || t.msme_no || 'MSME / Udyam', groupKey: 'vendor', entity: 'vendor', field: 'msme', info: t.val_vend_msme_info, visible: true },
        { name: 'val_comp_gstin', label: t.gstin || 'GSTIN', groupKey: 'company', entity: 'company', field: 'gstin', info: t.val_comp_gstin_info, visible: true },
        { name: 'val_comp_msme', label: t.msme || t.msme_no || 'MSME / Udyam', groupKey: 'company', entity: 'company', field: 'msme', info: t.val_comp_msme_info, visible: true },
        { name: 'val_comp_negative_stock', label: t.allow_negative_stock || 'Allow Negative Stock', groupKey: 'company', entity: 'company', field: 'allow_negative_stock', info: t.val_comp_negative_stock_info, visible: true },
        {
            name: 'val_comp_tally_sync',
            label: t.tally_sync || 'Tally Sync',
            groupKey: 'company',
            entity: 'company',
            field: 'tally_sync',
            info: t.val_comp_tally_sync_info,
            visible: true,
            permission: { module: permissionModule.SALES, action: permissionActions.TALLY_SYNC }
        }
    ], [t]);

    const visibleFields = useMemo(
        () => validationFields.filter(field => isFieldVisible(field, hasPermission)),
        [validationFields, hasPermission]
    );

    const groupConfig = useMemo(() => ({
        customer: { title: t.customer_validation || 'Customer Validation', info: t.customer_validation_info },
        vendor: { title: t.vendor_validation || 'Vendor Validation', info: t.vendor_validation_info },
        company: { title: t.company_validation || 'Company Validation', info: t.company_validation_info },
    }), [t]);

    const groupedFields = useMemo(() => {
        const groups: Record<'customer' | 'vendor' | 'company', ValidationFieldConfig[]> = {
            customer: [],
            vendor: [],
            company: [],
        };
        visibleFields.forEach(field => {
            if (groups[field.groupKey]) {
                groups[field.groupKey].push(field);
            }
        });
        return groups;
    }, [visibleFields]);

    const valSettings = useSelector(selectValidationSettings);
    const isLoading = useSelector(selectValidationSettingsLoading);

    const [localSettings, setLocalSettings] = useState<any>(null);

    useEffect(() => {
        if (company_id) {
            dispatch(setGlobalLoading(true));
            dispatch(GetValidationSettings(company_id))
                .finally(() => dispatch(setGlobalLoading(false)));
        }
        return () => {
            dispatch(clearValidationSettings());
        };
    }, [dispatch, company_id]);

    useEffect(() => {
        const parsed = extractSettings(valSettings);
        if (parsed) {
            setLocalSettings(parsed);
        }
    }, [valSettings]);

    const showTooltip = (msg: string) => {
        if (!msg || msg === 'undefined') return;
        Toast.show({
            type: 'info',
            text1: msg,
            visibilityTime: 4000
        });
    };

    const buildSubmitPayload = (settingsObj: any) => {
        const payload: Record<string, Record<string, number>> = {
            voucher_type: settingsObj?.voucher_type || {}
        };
        visibleFields.forEach(({ entity, field }) => {
            if (!payload[entity]) payload[entity] = {};
            payload[entity][field] = settingsObj?.[entity]?.[field] ?? 0;
        });
        return payload;
    };

    const handleToggle = async (entity: string, field: string, value: boolean) => {
        const cleanEntity = (entity || '').trim().toLowerCase();
        const cleanField = (field || '').trim().toLowerCase();

        const baseSettings = localSettings || extractSettings(valSettings);
        if (!baseSettings) return;

        const updatedSettings = {
            ...baseSettings,
            [cleanEntity]: {
                ...baseSettings[cleanEntity],
                [cleanField]: value ? 1 : 0
            }
        };

        // Optimistic UI update
        setLocalSettings(updatedSettings);

        try {
            const res = await dispatch(UpdateValidationSettings({
                company_id: company_id,
                settings: buildSubmitPayload(updatedSettings)
            }));

            if (UpdateValidationSettings.fulfilled.match(res)) {
                Toast.show({
                    type: 'success',
                    text1: common?.success || 'Success',
                    text2: t?.settings_updated_success || 'Validation Settings Updated Successfully'
                });
                dispatch(GetValidationSettings(company_id));
            } else {
                const error = typeof (res?.payload) === 'string'
                    ? res?.payload
                    : ((res?.payload as any)?.message || t?.failed_to_update_settings || 'Failed to update settings');
                Toast.show({ type: 'error', text1: String(error) });
                // Revert on failure
                setLocalSettings(baseSettings);
            }
        } catch (error: any) {
            Toast.show({ type: 'error', text1: error?.message || 'An error occurred' });
            setLocalSettings(baseSettings);
        }
    };

    const handleToggleAllVouchers = async (enable: boolean) => {
        const baseSettings = localSettings || extractSettings(valSettings);
        if (!baseSettings) return;

        const newVoucherTypeObj: Record<string, number> = {};
        journalVoucherTypeOptions.forEach(vt => {
            const key = vt.trim().toLowerCase();
            newVoucherTypeObj[key] = enable ? 1 : 0;
        });

        const updatedSettings = {
            ...baseSettings,
            voucher_type: newVoucherTypeObj
        };

        // Optimistic UI update
        setLocalSettings(updatedSettings);

        try {
            const res = await dispatch(UpdateValidationSettings({
                company_id: company_id,
                settings: buildSubmitPayload(updatedSettings)
            }));

            if (UpdateValidationSettings.fulfilled.match(res)) {
                const detailMsg = enable
                    ? (t?.all_vouchers_enabled_success || 'All Voucher Types Enabled Successfully')
                    : (t?.all_vouchers_disabled_success || 'All Voucher Types Disabled Successfully');
                Toast.show({
                    type: 'success',
                    text1: common?.success || 'Success',
                    text2: detailMsg
                });
                dispatch(GetValidationSettings(company_id));
            } else {
                const error = typeof (res?.payload) === 'string'
                    ? res?.payload
                    : ((res?.payload as any)?.message || t?.failed_to_update_settings || 'Failed to update settings');
                Toast.show({ type: 'error', text1: String(error) });
                setLocalSettings(baseSettings);
            }
        } catch (error: any) {
            Toast.show({ type: 'error', text1: error?.message || 'An error occurred' });
            setLocalSettings(baseSettings);
        }
    };

    const breadcrumbPaths = [
        { label: t.master || 'Master', route: ROUTES.MAIN.DASHBOARD },
        { label: t.companies || 'Companies', route: ROUTES.MAIN.COMPANY },
        { label: t.validation || 'Validation Settings' },
    ];

    if (isLoading && !localSettings) {
        return (
            <View style={[styles.screenContainer, styles.centerContent]}>
                <ActivityIndicator size="large" color={selectedTheme.primary} />
            </View>
        );
    }

    const renderCardHeader = (title: string, info?: string) => (
        <View style={localStyles.cardHeaderRow}>
            <Text style={[styles.cardTitle, { marginBottom: 0 }]}>{title}</Text>
            {info ? (
                <TouchableOpacity onPress={() => showTooltip(info)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <MaterialCommunityIcons
                        name="information-outline"
                        size={18}
                        color={selectedTheme.primary}
                        style={{ marginLeft: 6 }}
                    />
                </TouchableOpacity>
            ) : null}
        </View>
    );

    const renderSwitchRow = (label: string, entity: string, field: string, info?: string) => {
        const isChecked = localSettings?.[entity]?.[field] === 1;
        return (
            <View key={`${entity}-${field}`} style={[styles.switchRow, { marginVertical: 4, marginTop: 4, marginBottom: 4 }]}>
                <View style={localStyles.switchLabelContainer}>
                    <Text style={styles.switchLabel}>{label}</Text>
                    {info ? (
                        <TouchableOpacity onPress={() => showTooltip(info)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                            <MaterialCommunityIcons
                                name="information-outline"
                                size={16}
                                color={selectedTheme.primary}
                                style={{ marginLeft: 6 }}
                            />
                        </TouchableOpacity>
                    ) : null}
                </View>
                <AppSwitch
                    value={isChecked}
                    onValueChange={(val) => handleToggle(entity, field, val)}
                />
            </View>
        );
    };

    return (
        <PageContainer
            title={t.validation || 'Validation Settings'}
        >
            <ScrollView contentContainerStyle={[styles.screenContent, { paddingBottom: 80 }]} showsVerticalScrollIndicator={false}>
                <Breadcrumb paths={breadcrumbPaths} />

                {(Object.entries(groupedFields) as Array<['customer' | 'vendor' | 'company', ValidationFieldConfig[]]>).map(([groupKey, groupFields]) => {
                    if (groupFields.length === 0) return null;
                    const meta = groupConfig[groupKey];
                    return (
                        <Surface key={groupKey} style={styles.card} elevation={1}>
                            {renderCardHeader(meta.title, meta.info)}
                            {groupFields.map(field => renderSwitchRow(field.label, field.entity, field.field, field.info))}
                        </Surface>
                    );
                })}

                {/* Journal Voucher Auto-Post Settings */}
                <Surface style={styles.card} elevation={1}>
                    <View style={localStyles.jvHeaderContainer}>
                        <View style={localStyles.cardHeaderRow}>
                            <Text style={[styles.cardTitle, { marginBottom: 0 }]}>
                                {t.jv_auto_post_settings || "Journal Voucher Auto-Post Settings"}
                            </Text>
                            <TouchableOpacity
                                onPress={() => showTooltip(t.jv_auto_post_info || "Automatically mark Journal Vouchers as Posted (Approved) when created for the enabled voucher types.")}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                                <MaterialCommunityIcons
                                    name="information-outline"
                                    size={18}
                                    color={selectedTheme.primary}
                                    style={{ marginLeft: 6 }}
                                />
                            </TouchableOpacity>
                        </View>
                        <View style={localStyles.jvActionButtons}>
                            <POSButton
                                label={t.disable_all || "Disable All"}
                                onPress={() => handleToggleAllVouchers(false)}
                                variant="outlined"
                                size="small"
                                style={localStyles.actionBtn}
                            />
                            <POSButton
                                label={t.enable_all || "Enable All"}
                                onPress={() => handleToggleAllVouchers(true)}
                                variant="contained"
                                size="small"
                                style={localStyles.actionBtn}
                            />
                        </View>
                    </View>

                    {journalVoucherTypeOptions.map(vt => {
                        const key = vt.trim().toLowerCase();
                        return renderSwitchRow(vt, 'voucher_type', key);
                    })}
                </Surface>
            </ScrollView>
        </PageContainer>
    );
};

const localStyles = StyleSheet.create({
    cardHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    switchLabelContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        paddingRight: 8,
    },
    jvHeaderContainer: {
        marginBottom: 10,
    },
    jvActionButtons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginTop: 6,
        marginBottom: 8,
    },
    actionBtn: {
        flex: 1,
    },
});

export default ValidationSettingsScreen;
