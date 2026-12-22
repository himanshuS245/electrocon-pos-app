import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useSelector } from 'react-redux';
import { currentScreenLangData, userTheme } from '@store';
import { theme } from '@theme';
import { CommonStyles as styles } from '@/src/styles/common-styles';
import SegmentedControl from '@components/SegmentedControl';
import PageContainer from '@components/PageContainer';
import { useLocalSearchParams } from 'expo-router';
import EnquiryStatusTab from './tabs/EnquiryStatusTab';
import QuotationStatusTab from './tabs/QuotationStatusTab';
import DCStatusTab from './tabs/DCStatusTab';

const CompanyStatusScreen: React.FC = () => {
    const { id } = useLocalSearchParams();
    const companyId = id as string;
    const selectedTheme = useSelector(userTheme);
    const t = useSelector(currentScreenLangData("company"));
    const [activeModule, setActiveModule] = useState<'enquiry' | 'quotation' | 'dc'>('enquiry');

    const moduleOptions = [
        { label: t.sales_enquiry_status, value: 'enquiry' },
        { label: t.purchase_enquiry_status, value: 'quotation' },
        { label: t.dc_status, value: 'dc' }
    ];

    const renderActiveTab = () => {
        switch (activeModule) {
            case 'enquiry': return <EnquiryStatusTab companyId={companyId} />;
            case 'quotation': return <QuotationStatusTab companyId={companyId} />;
            case 'dc': return <DCStatusTab companyId={companyId} />;
            default: return null;
        }
    };

    return (
        <PageContainer title={t.status} >
            <View style={styles.segmentedContainer}>
                <View style={[styles.segmentedWrapper]}>
                    {moduleOptions.map((option: any, index) => {
                        const isActive = String(option.value) === String(activeModule);
                        const isFirst = index === 0;
                        const isLast = index === moduleOptions.length - 1;

                        return (
                            <TouchableOpacity
                                key={String(option.value)}
                                onPress={() => setActiveModule(option.value)}
                                style={[
                                    styles.segment,
                                    { borderColor: selectedTheme.primary },
                                    isActive && { backgroundColor: selectedTheme.primary },
                                    isFirst && styles.firstSegment,
                                    isLast && styles.lastSegment,
                                    !isFirst && { borderLeftWidth: 0 },
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.segmentText,
                                        { color: selectedTheme.primary },
                                        isActive && styles.segmentTextActive,
                                    ]}
                                >
                                    {option.label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </View>
            <View style={styles.flex1}>
                {renderActiveTab()}
            </View>
        </PageContainer>
    );
};



export default CompanyStatusScreen;
