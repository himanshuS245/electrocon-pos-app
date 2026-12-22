import React, { useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, FlatList } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { all_invoice_templates, all_invoice_templates_loading, AppDispatch, clearTemplateState, currentScreenLangData, GetAllInvoiceTemplates, GetCompanyInvoiceTemplate, invoice_template, UpdateCompanyInvoiceTemplate, userTheme } from '@store';
import PageContainer from '@components/PageContainer';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import StandardTemplate from './StandardTemplate';
import TallyTemplate from './TallyTemplate';
import ProformaTemplate from './ProformaTemplate';
import ThermalTemplate from './ThermalTemplate';
import Toast from 'react-native-toast-message';
import CustomDropdown from '@components/CustomDropdown';
import { Button, ActivityIndicator } from 'react-native-paper';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const MODULE_LABELS: Record<string, string> = {
    SO: 'sales_order',
    SR: 'sales_return',
    PO: 'purchase_order',
    PR: 'purchase_return',
    GRN: 'goods_receipt_note',
    DC: 'delivery_challan',
    INQ: 'inquiry'
};

const DEFAULT_TEMPLATES: Record<string, number> = {
    SO: 1,
    SR: 1,
    PO: 1,
    PR: 1,
    GRN: 1,
    DC: 1,
    INQ: 1
};

const MODULE_KEYS = Object.keys(MODULE_LABELS);

const InvoiceTemplateScreen = () => {
    const { id: companyId } = useLocalSearchParams();
    const dispatch = useDispatch<AppDispatch>();
    const selectedTheme = useSelector(userTheme);

    const t = useSelector(currentScreenLangData('company'));
    const c = useSelector(currentScreenLangData('common'));

    const allTemplates = useSelector(all_invoice_templates) || [];
    const selectedCompanyTemplates = useSelector(invoice_template);
    const isLoading = useSelector(all_invoice_templates_loading);

    const [activeModule, setActiveModule] = useState('SO');
    const [moduleMappings, setModuleMappings] = useState<Record<string, number>>({});

    useEffect(() => {
        dispatch(GetAllInvoiceTemplates());
        if (companyId) {
            dispatch(GetCompanyInvoiceTemplate(companyId as string));
        }
        return () => {
            dispatch(clearTemplateState());
        };
    }, [companyId]);

    useEffect(() => {
        if (selectedCompanyTemplates && selectedCompanyTemplates.length > 0) {
            const mappings: Record<string, number> = {};
            selectedCompanyTemplates.forEach((item: any) => {
                mappings[item.module] = item.invoice_template_id;
            });
            setModuleMappings(prev => ({
                ...DEFAULT_TEMPLATES,
                ...mappings
            }));
        } else {
            setModuleMappings(DEFAULT_TEMPLATES);
        }
    }, [selectedCompanyTemplates]);

    const getModuleLabel = (moduleKey: string) => {
        const labelKey = MODULE_LABELS[moduleKey];
        return t?.[labelKey] || moduleKey;
    };

    const handleTemplateChange = (templateId: number) => {
        setModuleMappings(prev => ({
            ...prev,
            [activeModule]: templateId
        }));
    };

    const handleSave = async () => {
        const payload = {
            company_id: companyId as string,
            template_data: moduleMappings
        };

        const res = await dispatch(UpdateCompanyInvoiceTemplate(payload));
        if (UpdateCompanyInvoiceTemplate.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'Templates updated successfully' });
        } else {
            const errorMsg = (res.payload as string) || 'Failed to update templates';
            Toast.show({ type: 'error', text1: errorMsg });
        }
    };

    const renderPreview = () => {
        const templateId = moduleMappings[activeModule];
        const template = (allTemplates && allTemplates?.length > 0) ? allTemplates?.find((t: any) => t.invoice_template_id === templateId) : null;
        const templateCode = template?.invoice_template_code || 'standard';

        switch (templateCode) {
            case 'standard': return <StandardTemplate />;
            case 'tally': return <TallyTemplate />;
            case 'proforma': return <ProformaTemplate />;
            case 'thermal': return <ThermalTemplate />;
            default: return <StandardTemplate />;
        }
    };

    const dropdownOptions = useMemo(() => {
        return allTemplates
            ?.filter(
                (t: any) =>
                    activeModule === 'SO' ||
                    t.invoice_template_code !== 'thermal'
            )
            ?.map((t: any) => ({
                label: t.invoice_template_name,
                value: t.invoice_template_id
            }));
    }, [allTemplates, activeModule]);

    return (
        <PageContainer title={t?.invoice_templates || "Invoice Templates"}>
            <View style={styles.screenContainer}>
                <View style={styles.tabBarContainer}>
                    <FlatList
                        horizontal
                        data={MODULE_KEYS}
                        keyExtractor={(item) => item}
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.tabBarContent}
                        renderItem={({ item }) => {
                            const isActive = activeModule === item;
                            return (
                                <TouchableOpacity
                                    onPress={() => setActiveModule(item)}
                                    style={[
                                        styles.tabItem,
                                        isActive && { borderBottomColor: selectedTheme.primary }
                                    ]}
                                >
                                    <Text style={[
                                        styles.tabText,
                                        isActive && { color: selectedTheme.primary, fontWeight: 'bold' }
                                    ]}>
                                        {getModuleLabel(item)}
                                    </Text>
                                </TouchableOpacity>
                            );
                        }}
                    />
                </View>

                <View style={styles.selectionArea}>
                    <CustomDropdown
                        label={t?.select_template || "Select Template"}
                        options={dropdownOptions}
                        value={moduleMappings[activeModule]}
                        onSelect={(val) => handleTemplateChange(val)}
                    />
                </View>

                <ScrollView
                    style={styles.flex1}
                    contentContainerStyle={styles.previewContent}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.rowAlignCenter}>
                        <Text style={styles.previewTitle}>Live Preview</Text>
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>{activeModule}</Text>
                        </View>
                    </View>
                    {renderPreview()}
                </ScrollView>

                <View style={styles.footer}>
                    <Button
                        mode="contained"
                        onPress={handleSave}
                        loading={isLoading}
                        style={[styles.saveButton, { backgroundColor: selectedTheme.primary }]}
                        labelStyle={styles.saveButtonLabel}
                    >
                        {c?.submit}
                    </Button>
                </View>
            </View>
            {isLoading && (
                <View style={styles.loaderOverlay}>
                    <ActivityIndicator size="large" color={selectedTheme.primary} />
                </View>
            )}
        </PageContainer>
    );
};



export default InvoiceTemplateScreen;
